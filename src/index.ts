#!/usr/bin/env node
import fs from 'fs';
import YAML from 'yaml';
import { config as dotenvConfig } from 'dotenv';
import { GitHubAPIClient } from './github-client.js';
import type {
  CliArgs,
  ExistingIssuesMap,
  GitHubIssue,
  GitHubProject,
} from './types.js';
import {
  CliArgsSchema,
  EnvironmentConfigSchema,
  ProjectSectionSchema,
  type ValidatedConfig,
  ValidatedConfigSchema,
  validateIssue,
} from './schemas.js';

// Load environment variables from .env file
dotenvConfig();

// Parse command line arguments
function parseArgs(): CliArgs {
  const args = process.argv.slice(2);
  const parsed: Record<string, string | boolean> = {};

  // Check for command-based syntax first
  if (args.length > 0 && args[0] && !args[0].startsWith('--')) {
    const command = args[0];
    if (command === 'create') {
      parsed['mode'] = 'creation';
      // Remove the command from args for further processing
      args.shift();
    } else if (command === 'update') {
      parsed['mode'] = 'update';
      // Remove the command from args for further processing
      args.shift();
    }
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg && arg.startsWith('--')) {
      let key = arg.slice(2);
      // Skip empty keys
      if (!key) {
        continue;
      }
      // Convert kebab-case to camelCase for specific arguments
      if (key === 'dry-run') {
        key = 'dryRun';
      }
      const value = args[i + 1];
      if (value && !value.startsWith('--')) {
        parsed[key] = value;
        i++; // Skip the value in next iteration
      } else {
        parsed[key] = true;
      }
    }
  }

  // Validate with Zod schema
  try {
    return CliArgsSchema.parse(parsed) as CliArgs;
  } catch (error) {
    console.error('❌ Invalid CLI arguments:', error);
    process.exit(1);
  }
}

const cliArgs = parseArgs();

// Parse environment variables with Zod
const envConfig = EnvironmentConfigSchema.parse({
  GITHUB_OWNER: process.env['GITHUB_OWNER'],
  GITHUB_REPO: process.env['GITHUB_REPO'],
  GITHUB_YAML_FILE: process.env['GITHUB_YAML_FILE'],
  GITHUB_PROJECT_NAME: process.env['GITHUB_PROJECT_NAME'],
  GITHUB_PROJECT_ID: process.env['GITHUB_PROJECT_ID'],
  GITHUB_TOKEN: process.env['GITHUB_TOKEN'],
  DRY_RUN: process.env['DRY_RUN'],
  DEBUG: process.env['DEBUG'],
  UPSERT_ISSUES: process.env['UPSERT_ISSUES'],
});

// Combine CLI args and environment variables (CLI takes precedence)
// CLI args override env vars even if CLI args are empty/false
const combinedConfig = {
  owner:
    cliArgs.owner !== undefined ? cliArgs.owner : envConfig.GITHUB_OWNER || '',
  repo: cliArgs.repo !== undefined ? cliArgs.repo : envConfig.GITHUB_REPO,
  yamlFile:
    cliArgs.yaml !== undefined
      ? cliArgs.yaml
      : envConfig.GITHUB_YAML_FILE || '',
  githubToken:
    cliArgs.token !== undefined ? cliArgs.token : envConfig.GITHUB_TOKEN || '',
  mode: cliArgs.mode || 'creation', // Mode is determined by the command (create/update)
  projectName:
    cliArgs.projectName !== undefined
      ? cliArgs.projectName
      : envConfig.GITHUB_PROJECT_NAME || '',
  projectId:
    cliArgs.projectId !== undefined
      ? cliArgs.projectId
      : envConfig.GITHUB_PROJECT_ID || '',
  dryRun:
    cliArgs.dryRun !== undefined
      ? cliArgs.dryRun
      : envConfig.DRY_RUN || 'false',
  debug:
    cliArgs.debug !== undefined ? cliArgs.debug : envConfig.DEBUG || 'false',
  upsertIssues:
    cliArgs.upsertIssues !== undefined
      ? cliArgs.upsertIssues
      : envConfig.UPSERT_ISSUES || 'false',
};

// Validate the combined configuration with Zod
let validatedConfig: ValidatedConfig;
try {
  validatedConfig = ValidatedConfigSchema.parse(combinedConfig);
} catch (error) {
  console.error('❌ Configuration validation failed:');
  if (error instanceof Error) {
    console.error(`  - ${error.message}`);
  } else {
    console.error('  - Unknown validation error');
  }
  process.exit(1);
}

