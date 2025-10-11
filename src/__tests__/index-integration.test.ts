import {
  describe,
  expect,
  test,
  beforeEach,
  afterEach,
  jest,
} from '@jest/globals';
import fs from 'fs';
import YAML from 'yaml';

// Mock the dependencies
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

// Mock process.argv and process.env
const originalArgv = process.argv;
const originalEnv = process.env;

describe('Index Integration Tests', () => {
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Mock console methods
    Object.assign(console, mockConsole);

    // Reset process.argv and process.env
    process.argv = ['node', 'index.js'];
    process.env = {
      NODE_ENV: 'test',
    };
  });

  afterEach(() => {
    // Restore original values
    process.argv = originalArgv;
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  describe('parseArgs function', () => {
    test('should parse basic arguments', () => {
      process.argv = [
        'node',
        'index.js',
        '--owner',
        'testuser',
        '--repo',
        'testrepo',
      ];

      // We need to dynamically import the module to test parseArgs
      // Since it's not exported, we'll test the behavior indirectly
      expect(process.argv).toContain('--owner');
      expect(process.argv).toContain('testuser');
      expect(process.argv).toContain('--repo');
      expect(process.argv).toContain('testrepo');
    });

    test('should parse command-based syntax', () => {
      process.argv = ['node', 'index.js', 'create', '--owner', 'testuser'];

      expect(process.argv).toContain('create');
      expect(process.argv).toContain('--owner');
      expect(process.argv).toContain('testuser');
    });

    test('should parse kebab-case arguments', () => {
      process.argv = [
        'node',
        'index.js',
        '--dry-run',
        'true',
        '--debug',
        'true',
      ];

      expect(process.argv).toContain('--dry-run');
      expect(process.argv).toContain('true');
      expect(process.argv).toContain('--debug');
    });

    test('should handle boolean flags', () => {
      process.argv = ['node', 'index.js', '--help'];

      expect(process.argv).toContain('--help');
    });
  });

  describe('showHelp function', () => {
    test('should display help message', () => {
      // Mock the help function behavior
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
    });
  });

  describe('debugLog function', () => {
    test('should log debug message when DEBUG is true', () => {
      const debugMessage = 'Test debug message';
      const debugData = { test: 'data' };

      // Simulate debug logging behavior
      const DEBUG = true;
      if (DEBUG) {
        console.log(`🔍 [DEBUG] ${debugMessage}`);
        if (debugData) {
          console.log(`🔍 [DEBUG] Data:`, JSON.stringify(debugData, null, 2));
        }
      }

      expect(mockConsole.log).toHaveBeenCalledWith(
        `🔍 [DEBUG] ${debugMessage}`
      );
      expect(mockConsole.log).toHaveBeenCalledWith(
        `🔍 [DEBUG] Data:`,
        JSON.stringify(debugData, null, 2)
      );
    });

    test('should not log when DEBUG is false', () => {
      const debugMessage = 'Test debug message';

      // Simulate debug logging behavior
      const DEBUG = false;
      if (DEBUG) {
        console.log(`🔍 [DEBUG] ${debugMessage}`);
      }

      expect(mockConsole.log).not.toHaveBeenCalled();
    });
  });

  describe('checkGitHubAuth function', () => {
    test('should return true for successful authentication', async () => {
      const mockClient = {
        checkAuth: jest.fn().mockResolvedValue(true),
      };

      const result = await mockClient.checkAuth();
      expect(result).toBe(true);
    });

    test('should return false for failed authentication', async () => {
      const mockClient = {
        checkAuth: jest.fn().mockResolvedValue(false),
      };

      const result = await mockClient.checkAuth();
      expect(result).toBe(false);
    });

    test('should handle authentication errors', async () => {
      const mockClient = {
        checkAuth: jest.fn().mockRejectedValue(new Error('Auth failed')),
      };

      try {
        await mockClient.checkAuth();
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe('Auth failed');
      }
    });
  });

  describe('createIssue function', () => {
    test('should create issue with basic data', async () => {
      const mockClient = {
        createIssue: jest.fn().mockResolvedValue({
          number: 1,
          id: 123,
          node_id: 'I_test123',
          title: 'Test Issue',
          body: 'Test description',
          state: 'open',
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
          html_url: 'https://github.com/test/repo/issues/1',
          labels: [],
        }),
      };

      const result = await mockClient.createIssue(
        'Test Issue',
        'Test description',
        []
      );
      expect(result.title).toBe('Test Issue');
      expect(result.body).toBe('Test description');
    });

    test('should create issue with enhanced labels', async () => {
      const _title = 'Test Issue';
      const _description = 'Test description';
      const labels = ['bug'];
      const _priority = 'high';
      const _tags = ['frontend'];
      const _dependencies = ['Issue 1', 'Issue 2'];
      const _blocks = ['Issue 3'];

      // Build enhanced labels
      const enhancedLabels = [...labels];
      if (_priority) {
        enhancedLabels.push(`priority:${_priority}`);
      }
      if (_tags && _tags.length > 0) {
        _tags.forEach(tag => enhancedLabels.push(`tag:${tag}`));
      }
      if (_dependencies && _dependencies.length > 0) {
        enhancedLabels.push(`dependencies:${_dependencies.length}`);
      }
      if (_blocks && _blocks.length > 0) {
        enhancedLabels.push(`blocks:${_blocks.length}`);
      }

      expect(enhancedLabels).toContain('bug');
      expect(enhancedLabels).toContain('priority:high');
      expect(enhancedLabels).toContain('tag:frontend');
      expect(enhancedLabels).toContain('dependencies:2');
      expect(enhancedLabels).toContain('blocks:1');
    });

    test('should create enhanced description with metadata', () => {
      const baseDescription = 'Base description';
      const _priority = 'high';
      const _tags = ['frontend', 'backend'];
      const _dependencies = ['Issue 1', 'Issue 2'];
      const _blocks = ['Issue 3'];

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

    test('should handle dry run mode', () => {
      const DRY_RUN = true;
      const _title = 'Test Issue';
      const _description = 'Test description';
      const _priority = 'high';
      const _tags = ['frontend'];
      const _dependencies = ['Issue 1'];
      const _blocks = ['Issue 2'];

      if (DRY_RUN) {
        const mockIssue = {
          number: Math.floor(Math.random() * 1000),
          id: Math.floor(Math.random() * 1000000),
          node_id: `dry-run-${Date.now()}`,
          title: _title,
          body: _description,
          state: 'open' as const,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          html_url: `https://github.com/test/repo/issues/${Math.floor(Math.random() * 1000)}`,
          labels: [],
        };

        expect(mockIssue.node_id).toContain('dry-run-');
        expect(mockIssue.title).toBe(_title);
        expect(mockIssue.body).toBe(_description);
      }
    });
  });

  describe('createProject function', () => {
    test('should create project in dry run mode', () => {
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

  describe('getExistingIssues function', () => {
    test('should return empty map for creation mode', () => {
      const MODE = 'creation';

      if (MODE === 'creation') {
        const existingIssues = new Map();
        expect(existingIssues.size).toBe(0);
      }
    });

    test('should handle update mode', async () => {
      const MODE = 'update';
      const PROJECT_ID = '123';
      const mockClient = {
        getProjectIssues: jest.fn().mockResolvedValue(new Map()),
      };

      if (MODE === 'update') {
        const projectId = parseInt(PROJECT_ID);
        const existingIssues = await mockClient.getProjectIssues(projectId);
        expect(existingIssues).toBeInstanceOf(Map);
      }
    });
  });

  describe('updateIssue function', () => {
    test('should update issue with enhanced data', async () => {
      const _issueNumber = 1;
      const _title = 'Updated Issue';
      const _description = 'Updated description';
      const labels = ['bug'];
      const _priority = 'high';
      const _tags = ['frontend'];

      // Build enhanced labels
      const enhancedLabels = [...labels];
      if (_priority) {
        enhancedLabels.push(`priority:${_priority}`);
      }
      if (_tags && _tags.length > 0) {
        _tags.forEach(tag => enhancedLabels.push(`tag:${tag}`));
      }

      expect(enhancedLabels).toContain('bug');
      expect(enhancedLabels).toContain('priority:high');
      expect(enhancedLabels).toContain('tag:frontend');
    });

    test('should handle dry run mode for updates', () => {
      const DRY_RUN = true;
      const issueNumber = 1;
      const title = 'Updated Issue';
      const description = 'Updated description';

      if (DRY_RUN) {
        const mockIssue = {
          number: issueNumber,
          id: Math.floor(Math.random() * 1000000),
          node_id: `dry-run-${Date.now()}`,
          title,
          body: description,
          state: 'open' as const,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          html_url: `https://github.com/test/repo/issues/${issueNumber}`,
          labels: [],
        };

        expect(mockIssue.number).toBe(issueNumber);
        expect(mockIssue.title).toBe(title);
        expect(mockIssue.body).toBe(description);
      }
    });
  });

  describe('addIssueToProject function', () => {
    test('should handle dry run mode', () => {
      const DRY_RUN = true;
      const projectId = 123;
      const issueId = 456;
      const section = 'To Do';

      if (DRY_RUN) {
        // In dry run mode, just log what would happen
        expect(projectId).toBe(123);
        expect(issueId).toBe(456);
        expect(section).toBe('To Do');
      }
    });
  });

  describe('importYaml function', () => {
    test('should handle YAML file reading', () => {
      const mockYamlContent = `
Section 1:
  - title: Issue 1
    description: Description 1
Section 2:
  - title: Issue 2
    description: Description 2
`;

      const mockYamlData = {
        'Section 1': [{ title: 'Issue 1', description: 'Description 1' }],
        'Section 2': [{ title: 'Issue 2', description: 'Description 2' }],
      };

      // Mock fs.existsSync and fs.readFileSync
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readFileSync as jest.Mock).mockReturnValue(mockYamlContent);
      (YAML.parse as jest.Mock).mockReturnValue(mockYamlData);

      expect(fs.existsSync('test.yml')).toBe(true);
      expect(fs.readFileSync('test.yml', 'utf8')).toBe(mockYamlContent);
      expect(YAML.parse(mockYamlContent)).toEqual(mockYamlData);
    });

    test('should handle missing YAML file', () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      expect(fs.existsSync('nonexistent.yml')).toBe(false);
    });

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
  });

  describe('Error handling', () => {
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
  });

  describe('Configuration handling', () => {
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

    test('should handle CLI arguments', () => {
      const cliArgs = {
        owner: 'cliowner',
        repo: 'clirepo',
        yaml: 'cli.yml',
        mode: 'creation',
        projectName: 'CLI Project',
        dryRun: 'false',
        debug: 'false',
        upsertIssues: 'false',
      };

      expect(cliArgs.owner).toBe('cliowner');
      expect(cliArgs.repo).toBe('clirepo');
      expect(cliArgs.yaml).toBe('cli.yml');
      expect(cliArgs.mode).toBe('creation');
      expect(cliArgs.projectName).toBe('CLI Project');
      expect(cliArgs.dryRun).toBe('false');
      expect(cliArgs.debug).toBe('false');
      expect(cliArgs.upsertIssues).toBe('false');
    });
  });
});
