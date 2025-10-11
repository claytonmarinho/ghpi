import { Octokit } from '@octokit/rest';
import { GitHubProjectsV2Client } from './graphql-client.js';
import type {
  ExistingIssuesMap,
  GitHubClient,
  GitHubIssue,
  GitHubProject,
} from './types.js';

// Rate limiting is handled by the GraphQL client

export class GitHubAPIClient implements GitHubClient {
  public octokit: Octokit;
  public owner: string;
  public repo: string | undefined;
  private projectsV2Client: GitHubProjectsV2Client;
  private projectGraphqlIds: Map<number, string> = new Map();

  constructor(owner: string, repo: string | undefined, token: string) {
    this.owner = owner;
    this.repo = repo;

    console.log(`🔍 [DEBUG] Token type: ${typeof token}, value: ${token}`);

    // Create authenticated Octokit instance for REST API
    this.octokit = new Octokit({
      auth: token,
    });

    // Create GraphQL client for Projects v2
    this.projectsV2Client = new GitHubProjectsV2Client(token);
  }

  /**
   * Helper method to ensure repository is available for operations that require it
   */
  private ensureRepository(): string {
    if (!this.repo) {
      throw new Error('Repository is required for this operation');
    }
    return this.repo;
  }

  /**
   * Get color for a label based on its name and type
   */
  private getLabelColor(name: string): string {
    // Priority colors
    if (name.startsWith('priority:')) {
      const priority = name.split(':')[1];
      switch (priority) {
        case 'critical':
          return 'd73a4a'; // Red
        case 'high':
          return 'ff9800'; // Orange
        case 'medium':
          return 'ffc107'; // Yellow
        case 'low':
          return '28a745'; // Green
        default:
          return '6c757d'; // Gray
      }
    }

    // Priority with hyphen format
    if (name.startsWith('priority-')) {
      const priority = name.split('-')[1];
      switch (priority) {
        case 'critical':
          return 'd73a4a'; // Red
        case 'high':
          return 'ff9800'; // Orange
        case 'medium':
          return 'ffc107'; // Yellow
        case 'low':
          return '28a745'; // Green
        default:
          return '6c757d'; // Gray
      }
    }

    // Area colors
    if (name.startsWith('area:')) {
      const area = name.split(':')[1];
      switch (area) {
        case 'foundation':
          return '6f42c1'; // Purple
        case 'auth':
          return 'e83e8c'; // Pink
        case 'frontend':
          return '007bff'; // Blue
        case 'backend':
          return '20c997'; // Teal
        case 'admin':
          return '6c757d'; // Gray
        default:
          return '6c757d'; // Gray
      }
    }

    // Type colors
    if (name.startsWith('type:')) {
      const type = name.split(':')[1];
      switch (type) {
        case 'feature':
          return '28a745'; // Green
        case 'bug':
          return 'dc3545'; // Red
        case 'task':
          return '17a2b8'; // Cyan
        case 'security':
          return 'fd7e14'; // Orange
        case 'devops':
          return '6f42c1'; // Purple
        case 'performance':
          return '20c997'; // Teal
        case 'integration':
          return '6c757d'; // Gray
        default:
          return '6c757d'; // Gray
      }
    }

    // Tag colors
    if (name.startsWith('tag-')) {
      const tag = name.split('-')[1];
      switch (tag) {
        case 'foundation':
          return '6f42c1'; // Purple
        case 'auth':
          return 'e83e8c'; // Pink
        case 'security':
          return 'fd7e14'; // Orange
        case 'frontend':
          return '007bff'; // Blue
        case 'backend':
          return '20c997'; // Teal
        case 'ops':
          return '6c757d'; // Gray
        case 'monitoring':
          return '17a2b8'; // Cyan
        case 'compliance':
          return '28a745'; // Green
        case 'admin':
          return '6c757d'; // Gray
        case 'billing':
          return 'ffc107'; // Yellow
        default:
          return '6c757d'; // Gray
      }
    }

    // Default color for unknown labels
    return '6c757d'; // Gray
  }