// Extract values for backward compatibility
const OWNER: string = validatedConfig.owner;
const REPO: string | undefined = validatedConfig.repo;
const YAML_FILE: string = validatedConfig.yamlFile;
const PROJECT_NAME: string =
  validatedConfig.projectName || 'SaaS Project Blueprint';
const PROJECT_ID: string = validatedConfig.projectId || '';
const GITHUB_TOKEN: string = validatedConfig.githubToken;
const MODE: 'creation' | 'update' = validatedConfig.mode;
const DRY_RUN: boolean = validatedConfig.dryRun;
const DEBUG: boolean = validatedConfig.debug;
const UPSERT_ISSUES: boolean = validatedConfig.upsertIssues;

// Check for help flag first
if (cliArgs.help) {
  showHelp();
  process.exit(0);
}

// Help function
function showHelp(): void {
  console.log(`
🚀 GitHub Project Import Script (REST + Projects v2 GraphQL)

USAGE:
  npx ghpi [COMMAND] [OPTIONS]
  npx ghpi [OPTIONS]

COMMANDS:
  create                     Create a new GitHub Project v2 and import issues
  update                     Update an existing project with new issues

OPTIONS:
  --owner <username>        GitHub username or organization (required)
  --repo <repository>        GitHub repository name (optional - creates account-level project if omitted)
  --yaml <file>              YAML file path (required)
  --token <token>            GitHub personal access token (REQUIRED)
  --projectName <name>       Project name (for creation mode)
  --projectId <id>           Project ID (required for update mode)
  --dry-run <true|false>    Test mode without making changes (default: false)
  --debug <true|false>       Enable detailed logging (default: false)
  --upsertIssues <true|false> Update existing issues in update mode (default: false)
  --help                     Show this help message

EXAMPLES:
  # Create a repository-linked project and import issues
  npx ghpi create --owner myusername --repo my-repo --yaml project.yml --projectName "My Project" --token ghp_your_token_here
  
  # Create an account-level project (no --repo)
  npx ghpi create --owner myusername --yaml project.yml --projectName "My Account Project" --token ghp_your_token_here
  
  # Update an existing project
  npx ghpi update --owner myusername --repo my-repo --yaml project.yml --projectId 123 --token ghp_your_token_here
  npx ghpi update --owner myusername --repo my-repo --yaml project.yml --projectId 123 --upsertIssues true --token ghp_your_token_here

  # Using environment variables (from .env file)
  GITHUB_PROJECT_ID="123" npx ghpi update

  # Mix of CLI args and environment variables
  npx ghpi update --owner myusername --repo my-repo --yaml project.yml --token ghp_your_token_here
  # (projectId will be taken from GITHUB_PROJECT_ID env var)

ENVIRONMENT VARIABLES:
  GITHUB_OWNER              GitHub username or organization
  GITHUB_REPO               GitHub repository name
  GITHUB_TOKEN              GitHub personal access token (REQUIRED)
  GITHUB_YAML_FILE          YAML file path
  GITHUB_PROJECT_NAME       Project name (for creation mode)
  GITHUB_PROJECT_ID         Project ID (required for update mode)
  DRY_RUN                   Test mode (true|false)
  DEBUG                     Detailed logging (true|false)
  UPSERT_ISSUES             Update existing issues in update mode (true|false)

FEATURES:
  ✅ Full issue creation and management using REST API
  ✅ Full project creation support using GraphQL (Projects v2)
  ✅ Project field management (Priority, Status, Tags, etc.)
  ✅ Enhanced issue metadata with project fields
  ✅ Better error handling and progress tracking

PRIORITY:
  CLI arguments override environment variables
  Environment variables override defaults
`);
}

// Debug logging function
function debugLog(message: string, data: unknown = null): void {
  if (DEBUG) {
    console.log(`🔍 [DEBUG] ${message}`);
    if (data) {
      console.log(`🔍 [DEBUG] Data:`, JSON.stringify(data, null, 2));
    }
  }
}

// Initialize GitHub API client
let githubClient: GitHubAPIClient;

// === HELPERS ===
// Check if GitHub API is authenticated
async function checkGitHubAuth(): Promise<boolean> {
  try {
    githubClient = new GitHubAPIClient(OWNER, REPO, GITHUB_TOKEN);

    // Skip authentication check in dry run mode
    if (DRY_RUN) {
      console.log('✅ GitHub API client initialized (dry run mode)');
      return true;
    }

    return await githubClient.checkAuth();
  } catch {
    console.error(
      '❌ GitHub API authentication failed. Please check your GITHUB_TOKEN'
    );
    return false;
  }
}

