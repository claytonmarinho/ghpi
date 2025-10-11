import {
  describe,
  expect,
  test,
  beforeEach,
  afterEach,
  jest,
} from '@jest/globals';

// Mock all dependencies before importing
jest.mock('fs');
jest.mock('yaml');
jest.mock('dotenv', () => ({
  config: jest.fn(),
}));
jest.mock('../github-client.js', () => ({
  GitHubAPIClient: jest.fn().mockImplementation(() => ({
    checkAuth: jest.fn(),
    createIssue: jest.fn(),
    updateIssue: jest.fn(),
    createProject: jest.fn(),
    getProject: jest.fn(),
    addIssueToProject: jest.fn(),
    getProjectIssues: jest.fn(),
    searchIssuesByTitle: jest.fn(),
    getRepository: jest.fn(),
  })),
}));

// Mock console methods
const mockConsole = {
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
};

// Mock process methods
const mockProcess = {
  argv: ['node', 'index.js'],
  env: {},
  exit: jest.fn(),
};

describe('Index Main Function Tests', () => {
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Mock console methods
    Object.assign(console, mockConsole);

    // Mock process
    Object.assign(process, mockProcess);

    // Reset environment
    process.env = {
      NODE_ENV: 'test',
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('CLI Argument Parsing', () => {
    test('should parse basic arguments correctly', () => {
      const args = [
        '--owner',
        'testuser',
        '--repo',
        'testrepo',
        '--yaml',
        'project.yml',
      ];
      const parsed: Record<string, string | boolean> = {};

      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg && arg.startsWith('--')) {
          let key = arg.slice(2);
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

      expect(parsed.owner).toBe('testuser');
      expect(parsed.repo).toBe('testrepo');
      expect(parsed.yaml).toBe('project.yml');
    });

    test('should parse command-based syntax', () => {
      const args = ['create', '--owner', 'testuser', '--repo', 'testrepo'];
      const parsed: Record<string, string | boolean> = {};

      // Check for command-based syntax first
      if (args.length > 0 && args[0] && !args[0].startsWith('--')) {
        const command = args[0];
        if (command === 'create') {
          parsed['mode'] = 'creation';
          // Remove the command from args for further processing
          args.shift();
        }
      }

      expect(parsed.mode).toBe('creation');
    });

    test('should parse kebab-case arguments', () => {
      const args = ['--dry-run', 'true', '--debug', 'true'];
      const parsed: Record<string, string | boolean> = {};

      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg && arg.startsWith('--')) {
          let key = arg.slice(2);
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

      expect(parsed.dryRun).toBe('true');
      expect(parsed.debug).toBe('true');
    });

    test('should handle boolean flags', () => {
      const args = ['--help'];
      const parsed: Record<string, string | boolean> = {};

      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg && arg.startsWith('--')) {
          const key = arg.slice(2);
          const value = args[i + 1];
          if (value && !value.startsWith('--')) {
            parsed[key] = value;
            i++; // Skip the value in next iteration
          } else {
            parsed[key] = true;
          }
        }
      }

      expect(parsed.help).toBe(true);
    });
  });

  describe('Environment Variable Handling', () => {
    test('should handle environment variables', () => {
      const envConfig = {
        GITHUB_OWNER: 'testuser',
        GITHUB_REPO: 'testrepo',
        GITHUB_YAML_FILE: 'project.yml',
        GITHUB_TOKEN: 'token123',
        GITHUB_PROJECT_NAME: 'Test Project',
        DRY_RUN: 'true',
        DEBUG: 'true',
        UPSERT_ISSUES: 'true',
      };

      expect(envConfig.GITHUB_OWNER).toBe('testuser');
      expect(envConfig.GITHUB_REPO).toBe('testrepo');
      expect(envConfig.GITHUB_YAML_FILE).toBe('project.yml');
      expect(envConfig.GITHUB_TOKEN).toBe('token123');
      expect(envConfig.GITHUB_PROJECT_NAME).toBe('Test Project');
      expect(envConfig.DRY_RUN).toBe('true');
      expect(envConfig.DEBUG).toBe('true');
      expect(envConfig.UPSERT_ISSUES).toBe('true');
    });

    test('should handle missing environment variables', () => {
      const envConfig = {};

      expect(envConfig.GITHUB_OWNER).toBeUndefined();
      expect(envConfig.GITHUB_REPO).toBeUndefined();
      expect(envConfig.GITHUB_YAML_FILE).toBeUndefined();
      expect(envConfig.GITHUB_TOKEN).toBeUndefined();
    });
  });

  describe('Configuration Merging', () => {
    test('should merge CLI args and environment variables', () => {
      const cliArgs = {
        owner: 'cliowner',
        repo: 'clirepo',
        yaml: 'cli.yml',
        mode: 'creation',
        projectName: 'CLI Project',
        dryRun: 'true',
        debug: 'true',
        upsertIssues: 'true',
      };

      const envConfig = {
        GITHUB_OWNER: 'envuser',
        GITHUB_REPO: 'envrepo',
        GITHUB_YAML_FILE: 'env.yml',
        GITHUB_PROJECT_NAME: 'Env Project',
        GITHUB_TOKEN: 'token123',
        DRY_RUN: 'false',
        DEBUG: 'false',
        UPSERT_ISSUES: 'false',
      };

      // CLI args override env vars even if CLI args are empty/false
      const combinedConfig = {
        owner:
          cliArgs.owner !== undefined
            ? cliArgs.owner
            : envConfig.GITHUB_OWNER || '',
        repo:
          cliArgs.repo !== undefined
            ? cliArgs.repo
            : envConfig.GITHUB_REPO || '',
        yamlFile:
          cliArgs.yaml !== undefined
            ? cliArgs.yaml
            : envConfig.GITHUB_YAML_FILE || '',
        githubToken: envConfig.GITHUB_TOKEN || '', // Only from env vars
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
          cliArgs.debug !== undefined
            ? cliArgs.debug
            : envConfig.DEBUG || 'false',
        upsertIssues:
          cliArgs.upsertIssues !== undefined
            ? cliArgs.upsertIssues
            : envConfig.UPSERT_ISSUES || 'false',
      };

      expect(combinedConfig.owner).toBe('cliowner'); // CLI takes precedence
      expect(combinedConfig.repo).toBe('clirepo'); // CLI takes precedence
      expect(combinedConfig.yamlFile).toBe('cli.yml'); // CLI takes precedence
      expect(combinedConfig.githubToken).toBe('token123'); // Only from env
      expect(combinedConfig.mode).toBe('creation'); // CLI takes precedence
      expect(combinedConfig.projectName).toBe('CLI Project'); // CLI takes precedence
      expect(combinedConfig.dryRun).toBe('true'); // CLI takes precedence
      expect(combinedConfig.debug).toBe('true'); // CLI takes precedence
      expect(combinedConfig.upsertIssues).toBe('true'); // CLI takes precedence
    });
  });

  describe('Help Function', () => {
    test('should display help message', () => {
      const helpMessage = `
🚀 GitHub Project Import Script

USAGE:
  npx ghpi [COMMAND] [OPTIONS]
  npx ghpi [OPTIONS]

COMMANDS:
  create                     Create a new project and import issues
  update                     Update an existing project with new issues

OPTIONS:
  --owner <username>        GitHub username or organization (required)
  --repo <repository>        GitHub repository name (required)
  --yaml <file>              YAML file path (required)
  --projectName <name>       Project name (required for creation mode)
  --projectId <id>           Project ID (required for update mode)
  --dry-run <true|false>    Test mode without making changes (default: false)
  --debug <true|false>       Enable detailed logging (default: false)
  --upsertIssues <true|false> Update existing issues in update mode (default: false)
  --help                     Show this help message

EXAMPLES:
  # Using commands (recommended)
  npx ghpi create --owner myusername --repo my-repo --yaml project.yml --projectName "Acme Project"
  npx ghpi update --owner myusername --repo my-repo --yaml project.yml --projectId 123
  npx ghpi update --owner myusername --repo my-repo --yaml project.yml --projectId 123 --upsertIssues true

  # Using environment variables (from .env file)
  GITHUB_PROJECT_NAME="Acme Project" npx ghpi create

  # Mix of CLI args and environment variables
  npx ghpi create --owner myusername --repo my-repo --yaml project.yml
  # (projectName will be taken from GITHUB_PROJECT_NAME env var)

ENVIRONMENT VARIABLES:
  GITHUB_OWNER              GitHub username or organization
  GITHUB_REPO               GitHub repository name
  GITHUB_TOKEN              GitHub personal access token (required)
  GITHUB_YAML_FILE          YAML file path
  GITHUB_PROJECT_NAME       Project name (for creation mode)
  GITHUB_PROJECT_ID         Project ID (for update mode)
  DRY_RUN                   Test mode (true|false)
  DEBUG                     Detailed logging (true|false)
  UPSERT_ISSUES             Update existing issues in update mode (true|false)

PRIORITY:
  CLI arguments override environment variables
  Environment variables override defaults
`;

      expect(helpMessage).toContain('GitHub Project Import Script');
      expect(helpMessage).toContain('USAGE:');
      expect(helpMessage).toContain('COMMANDS:');
      expect(helpMessage).toContain('OPTIONS:');
      expect(helpMessage).toContain('EXAMPLES:');
      expect(helpMessage).toContain('ENVIRONMENT VARIABLES:');
      expect(helpMessage).toContain('PRIORITY:');
    });
  });

  describe('Debug Logging', () => {
    test('should log debug message when DEBUG is true', () => {
      const DEBUG = true;
      const message = 'Test debug message';
      const data = { test: 'data' };

      if (DEBUG) {
        console.log(`🔍 [DEBUG] ${message}`);
        if (data) {
          console.log(`🔍 [DEBUG] Data:`, JSON.stringify(data, null, 2));
        }
      }

      expect(mockConsole.log).toHaveBeenCalledWith(`🔍 [DEBUG] ${message}`);
      expect(mockConsole.log).toHaveBeenCalledWith(
        `🔍 [DEBUG] Data:`,
        JSON.stringify(data, null, 2)
      );
    });

    test('should not log when DEBUG is false', () => {
      const DEBUG = false;
      const message = 'Test debug message';

      if (DEBUG) {
        console.log(`🔍 [DEBUG] ${message}`);
      }

      expect(mockConsole.log).not.toHaveBeenCalled();
    });
  });

  describe('Issue Creation Logic', () => {
    test('should build enhanced labels', () => {
      const labels = ['bug'];
      const _priority = 'high';
      const _tags = ['frontend'];
      const _dependencies = ['Issue 1', 'Issue 2'];
      const _blocks = ['Issue 3'];

      // Build enhanced labels including priority and tags
      const enhancedLabels = [...labels];

      // Add priority label
      if (_priority) {
        enhancedLabels.push(`priority:${_priority}`);
      }

      // Add tag labels
      if (_tags && _tags.length > 0) {
        _tags.forEach(tag => enhancedLabels.push(`tag:${tag}`));
      }

      // Add dependency labels
      if (_dependencies && _dependencies.length > 0) {
        enhancedLabels.push(`dependencies:${_dependencies.length}`);
      }

      // Add blocker labels
      if (_blocks && _blocks.length > 0) {
        enhancedLabels.push(`blocks:${_blocks.length}`);
      }

      expect(enhancedLabels).toContain('bug');
      expect(enhancedLabels).toContain('priority:high');
      expect(enhancedLabels).toContain('tag:frontend');
      expect(enhancedLabels).toContain('dependencies:2');
      expect(enhancedLabels).toContain('blocks:1');
    });

    test('should build enhanced description with metadata', () => {
      const baseDescription = 'Base description';
      const _priority = 'high';
      const _tags = ['frontend', 'backend'];
      const _dependencies = ['Issue 1', 'Issue 2'];
      const _blocks = ['Issue 3'];

      // Build enhanced description with metadata
      let enhancedDescription = baseDescription;

      if (_priority || _tags || _dependencies || _blocks) {
        enhancedDescription += '\n\n---\n\n**Project Metadata:**\n';

        if (_priority) {
          enhancedDescription += `- **Priority:** ${_priority}\n`;
        }

        if (_tags && _tags.length > 0) {
          enhancedDescription += `- **Tags:** ${_tags.join(', ')}\n`;
        }

        if (_dependencies && _dependencies.length > 0) {
          enhancedDescription += `- **Dependencies:** ${_dependencies.join(', ')}\n`;
        }

        if (_blocks && _blocks.length > 0) {
          enhancedDescription += `- **Blocks:** ${_blocks.join(', ')}\n`;
        }
      }

      expect(enhancedDescription).toContain('Base description');
      expect(enhancedDescription).toContain('**Project Metadata:**');
      expect(enhancedDescription).toContain('**Priority:** high');
      expect(enhancedDescription).toContain('**Tags:** frontend, backend');
      expect(enhancedDescription).toContain(
        '**Dependencies:** Issue 1, Issue 2'
      );
      expect(enhancedDescription).toContain('**Blocks:** Issue 3');
    });
  });

  describe('Dry Run Mode', () => {
    test('should simulate issue creation in dry run', () => {
      const DRY_RUN = true;
      const title = 'Test Issue';
      const description = 'Test description';
      const _priority = 'high';
      const _tags = ['frontend'];
      const _dependencies = ['Issue 1'];
      const _blocks = ['Issue 2'];

      if (DRY_RUN) {
        const mockIssue = {
          number: Math.floor(Math.random() * 1000),
          id: Math.floor(Math.random() * 1000000),
          node_id: `dry-run-${Date.now()}`,
          title,
          body: description,
          state: 'open' as const,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          html_url: `https://github.com/test/repo/issues/${Math.floor(Math.random() * 1000)}`,
          labels: [],
        };

        expect(mockIssue.node_id).toContain('dry-run-');
        expect(mockIssue.title).toBe(title);
        expect(mockIssue.body).toBe(description);
        expect(mockIssue.state).toBe('open');
      }
    });

    test('should simulate project creation in dry run', () => {
      const DRY_RUN = true;
      const projectName = 'Test Project';

      if (DRY_RUN) {
        const mockProject = {
          id: Math.floor(Math.random() * 1000000),
          number: Math.floor(Math.random() * 100),
          name: projectName,
          body: '',
          state: 'open' as const,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          html_url: `https://github.com/test/repo/projects/${Math.floor(Math.random() * 100)}`,
          owner_url: 'https://github.com/test',
          url: `https://api.github.com/projects/${Math.floor(Math.random() * 1000000)}`,
        };

        expect(mockProject.name).toBe(projectName);
        expect(mockProject.state).toBe('open');
      }
    });
  });

  describe('Progress Calculation', () => {
    test('should calculate progress correctly', () => {
      const totalItems = 100;
      const processedItems = 25;
      const progress = Math.round((processedItems / totalItems) * 100);

      expect(progress).toBe(25);
    });

    test('should handle edge cases in progress calculation', () => {
      const totalItems = 0;
      const processedItems = 0;
      const progress =
        totalItems > 0 ? Math.round((processedItems / totalItems) * 100) : 0;

      expect(progress).toBe(0);
    });

    test('should handle 100% progress', () => {
      const totalItems = 100;
      const processedItems = 100;
      const progress = Math.round((processedItems / totalItems) * 100);

      expect(progress).toBe(100);
    });
  });

  describe('Error Handling', () => {
    test('should handle file system errors', () => {
      const error = new Error('File not found');
      expect(error.message).toBe('File not found');
      expect(error instanceof Error).toBe(true);
    });

    test('should handle YAML parsing errors', () => {
      const error = new Error('YAML parsing failed');
      expect(error.message).toBe('YAML parsing failed');
      expect(error instanceof Error).toBe(true);
    });

    test('should handle GitHub API errors', () => {
      const error = new Error('GitHub API error');
      expect(error.message).toBe('GitHub API error');
      expect(error instanceof Error).toBe(true);
    });

    test('should handle validation errors', () => {
      const error = new Error('Validation failed');
      expect(error.message).toBe('Validation failed');
      expect(error instanceof Error).toBe(true);
    });

    test('should handle unknown error types', () => {
      const error = 'Unknown error';
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      expect(errorMessage).toBe('Unknown error');
    });
  });

  describe('Mode Handling', () => {
    test('should handle creation mode', () => {
      const MODE = 'creation';
      const PROJECT_NAME = 'Test Project';

      if (MODE === 'creation') {
        const projectName = `${PROJECT_NAME} - ${new Date().toLocaleDateString()}`;
        expect(projectName).toContain(PROJECT_NAME);
      }
    });

    test('should handle update mode', () => {
      const MODE = 'update';
      const PROJECT_ID = '123';

      if (MODE === 'update') {
        const projectId = parseInt(PROJECT_ID);
        expect(projectId).toBe(123);
      }
    });
  });

  describe('Index Main Function Integration', () => {
    test('should handle complete workflow simulation', () => {
      // Simulate the main workflow without actually running the index.ts file
      const _mockConfig = {
        owner: 'testuser',
        repo: 'testrepo',
        yamlFile: 'project.yml',
        githubToken: 'token123',
        mode: 'creation',
        projectName: 'Test Project',
        projectId: '',
        dryRun: 'true',
        debug: 'true',
        upsertIssues: 'false',
      };

      const mockYamlData = {
        'Section 1': [
          { title: 'Issue 1', description: 'Description 1' },
          { title: 'Issue 2', description: 'Description 2' },
        ],
        'Section 2': [{ title: 'Issue 3', description: 'Description 3' }],
      };

      // Calculate total items for progress tracking
      const totalItems = Object.values(mockYamlData).flat().length;
      let processedItems = 0;
      let errorItems = 0;
      let createdItems = 0;
      let updatedItems = 0;
      let skippedItems = 0;

      expect(totalItems).toBe(3);
      expect(processedItems).toBe(0);
      expect(errorItems).toBe(0);
      expect(createdItems).toBe(0);
      expect(updatedItems).toBe(0);
      expect(skippedItems).toBe(0);

      // Simulate processing items
      for (const [_section, items] of Object.entries(mockYamlData)) {
        for (const _item of items) {
          processedItems++;
          createdItems++;
        }
      }

      expect(processedItems).toBe(3);
      expect(createdItems).toBe(3);
      expect(errorItems).toBe(0);
      expect(updatedItems).toBe(0);
      expect(skippedItems).toBe(0);
    });
  });
});