  /**
   * Get description for a label based on its name and type
   */
  private getLabelDescription(name: string): string {
    if (name.startsWith('priority:') || name.startsWith('priority-')) {
      const priority = name.split(/[:|-]/)[1];
      return `Priority level: ${priority}`;
    }

    if (name.startsWith('area:')) {
      const area = name.split(':')[1];
      return `Area: ${area}`;
    }

    if (name.startsWith('type:')) {
      const type = name.split(':')[1];
      return `Type: ${type}`;
    }

    if (name.startsWith('tag-')) {
      const tag = name.split('-')[1];
      return `Tag: ${tag}`;
    }

    return '';
  }

  /**
   * Create a label with color if it doesn't exist
   */
  async createLabelIfNotExists(
    name: string,
    color?: string,
    description?: string
  ): Promise<void> {
    try {
      // Use automatic color and description if not provided
      const labelColor = color || this.getLabelColor(name);
      const labelDescription = description || this.getLabelDescription(name);

      // Check if we're in dry run mode
      if (process.env['DRY_RUN'] === 'true') {
        console.log(
          `  🔍 [DRY RUN] Would create label: ${name} (${labelColor})`
        );
        return;
      }

      // Check if label already exists
      try {
        await this.octokit.rest.issues.getLabel({
          owner: this.owner,
          repo: this.ensureRepository(),
          name,
        });
        // Label exists, no need to create
        return;
      } catch (_error) {
        // Label doesn't exist, create it
        await this.octokit.rest.issues.createLabel({
          owner: this.owner,
          repo: this.ensureRepository(),
          name,
          color: labelColor,
          description: labelDescription,
        });
        console.log(`  🏷️ Created label: ${name} (${labelColor})`);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.warn(`⚠️ Failed to create label '${name}': ${errorMessage}`);
    }
  }

  /**
   * Get the GraphQL ID for a project, with fallback to conversion
   */
  private getProjectGraphqlId(projectId: number): string {
    // Return stored GraphQL ID if available
    if (this.projectGraphqlIds.has(projectId)) {
      return this.projectGraphqlIds.get(projectId)!;
    }

    // Fallback to conversion (may not work for newer projects)
    return `PVT_kwDO${projectId}`;
  }

  /**
   * Store the GraphQL ID for a project
   */
  private storeProjectGraphqlId(projectId: number, graphqlId: string): void {
    this.projectGraphqlIds.set(projectId, graphqlId);
  }

  /**
   * Check if the GitHub token is valid and has necessary permissions
   */
  async checkAuth(): Promise<boolean> {
    try {
      const { data } = await this.octokit.rest.users.getAuthenticated();
      console.log(`✅ Authenticated as: ${data.login}`);
      return true;
    } catch (error) {
      console.error(
        '❌ GitHub authentication failed:',
        error instanceof Error ? error.message : 'Unknown error'
      );
      return false;
    }
  }

  /**
   * Create a new issue using GitHub's REST API
   */
  async createIssue(
    title: string,
    body: string,
    labels: string[] = []
  ): Promise<GitHubIssue> {
    try {
      // Create labels with colors if they don't exist
      for (const label of labels) {
        await this.createLabelIfNotExists(label);
      }

      const { data } = await this.octokit.rest.issues.create({
        owner: this.owner,
        repo: this.ensureRepository(),
        title,
        body,
        labels,
      });

      return {
        number: data.number,
        id: data.id,
        node_id: data.node_id,
        title: data.title,
        body: data.body || '',
        state: data.state as 'open' | 'closed',
        created_at: data.created_at,
        updated_at: data.updated_at,
        html_url: data.html_url,
        labels: data.labels.map(label => ({
          id:
            typeof label === 'object' && label !== null && 'id' in label
              ? (label.id as number) || 0
              : 0,
          name:
            typeof label === 'object' && label !== null && 'name' in label
              ? (label.name as string) || String(label)
              : String(label),
          color:
            typeof label === 'object' && label !== null && 'color' in label
              ? (label.color as string) || ''
              : '',
        })),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create issue "${title}": ${errorMessage}`);
    }
  }

  /**
   * Update an existing issue using GitHub's REST API
   */
  async updateIssue(
    issueNumber: number,
    title: string,
    body: string,
    labels: string[] = []
  ): Promise<GitHubIssue> {
    try {
      // Create labels with colors if they don't exist
      for (const label of labels) {
        await this.createLabelIfNotExists(label);
      }

      const { data } = await this.octokit.rest.issues.update({
        owner: this.owner,
        repo: this.ensureRepository(),
        issue_number: issueNumber,
        title,
        body,
        labels,
      });

      return {
        number: data.number,
        id: data.id,
        node_id: data.node_id,
        title: data.title,
        body: data.body || '',
        state: data.state as 'open' | 'closed',
        created_at: data.created_at,
        updated_at: data.updated_at,
        html_url: data.html_url,
        labels: data.labels.map(label => ({
          id:
            typeof label === 'object' && label !== null && 'id' in label
              ? (label.id as number) || 0
              : 0,
          name:
            typeof label === 'object' && label !== null && 'name' in label
              ? (label.name as string) || String(label)
              : String(label),
          color:
            typeof label === 'object' && label !== null && 'color' in label
              ? (label.color as string) || ''
              : '',
        })),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(
        `Failed to update issue #${issueNumber} "${title}": ${errorMessage}`
      );
    }
  }

  /**
   * Create a new GitHub project (v2) - repository-linked or account-level
   */
  async createProject(name: string, body?: string): Promise<GitHubProject> {
    try {
      let projectNumber: number;
      let htmlUrl: string;

      let projectV2: { id: string; number: number };

      // Check if we should create a repository-linked project or account-level project
      if (this.repo) {
        // Create project linked to the repository
        const result = await this.createRepositoryProject(name, body);
        projectNumber = result.number;
        projectV2 = result.projectV2;
        // Store the GraphQL ID for field operations
        this.storeProjectGraphqlId(projectNumber, projectV2.id);
        htmlUrl = `https://github.com/${this.owner}/${this.repo}/projects/${projectNumber}`;
        console.log(`📋 Created repository-linked project #${projectNumber}`);
      } else {
        // Create account-level project using GraphQL
        const ownerNodeId = await this.projectsV2Client.getOwnerNodeId(
          this.owner
        );
        projectV2 = await this.projectsV2Client.createProjectV2({
          ownerId: ownerNodeId,
          title: name,
          ...(body && { body }),
        });
        projectNumber = projectV2.number;
        // Store the GraphQL ID for field operations
        this.storeProjectGraphqlId(projectNumber, projectV2.id);
        htmlUrl = `https://github.com/${this.owner}/projects/${projectNumber}`;
        console.log(`📋 Created account-level project #${projectNumber}`);
      }

      return {
        id: projectNumber,
        number: projectNumber,
        name: name,
        body: body || '',
        state: 'open',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        html_url: htmlUrl,
        owner_url: `https://github.com/${this.owner}`,
        url: `https://api.github.com/projects/${projectV2.id}`,
        // Store the original GraphQL ID for later use
        graphql_id: projectV2.id,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create project "${name}": ${errorMessage}`);
    }
  }

  /**
   * Create a custom field in a GitHub Project v2
   */
  async createProjectField(
    projectId: number,
    fieldName: string,
    fieldType: 'TEXT' | 'SINGLE_SELECT' | 'NUMBER' | 'DATE' = 'TEXT',
    options?: string[]
  ): Promise<void> {
    try {
      const graphqlProjectId = this.getProjectGraphqlId(projectId);

      // First check if field already exists
      try {
        await this.projectsV2Client.findProjectV2FieldByName(
          graphqlProjectId,
          fieldName
        );
        console.log(
          `  ℹ️ Field '${fieldName}' already exists in project ${projectId}`
        );
        return;
      } catch (_error) {
        // Field doesn't exist, create it
        console.log(
          `  🔧 Creating custom field '${fieldName}' in project ${projectId}`
        );
      }

      // Create the field using GraphQL
      const fieldInput = {
        projectId: graphqlProjectId,
        name: fieldName,
        dataType: fieldType,
        ...(fieldType === 'SINGLE_SELECT' &&
          options && { options: options.map(opt => ({ name: opt })) }),
      };

      await this.projectsV2Client.createProjectV2Field(fieldInput);
      console.log(
        `  ✅ Created custom field '${fieldName}' (${fieldType}) in project ${projectId}`
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.warn(
        `⚠️ Failed to create custom field '${fieldName}': ${errorMessage}`
      );
    }
  }

  /**
   * Create a label with color if it doesn't exist
   */

  /**
   * Get a single issue by number
   */
  async getIssue(issueNumber: number): Promise<GitHubIssue> {
    try {
      const { data } = await this.octokit.rest.issues.get({
        owner: this.owner,
        repo: this.ensureRepository(),
        issue_number: issueNumber,
      });

      return {
        number: data.number,
        id: data.id,
        node_id: data.node_id,
        title: data.title,
        body: data.body || '',
        state: data.state as 'open' | 'closed',
        created_at: data.created_at,
        updated_at: data.updated_at,
        html_url: data.html_url,
        labels:
          data.labels?.map(label =>
            typeof label === 'string'
              ? { id: 0, name: label, color: '6c757d' }
              : {
                  id: label.id || 0,
                  name: label.name || 'unknown',
                  color: label.color || '6c757d',
                }
          ) || [],
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get issue #${issueNumber}: ${errorMessage}`);
    }
  }

  /**
   * Get project by ID using GraphQL
   */
  async getProject(projectId: number): Promise<GitHubProject> {
    try {
      // Convert numeric ID to GraphQL ID format
      const graphqlId = `PVT_kwDO${projectId}`;

      // Get the project using GraphQL
      const projectV2 = await this.projectsV2Client.getProjectV2(graphqlId);

      // Convert ProjectV2 to GitHubProject format for backward compatibility
      return {
        id: projectId,
        number: projectV2.number,
        name: projectV2.title,
        body: projectV2.shortDescription || '',
        state: projectV2.closed ? 'closed' : 'open',
        created_at: projectV2.createdAt,
        updated_at: projectV2.updatedAt,
        html_url: projectV2.url,
        owner_url: `https://github.com/${this.owner}`,
        url: `https://api.github.com/projects/${projectV2.id}`,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get project ${projectId}: ${errorMessage}`);
    }
  }

  /**
   * Add an issue to a project using GraphQL
   */
  async addIssueToProject(
    projectId: number,
    issueNodeId: string,
    graphqlProjectId?: string
  ): Promise<void> {
    try {
      console.log(
        `🔍 [DEBUG] Adding issue ${issueNodeId} to project ${projectId}`
      );

      // Use provided GraphQL ID or fallback to conversion
      const projectGraphqlId = graphqlProjectId || `PVT_kwDO${projectId}`;

      console.log(
        `🔍 [DEBUG] GraphQL IDs: project=${projectGraphqlId}, content=${issueNodeId}`
      );
      console.log(`🔍 [DEBUG] Using issue node ID directly: ${issueNodeId}`);

      // Add the issue to the project using GraphQL
      await this.projectsV2Client.addProjectV2Item({
        projectId: projectGraphqlId,
        contentId: issueNodeId,
      });
      console.log(`  ✅ Added issue ${issueNodeId} to project ${projectId}`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(
        `Failed to add issue ${issueNodeId} to project ${projectId}: ${errorMessage}`
      );
    }
  }

  /**
   * Get existing issues from a project using GraphQL
   */
  async getProjectIssues(projectId: number): Promise<ExistingIssuesMap> {
    try {
      // Convert numeric project ID to GraphQL ID format
      const graphqlProjectId = `PVT_kwDO${projectId}`;

      // Get project items using GraphQL
      const items =
        await this.projectsV2Client.getProjectV2Items(graphqlProjectId);

      // Convert to ExistingIssuesMap format
      const existingIssues = new Map();

      for (const item of items) {
        if (item.content.type === 'ISSUE') {
          // Extract numeric issue number from the content ID
          const issueNumber = item.content.number.toString();
          const issueId = item.content.id;

          existingIssues.set(item.content.title, {
            id: issueId,
            number: issueNumber,
            url: item.content.url,
          });
        }
      }

      return existingIssues;
    } catch (error) {
      console.warn(
        `Failed to get existing issues from project ${projectId}:`,
        error
      );
      return new Map();
    }
  }

  /**
   * Search for existing issues by title
   */
  async searchIssuesByTitle(title: string): Promise<GitHubIssue[]> {
    try {
      const { data } = await this.octokit.rest.search.issuesAndPullRequests({
        q: `repo:${this.owner}/${this.repo} is:issue "${title}"`,
      });

      return data.items.map(issue => ({
        number: issue.number,
        id: issue.id,
        node_id: issue.node_id,
        title: issue.title,
        body: issue.body || '',
        state: issue.state as 'open' | 'closed',
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        html_url: issue.html_url,
        labels: issue.labels.map(label => ({
          id:
            typeof label === 'object' && label !== null && 'id' in label
              ? (label.id as number) || 0
              : 0,
          name:
            typeof label === 'object' && label !== null && 'name' in label
              ? (label.name as string) || String(label)
              : String(label),
          color:
            typeof label === 'object' && label !== null && 'color' in label
              ? (label.color as string) || ''
              : '',
        })),
      }));
    } catch (error) {
      console.warn(`Failed to search for issues with title "${title}":`, error);
      return [];
    }
  }

  /**
   * Set project field value for an issue using GraphQL
   */
  async setProjectFieldValue(
    projectId: number,
    issueNodeId: string,
    fieldName: string,
    fieldValue: string
  ): Promise<void> {
    try {
      // Use the stored GraphQL ID if available, otherwise convert from numeric ID
      const graphqlProjectId = this.getProjectGraphqlId(projectId);

      // Find the field by name
      const field = await this.projectsV2Client.findProjectV2FieldByName(
        graphqlProjectId,
        fieldName
      );

      if (!field) {
        console.warn(`Field '${fieldName}' not found in project ${projectId}`);
        return;
      }

      // Get project items to find the item ID
      const items =
        await this.projectsV2Client.getProjectV2Items(graphqlProjectId);
      const item = items.find(i => i.content.id === issueNodeId);

      if (!item) {
        console.warn(`Issue ${issueNodeId} not found in project ${projectId}`);
        return;
      }

      // Prepare the field value based on field type
      const value: Record<string, string | number> = {};

      if (field.dataType === 'TEXT') {
        value['text'] = fieldValue;
      } else if (field.dataType === 'NUMBER') {
        value['number'] = parseInt(fieldValue);
      } else if (field.dataType === 'SINGLE_SELECT') {
        const optionId = this.projectsV2Client.findFieldOptionByName(
          field,
          fieldValue
        );
        if (optionId) {
          value['singleSelectOptionId'] = optionId;
        } else {
          console.warn(
            `Option '${fieldValue}' not found for field '${fieldName}'`
          );
          return;
        }
      } else if (field.dataType === 'DATE') {
        value['date'] = fieldValue;
      }

      // Update the field value
      await this.projectsV2Client.updateProjectV2ItemFieldValue({
        projectId: graphqlProjectId,
        itemId: item.id,
        fieldId: field.id,
        value: value,
      });

      console.log(
        `  ✅ Set ${fieldName} to '${fieldValue}' for issue ${issueNodeId}`
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.warn(
        `Failed to set field '${fieldName}' for issue ${issueNodeId}: ${errorMessage}`
      );
    }
  }

  /**
   * Get repository information
   */
  async getRepository(): Promise<{
    id: number;
    name: string;
    full_name: string;
  }> {
    try {
      const { data } = await this.octokit.rest.repos.get({
        owner: this.owner,
        repo: this.ensureRepository(),
      });

      return {
        id: data.id,
        name: data.name,
        full_name: data.full_name,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(
        `Failed to get repository ${this.owner}/${this.repo}: ${errorMessage}`
      );
    }
  }

  /**
   * Create a "blocked by" relationship between issues using GitHub's issue dependencies API
   */
  async createIssueDependency(
    blockedIssueNumber: number,
    blockingIssueNumber: number
  ): Promise<void> {
    try {
      console.log(
        `🔍 [DEBUG] Creating dependency: Issue #${blockedIssueNumber} blocked by #${blockingIssueNumber}`
      );

      // Try the GitHub issue dependencies API
      try {
        // First, get the issue IDs for both issues
        const { data: _blockedIssue } = await this.octokit.rest.issues.get({
          owner: this.owner,
          repo: this.ensureRepository(),
          issue_number: blockedIssueNumber,
        });

        const { data: blockingIssue } = await this.octokit.rest.issues.get({
          owner: this.owner,
          repo: this.ensureRepository(),
          issue_number: blockingIssueNumber,
        });

        // Try to create the dependency using the issue dependencies API
        await this.octokit.request(
          'POST /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked',
          {
            owner: this.owner,
            repo: this.ensureRepository(),
            issue_number: blockedIssueNumber,
            blocked_by: [blockingIssue.id],
          }
        );

        console.log(
          `  🔗 Created dependency: Issue #${blockedIssueNumber} is blocked by #${blockingIssueNumber}`
        );
      } catch (_apiError) {
        console.log(`🔍 [DEBUG] API approach failed, using fallback method...`);

        // Fallback: Add dependency keywords to issue descriptions (only if not already present)
        const { data: issue } = await this.octokit.rest.issues.get({
          owner: this.owner,
          repo: this.ensureRepository(),
          issue_number: blockedIssueNumber,
        });

        // Check if dependency information is already in the issue body
        const hasDependencyInfo =
          issue.body?.includes('**Dependencies:**') ||
          issue.body?.includes('blocked by #');

        if (!hasDependencyInfo) {
          const dependencyText = `\n\n---\n\n**Dependencies:**\n- blocked by #${blockingIssueNumber}`;
          const updatedBody = issue.body + dependencyText;

          await this.octokit.rest.issues.update({
            owner: this.owner,
            repo: this.ensureRepository(),
            issue_number: blockedIssueNumber,
            body: updatedBody,
          });

          console.log(
            `  🔗 Added dependency keywords: Issue #${blockedIssueNumber} blocked by #${blockingIssueNumber}`
          );
        } else {
          console.log(
            `  ℹ️ Dependency information already present in issue #${blockedIssueNumber}`
          );
        }
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.error(`❌ Failed to create dependency:`, errorMessage);
      throw new Error(
        `Failed to create dependency between issues #${blockedIssueNumber} and #${blockingIssueNumber}: ${errorMessage}`
      );
    }
  }

  /**
   * Create multiple issue dependencies from a mapping
   */
  async createIssueDependencies(
    issueDependencies: Array<{
      blockedIssueNumber: number;
      blockingIssueNumber: number;
    }>
  ): Promise<void> {
    console.log(
      `🔗 Creating ${issueDependencies.length} GitHub issue relationships...`
    );

    for (const dependency of issueDependencies) {
      try {
        await this.createIssueDependency(
          dependency.blockedIssueNumber,
          dependency.blockingIssueNumber
        );
        // Add a small delay to avoid rate limits
        await new Promise(resolve => global.setTimeout(resolve, 200));
      } catch (error) {
        console.error(
          `❌ Failed to create relationship between #${dependency.blockedIssueNumber} and #${dependency.blockingIssueNumber}: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
        // Continue with other dependencies even if one fails
      }
    }
  }

  /**
   * Create a project directly linked to the repository using GitHub CLI
   */
  private async createRepositoryProject(
    name: string,
    _body?: string
  ): Promise<{ number: number; projectV2: { id: string; number: number } }> {
    if (!this.repo) {
      throw new Error('Repository is required for repository-linked projects');
    }

    try {
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);

      // Check if GitHub CLI is available
      try {
        await execAsync('gh --version');
      } catch (_ghError) {
        throw new Error(
          'GitHub CLI not found. Please install GitHub CLI to create repository-linked projects.'
        );
      }

      // Create the project (account-level first)
      const createCommand = `gh project create --owner ${this.owner} --title "${name}" --format json`;
      console.log(`🔗 Creating project: ${name}`);

      const { stdout: createOutput } = await execAsync(createCommand);

      // Parse JSON output to get project number
      const projectData = JSON.parse(createOutput);
      const projectNumber = projectData.number;

      if (!projectNumber) {
        throw new Error(
          'Failed to extract project number from GitHub CLI JSON output'
        );
      }

      console.log(`✅ Created project #${projectNumber}`);

      // Link the project to the repository
      const linkCommand = `gh project link ${projectNumber} --owner ${this.owner} --repo ${this.repo}`;
      console.log(
        `🔗 Linking project #${projectNumber} to repository ${this.owner}/${this.repo}`
      );

      await execAsync(linkCommand);
      console.log(
        `✅ Successfully linked project #${projectNumber} to repository ${this.owner}/${this.repo}`
      );

      return { number: projectNumber, projectV2: projectData };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create repository project: ${errorMessage}`);
    }
  }
}