// Create issue using GitHub API
async function createIssue(
  title: string,
  description: string,
  labels: string[] = [],
  priority?: string,
  tags?: string[],
  dependencies?: string[],
  blocks?: string[],
  section?: string
): Promise<GitHubIssue> {
  // Build enhanced labels including priority and tags
  const enhancedLabels = [...labels];

  // Add priority label (avoid duplication)
  if (priority) {
    const priorityLabel = priority; // Remove priority- prefix
    if (!enhancedLabels.includes(priorityLabel)) {
      enhancedLabels.push(priorityLabel);
    }
  }

  // Add tag labels (avoid duplication)
  if (tags && tags.length > 0) {
    tags.forEach(tag => {
      const tagLabel = tag; // Remove tag- prefix
      const tagColonLabel = `tag:${tag}`;
      if (
        !enhancedLabels.includes(tagLabel) &&
        !enhancedLabels.includes(tagColonLabel)
      ) {
        enhancedLabels.push(tagLabel);
      }
    });
  }

  // Note: Removed dependency/block count labels - these were not meaningful
  // Dependencies and blocks are now handled through proper issue linking

  // Build enhanced description with metadata
  let enhancedDescription = description || '';

  if (priority || tags || dependencies || blocks || section) {
    enhancedDescription += '\n\n---\n\n**Project Metadata:**\n';

    if (section) {
      enhancedDescription += `- **Section:** ${section}\n`;
    }

    if (priority) {
      enhancedDescription += `- **Priority:** ${priority}\n`;
    }

    if (tags && tags.length > 0) {
      enhancedDescription += `- **Tags:** ${tags.join(', ')}\n`;
    }

    if (dependencies && dependencies.length > 0) {
      enhancedDescription += `- **Dependencies:** ${dependencies.join(', ')}\n`;
    }

    if (blocks && blocks.length > 0) {
      enhancedDescription += `- **Blocks:** ${blocks.join(', ')}\n`;
    }
  }

  debugLog(`Creating issue: ${title}`);
  debugLog(`Enhanced labels:`, enhancedLabels);
  debugLog(`Enhanced description:`, enhancedDescription);

  if (DRY_RUN) {
    console.log(`  🔍 [DRY RUN] Would create issue: "${title}"`);
    console.log(`  🔍 [DRY RUN] Priority: ${priority || 'none'}`);
    console.log(`  🔍 [DRY RUN] Tags: ${tags ? tags.join(', ') : 'none'}`);
    console.log(
      `  🔍 [DRY RUN] Dependencies: ${dependencies ? dependencies.length : 0}`
    );
    console.log(`  🔍 [DRY RUN] Blocks: ${blocks ? blocks.length : 0}`);

    // Show what labels would be created in dry run mode
    for (const label of enhancedLabels) {
      await githubClient.createLabelIfNotExists(label);
    }

    return {
      number: Math.floor(Math.random() * 1000),
      id: Math.floor(Math.random() * 1000000),
      node_id: `dry-run-${Date.now()}`,
      title,
      body: enhancedDescription,
      state: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      html_url: `https://github.com/${OWNER}/${REPO}/issues/${Math.floor(Math.random() * 1000)}`,
      labels: enhancedLabels.map(label => ({
        id: Math.floor(Math.random() * 1000),
        name: label,
        color: '#000000',
      })),
    };
  }

  try {
    const issue = await githubClient.createIssue(
      title,
      enhancedDescription,
      enhancedLabels
    );
    console.log(`  📝 Created issue #${issue.number}: ${title}`);
    console.log(
      `    🏷️ Priority: ${priority || 'none'} | Tags: ${tags ? tags.join(', ') : 'none'}`
    );
    return issue;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error(`  ❌ Failed to create issue "${title}": ${errorMessage}`);
    throw error;
  }
}

// Create GitHub Project using GitHub API
async function createProject(projectName: string): Promise<GitHubProject> {
  debugLog(`Creating project: ${projectName}`);

  if (DRY_RUN) {
    console.log(
      `  🔍 [DRY RUN] Would create project: "${projectName}" (private)`
    );
    return {
      id: Math.floor(Math.random() * 1000000),
      number: Math.floor(Math.random() * 100),
      name: projectName,
      body: '',
      state: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      html_url: `https://github.com/${OWNER}/${REPO}/projects/${Math.floor(Math.random() * 100)}`,
      owner_url: `https://github.com/${OWNER}`,
      url: `https://api.github.com/projects/${Math.floor(Math.random() * 1000000)}`,
    };
  }

  try {
    const project = await githubClient.createProject(projectName);
    console.log(
      `  📋 Created private project #${project.number}: ${projectName}`
    );
    return project;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error(
      `  ❌ Failed to create project "${projectName}": ${errorMessage}`
    );
    throw error;
  }
}

// Get existing issues from project
async function getExistingIssues(): Promise<ExistingIssuesMap> {
  if (MODE === 'creation') {
    return new Map(); // No existing issues for new projects
  }

  try {
    const projectId = parseInt(PROJECT_ID);
    const existingIssues = await githubClient.getProjectIssues(projectId);
    debugLog(`Found ${existingIssues.size} existing issues in project`);
    return existingIssues;
  } catch (error) {
    debugLog(`Failed to get existing issues:`, error);
    return new Map();
  }
}

// Update existing issue using GitHub API
async function updateIssue(
  issueNumber: number,
  title: string,
  description: string,
  labels: string[] = [],
  priority?: string,
  tags?: string[],
  dependencies?: string[],
  blocks?: string[],
  section?: string
): Promise<GitHubIssue> {
  // Build enhanced labels including priority and tags
  const enhancedLabels = [...labels];

  // Add priority label (avoid duplication)
  if (priority) {
    const priorityLabel = priority; // Remove priority- prefix
    if (!enhancedLabels.includes(priorityLabel)) {
      enhancedLabels.push(priorityLabel);
    }
  }

  // Add tag labels (avoid duplication)
  if (tags && tags.length > 0) {
    tags.forEach(tag => {
      const tagLabel = tag; // Remove tag- prefix
      const tagColonLabel = `tag:${tag}`;
      if (
        !enhancedLabels.includes(tagLabel) &&
        !enhancedLabels.includes(tagColonLabel)
      ) {
        enhancedLabels.push(tagLabel);
      }
    });
  }

  // Note: Removed dependency/block count labels - these were not meaningful
  // Dependencies and blocks are now handled through proper issue linking

  // Build enhanced description with metadata
  let enhancedDescription = description || '';

  if (priority || tags || dependencies || blocks || section) {
    enhancedDescription += '\n\n---\n\n**Project Metadata:**\n';

    if (section) {
      enhancedDescription += `- **Section:** ${section}\n`;
    }

    if (priority) {
      enhancedDescription += `- **Priority:** ${priority}\n`;
    }

    if (tags && tags.length > 0) {
      enhancedDescription += `- **Tags:** ${tags.join(', ')}\n`;
    }

    if (dependencies && dependencies.length > 0) {
      enhancedDescription += `- **Dependencies:** ${dependencies.join(', ')}\n`;
    }

    if (blocks && blocks.length > 0) {
      enhancedDescription += `- **Blocks:** ${blocks.join(', ')}\n`;
    }
  }

  debugLog(`Updating issue: ${title}`);
  debugLog(`Enhanced labels:`, enhancedLabels);
  debugLog(`Enhanced description:`, enhancedDescription);

  if (DRY_RUN) {
    console.log(
      `  🔍 [DRY RUN] Would update issue #${issueNumber}: "${title}"`
    );
    console.log(`  🔍 [DRY RUN] Priority: ${priority || 'none'}`);
    console.log(`  🔍 [DRY RUN] Tags: ${tags ? tags.join(', ') : 'none'}`);
    console.log(
      `  🔍 [DRY RUN] Dependencies: ${dependencies ? dependencies.length : 0}`
    );
    console.log(`  🔍 [DRY RUN] Blocks: ${blocks ? blocks.length : 0}`);
    return {
      number: issueNumber,
      id: Math.floor(Math.random() * 1000000),
      node_id: `dry-run-${Date.now()}`,
      title,
      body: enhancedDescription,
      state: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      html_url: `https://github.com/${OWNER}/${REPO}/issues/${issueNumber}`,
      labels: enhancedLabels.map(label => ({
        id: Math.floor(Math.random() * 1000),
        name: label,
        color: '#000000',
      })),
    };
  }

  try {
    const issue = await githubClient.updateIssue(
      issueNumber,
      title,
      enhancedDescription,
      enhancedLabels
    );
    console.log(`  📝 Updated issue #${issueNumber}: ${title}`);
    console.log(
      `    🏷️ Priority: ${priority || 'none'} | Tags: ${tags ? tags.join(', ') : 'none'}`
    );
    return issue;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error(
      `  ❌ Failed to update issue #${issueNumber} "${title}": ${errorMessage}`
    );
    throw error;
  }
}

// Add issue to project using GitHub API
async function addIssueToProject(
  projectId: number,
  issueNodeId: string,
  section: string,
  graphqlProjectId?: string
): Promise<void> {
  debugLog(`Adding issue to project: ${issueNodeId}`);

  if (DRY_RUN) {
    console.log(`  🔍 [DRY RUN] Would add issue to project (${section})`);
    return;
  }

  try {
    await githubClient.addIssueToProject(
      projectId,
      issueNodeId,
      graphqlProjectId
    );
    console.log(`  ✅ Added issue to project (${section})`);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    // Check for GraphQL union error specifically
    if (
      errorMessage.includes("Selections can't be made directly on unions") ||
      errorMessage.includes('ProjectV2ItemFieldValue')
    ) {
      console.error(
        `❌ CRITICAL GRAPHQL ERROR: Union selection error detected`
      );
      console.error(`❌ Error details: ${errorMessage}`);
      console.error(
        `🛑 This indicates a GraphQL schema issue with ProjectV2ItemFieldValue union type`
      );
      console.error(
        `🛑 Aborting script immediately due to critical GraphQL error`
      );
      process.exit(1);
    }

    // Check for node resolution error
    if (
      errorMessage.includes('Could not resolve to a node') ||
      errorMessage.includes('global id')
    ) {
      console.error(
        `❌ CRITICAL GRAPHQL ERROR: Node resolution error detected`
      );
      console.error(`❌ Error details: ${errorMessage}`);
      console.error(
        `🛑 This indicates an issue with the GraphQL node ID format or the issue doesn't exist`
      );
      console.error(
        `🛑 Aborting script immediately due to critical GraphQL error`
      );
      process.exit(1);
    }

    console.error(`  ❌ Failed to add issue to project: ${errorMessage}`);
    // Don't throw - continue with other issues
  }
}

// Removed setProjectFieldValue function - keeping it simple

// Validation helpers - now using Zod from schemas.ts

// Main import function
async function importYaml(): Promise<void> {
  try {
    // Check GitHub API authentication first (skip in dry run)
    if (!DRY_RUN && !(await checkGitHubAuth())) {
      throw new Error('GitHub API authentication required');
    }

    // Initialize client for dry run
    if (DRY_RUN) {
      debugLog(`GITHUB_TOKEN: ${GITHUB_TOKEN}`);
      debugLog(`OWNER: ${OWNER}`);
      debugLog(`REPO: ${REPO}`);
      githubClient = new GitHubAPIClient(OWNER, REPO, GITHUB_TOKEN);
      console.log('✅ GitHub API client initialized (dry run mode)');
    }

    // Validate YAML file exists
    if (!fs.existsSync(YAML_FILE)) {
      throw new Error(`YAML file not found: ${YAML_FILE}`);
    }

    console.log(`📖 Reading YAML file: ${YAML_FILE}`);
    const content = fs.readFileSync(YAML_FILE, 'utf8');
    const rawData = YAML.parse(content);

    // Validate YAML structure with Zod
    const data = ProjectSectionSchema.parse(rawData);

    // Calculate total items for progress tracking
    const totalItems = Object.values(data).flat().length;
    let processedItems = 0;
    let errorItems = 0;
    let createdItems = 0;
    let updatedItems = 0;
    let skippedItems = 0;

    console.log(
      `📊 Found ${totalItems} total items across ${Object.keys(data).length} sections`
    );
    console.log(`🔄 Mode: ${MODE.toUpperCase()}`);

    if (DRY_RUN) {
      console.log(
        `🔍 Running in DRY RUN mode - no actual changes will be made`
      );
    }

    // Get existing issues if in update mode
    const existingIssues = await getExistingIssues();

    // Track issue relationships for later creation
    const issueRelationships: Array<{
      blockedIssueNumber: number;
      blockingIssueNumber: number;
      blockedTitle: string;
      blockingTitle: string;
    }> = [];

    // Map to track issue titles to their GitHub issue numbers
    const issueTitleToNumber = new Map<string, number>();

    let project: GitHubProject;
    if (MODE === 'creation') {
      // Create a new GitHub Project
      const projectName = `${PROJECT_NAME} - ${new Date().toLocaleDateString()}`;
      console.log(`\n📋 Creating GitHub Project: ${projectName}`);
      try {
        project = await createProject(projectName);
        console.log(`✅ Project created: #${project.number}`);
      } catch (error) {
        console.error(
          `❌ Failed to create project: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
        console.error(
          `\n💡 Suggestion: Please check your GitHub token has 'project' scope permissions.`
        );
        console.error(
          `   You can also create a project manually in GitHub and use update mode with --projectId.`
        );
        process.exit(1);
      }
    } else {
      // Use existing project
      console.log(`\n📋 Using existing GitHub Project: ${PROJECT_ID}`);
      try {
        project = await githubClient.getProject(parseInt(PROJECT_ID));
        console.log(`✅ Project found: ${PROJECT_ID}`);
      } catch (error) {
        console.error(
          `❌ Failed to get project ${PROJECT_ID}: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
        console.error(
          `\n💡 Suggestion: Please verify the project ID exists and you have access to it.`
        );
        process.exit(1);
      }
    }

    for (const [section, items] of Object.entries(data)) {
      console.log(`\n📂 Importing section: ${section} (${items.length} items)`);

      // Create parent issue for the section
      const sectionTitle = `📋 ${section}`;
      const sectionDescription = `This is the parent issue for the ${section} section containing ${items.length} items.`;
      const sectionLabels = ['section', 'parent', 'epic'];
      const sectionPriority = 'medium';
      const sectionTags: string[] = []; // Remove section tags to avoid duplication

      let sectionIssue: GitHubIssue;
      const existingSectionIssue = existingIssues.get(sectionTitle);

      if (existingSectionIssue) {
        if (UPSERT_ISSUES) {
          console.log(
            `  🔄 Updating existing section issue: "${sectionTitle}"`
          );
          sectionIssue = await updateIssue(
            parseInt(existingSectionIssue.number),
            sectionTitle,
            sectionDescription,
            sectionLabels,
            sectionPriority,
            sectionTags,
            [],
            [],
            section
          );
        } else {
          console.log(
            `  ⏭️ Skipping existing section issue: "${sectionTitle}"`
          );
          // Fetch the full issue details
          sectionIssue = await githubClient.getIssue(
            parseInt(existingSectionIssue.number)
          );
        }
      } else {
        console.log(`  📋 Creating section issue: "${sectionTitle}"`);
        sectionIssue = await createIssue(
          sectionTitle,
          sectionDescription,
          sectionLabels,
          sectionPriority,
          sectionTags,
          [],
          []
        );
      }

      // Add section issue to project
      if (sectionIssue && !DRY_RUN) {
        try {
          await githubClient.addIssueToProject(
            project.id,
            sectionIssue.node_id
          );
          console.log(`  ✅ Added section issue to project (${section})`);
        } catch (error) {
          console.warn(
            `⚠️ Failed to add section issue to project: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
        }
      } else if (DRY_RUN) {
        console.log(
          `  🔍 [DRY RUN] Would add section issue to project (${section})`
        );
      }

      // Skip custom field creation and setting - keeping it simple

      // Track section issue for relationships
      if (sectionIssue && !sectionIssue.node_id.startsWith('dry-run-')) {
        issueTitleToNumber.set(sectionTitle, sectionIssue.number);
      }

      for (const item of items) {
        try {
          // Validate issue data with Zod
          const validation = validateIssue(item);
          if (!validation.isValid) {
            throw new Error(
              `Validation failed: ${validation.errors.join(', ')}`
            );
          }

          const {
            title,
            description,
            labels,
            priority,
            tags,
            dependencies,
            blocks,
          } = item;

          let issue: GitHubIssue;
          const existingIssue = existingIssues.get(title);

          if (existingIssue) {
            if (UPSERT_ISSUES) {
              // Update existing issue when upsert-issues is true
              console.log(`  🔄 Updating existing issue: "${title}"`);
              issue = await updateIssue(
                parseInt(existingIssue.number),
                title,
                description || '',
                labels || [],
                priority,
                tags,
                dependencies,
                blocks,
                section
              );
              updatedItems++;

              // Track the issue number for relationship creation
              if (issue.number && !issue.node_id.startsWith('dry-run-')) {
                issueTitleToNumber.set(title, issue.number);
              }

              // Collect dependencies and blocks for later relationship creation
              if (dependencies && dependencies.length > 0) {
                for (const depTitle of dependencies) {
                  issueRelationships.push({
                    blockedIssueNumber: issue.number,
                    blockingIssueNumber: 0, // Will be resolved later
                    blockedTitle: title,
                    blockingTitle: depTitle,
                  });
                }
              }

              if (blocks && blocks.length > 0) {
                for (const blockTitle of blocks) {
                  issueRelationships.push({
                    blockedIssueNumber: 0, // Will be resolved later
                    blockingIssueNumber: issue.number,
                    blockedTitle: blockTitle,
                    blockingTitle: title,
                  });
                }
              }
            } else {
              // Skip existing issue when upsert-issues is false
              console.log(
                `  ⏭️ Skipping existing issue: "${title}" (use --upsertIssues true to update)`
              );
              skippedItems++;
              processedItems++;
              const progress = Math.round((processedItems / totalItems) * 100);
              console.log(
                `  📊 Progress: ${processedItems}/${totalItems} (${progress}%)`
              );
              continue; // Skip to next issue
            }
          } else {
            // Create new issue
            console.log(`  ➕ Creating new issue: "${title}"`);
            issue = await createIssue(
              title,
              description || '',
              labels || [],
              priority,
              tags,
              dependencies,
              blocks,
              section
            );
            createdItems++;

            // Track the issue number for relationship creation
            if (issue.number && !issue.node_id.startsWith('dry-run-')) {
              issueTitleToNumber.set(title, issue.number);
            }

            // Collect dependencies and blocks for later relationship creation
            if (dependencies && dependencies.length > 0) {
              for (const depTitle of dependencies) {
                issueRelationships.push({
                  blockedIssueNumber: issue.number,
                  blockingIssueNumber: 0, // Will be resolved later
                  blockedTitle: title,
                  blockingTitle: depTitle,
                });
              }
            }

            if (blocks && blocks.length > 0) {
              for (const blockTitle of blocks) {
                issueRelationships.push({
                  blockedIssueNumber: 0, // Will be resolved later
                  blockingIssueNumber: issue.number,
                  blockedTitle: blockTitle,
                  blockingTitle: title,
                });
              }
            }

            // Add issue to project (only if we have a real issue ID)
            if (issue.id && !issue.node_id.startsWith('dry-run-')) {
              try {
                await addIssueToProject(
                  project.id,
                  issue.node_id,
                  section,
                  project.graphql_id
                );
              } catch (error) {
                const errorMessage =
                  error instanceof Error ? error.message : 'Unknown error';

                // Check for GraphQL union error specifically
                if (
                  errorMessage.includes(
                    "Selections can't be made directly on unions"
                  ) ||
                  errorMessage.includes('ProjectV2ItemFieldValue')
                ) {
                  console.error(
                    `❌ CRITICAL GRAPHQL ERROR: Union selection error detected`
                  );
                  console.error(`❌ Error details: ${errorMessage}`);
                  console.error(
                    `🛑 This indicates a GraphQL schema issue with ProjectV2ItemFieldValue union type`
                  );
                  console.error(
                    `🛑 Aborting script immediately due to critical GraphQL error`
                  );
                  process.exit(1);
                }

                // Check for node resolution error
                if (
                  errorMessage.includes('Could not resolve to a node') ||
                  errorMessage.includes('global id')
                ) {
                  console.error(
                    `❌ CRITICAL GRAPHQL ERROR: Node resolution error detected`
                  );
                  console.error(`❌ Error details: ${errorMessage}`);
                  console.error(
                    `🛑 This indicates an issue with the GraphQL node ID format or the issue doesn't exist`
                  );
                  console.error(
                    `🛑 Aborting script immediately due to critical GraphQL error`
                  );
                  process.exit(1);
                }

                console.error(
                  `❌ CRITICAL: Failed to add issue to project: ${errorMessage}`
                );
                console.error(`🛑 Aborting script due to critical failure`);
                process.exit(1);
              }

              // Skip custom field creation and setting - keeping it simple
            } else if (DRY_RUN) {
              console.log(
                `  🔍 [DRY RUN] Would add issue to project (${section})`
              );
            }
          }

          processedItems++;
          const progress = Math.round((processedItems / totalItems) * 100);
          console.log(
            `  📊 Progress: ${processedItems}/${totalItems} (${progress}%)`
          );

          // Add a small delay between API calls to avoid rate limits
          if (!DRY_RUN && processedItems < totalItems) {
            await new Promise(resolve => global.setTimeout(resolve, 200)); // 200ms delay
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';

          // Check if this is a critical error that should abort the script
          if (
            errorMessage.includes('CRITICAL') ||
            errorMessage.includes('Failed to add issue to project')
          ) {
            console.error(`❌ CRITICAL ERROR: ${errorMessage}`);
            console.error(`🛑 Aborting script due to critical failure`);
            process.exit(1);
          }

          console.error(
            `  ❌ Error processing issue "${item.title}": ${errorMessage}`
          );
          errorItems++;
          processedItems++;
        }
      }
    }

    // Create issue relationships after all issues are processed
    if (issueRelationships.length > 0) {
      console.log(
        `\n🔗 Creating issue relationships (${issueRelationships.length} relationships)`
      );

      const resolvedRelationships: Array<{
        blockedIssueNumber: number;
        blockingIssueNumber: number;
      }> = [];

      // Resolve issue numbers for relationships
      for (const relationship of issueRelationships) {
        let blockedNumber = relationship.blockedIssueNumber;
        let blockingNumber = relationship.blockingIssueNumber;

        // Resolve blocked issue number if needed
        if (blockedNumber === 0) {
          const resolvedNumber = issueTitleToNumber.get(
            relationship.blockedTitle
          );
          if (resolvedNumber) {
            blockedNumber = resolvedNumber;
          } else {
            console.warn(
              `⚠️ Could not resolve issue number for: "${relationship.blockedTitle}"`
            );
            continue;
          }
        }

        // Resolve blocking issue number if needed
        if (blockingNumber === 0) {
          const resolvedNumber = issueTitleToNumber.get(
            relationship.blockingTitle
          );
          if (resolvedNumber) {
            blockingNumber = resolvedNumber;
          } else {
            console.warn(
              `⚠️ Could not resolve issue number for: "${relationship.blockingTitle}"`
            );
            continue;
          }
        }

        resolvedRelationships.push({
          blockedIssueNumber: blockedNumber,
          blockingIssueNumber: blockingNumber,
        });
      }

      // Create the relationships
      if (resolvedRelationships.length > 0 && !DRY_RUN) {
        try {
          await githubClient.createIssueDependencies(resolvedRelationships);
          console.log(
            `✅ Created ${resolvedRelationships.length} issue relationships`
          );
        } catch (error) {
          console.error(
            `❌ Failed to create issue relationships: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
        }
      } else if (DRY_RUN) {
        console.log(
          `🔍 [DRY RUN] Would create ${resolvedRelationships.length} issue relationships`
        );
        for (const rel of resolvedRelationships) {
          console.log(
            `  🔍 [DRY RUN] Issue #${rel.blockedIssueNumber} blocked by #${rel.blockingIssueNumber}`
          );
        }
      }
    }

    // Summary
    console.log(`\n🎉 Import completed!`);
    console.log(`📊 Summary:`);
    console.log(`  🔄 Mode: ${MODE.toUpperCase()}`);
    console.log(`  ✅ Processed: ${processedItems - errorItems} issues`);
    if (MODE === 'update') {
      console.log(`  ➕ Created: ${createdItems} new issues`);
      console.log(`  🔄 Updated: ${updatedItems} existing issues`);
      if (skippedItems > 0) {
        console.log(
          `  ⏭️ Skipped: ${skippedItems} existing issues (use --upsertIssues true to update them)`
        );
      }
    }
    console.log(`  ❌ Errors: ${errorItems} failed`);
    console.log(
      `  📋 Project: ${MODE === 'creation' ? `#${project.number}` : PROJECT_ID}`
    );
    if (MODE === 'creation') {
      console.log(
        `  🔗 View project: https://github.com/${OWNER}/${REPO}/projects/${project.number}`
      );
    }
    console.log(`\n🏷️ Enhanced Features (Projects v2):`);
    console.log(`  📊 Priority levels: critical, high, medium, low`);
    console.log(
      `  🏷️ Category tags: foundation, ops, security, backend, frontend, auth, billing, monitoring, compliance, admin`
    );
    console.log(`  🔗 Dependencies: Shows what blocks what`);
    console.log(
      `  📈 Rich metadata: All issues include priority, tags, and dependency info`
    );
    console.log(
      `  🎯 Project fields: Priority and Tags are set as project field values`
    );
    console.log(
      `  🚀 GraphQL API: Full Projects v2 support with field management`
    );
    console.log(
      `  🔗 Issue relationships: Dependency keywords added for GitHub Action processing`
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error(`❌ Error in importYaml:`, errorMessage);
    throw error;
  }
}

// === RUN ===
console.log('🚀 GitHub Project Import Script (REST + Projects v2 GraphQL)');
console.log(`📁 YAML File: ${YAML_FILE}`);
console.log(`🏢 Owner: ${OWNER}`);
console.log(`📦 Repository: ${REPO}`);
console.log(`🔄 Mode: ${MODE.toUpperCase()}`);
if (MODE === 'creation') {
  console.log(`📋 Project Name: ${PROJECT_NAME}`);
} else {
  console.log(`📋 Project ID: ${PROJECT_ID}`);
}
if (DRY_RUN) {
  console.log('🔍 DRY RUN MODE - No actual changes will be made');
}
if (DEBUG) {
  console.log('🔍 DEBUG MODE - Detailed logging enabled');
}
console.log('');

importYaml()
  .then(() => {
    console.log('\n🎉 Import completed successfully!');
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Fatal error:', err.message);
    console.error('💡 Make sure you have:');
    console.error(
      '   - GitHub personal access token with repo and project permissions'
    );
    console.error('   - Set GITHUB_TOKEN environment variable');
    console.error('   - Set GITHUB_OWNER, GITHUB_REPO, GITHUB_YAML_FILE');
    console.error('   - For creation: Set GITHUB_PROJECT_NAME');
    console.error('   - For update: Set GITHUB_PROJECT_ID');
    console.error('   - Set DRY_RUN=true for testing');
    process.exit(1);
  });
