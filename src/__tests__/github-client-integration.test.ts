// Integration tests for GitHub API functionality (REST + GraphQL)
import {
  describe,
  expect,
  test,
  beforeEach,
  afterEach,
  jest,
} from '@jest/globals';
import { GitHubAPIClient } from '../github-client.js';

// Mock Octokit REST API
const mockOctokit = {
  rest: {
    users: {
      getAuthenticated: jest.fn(),
    },
    issues: {
      create: jest.fn(),
      update: jest.fn(),
    },
    search: {
      issuesAndPullRequests: jest.fn(),
    },
    repos: {
      get: jest.fn(),
    },
  },
};

// Mock the GraphQL client
const mockGraphQLClient = {
  getOwnerNodeId: jest.fn(),
  createProjectV2: jest.fn(),
  getProjectV2: jest.fn(),
  getProjectV2Fields: jest.fn(),
  addProjectV2Item: jest.fn(),
  updateProjectV2ItemFieldValue: jest.fn(),
  getProjectV2Items: jest.fn(),
  findProjectV2FieldByName: jest.fn(),
  findFieldOptionByName: jest.fn(),
};

jest.mock('../graphql-client.js', () => ({
  GitHubProjectsV2Client: jest.fn().mockImplementation(() => mockGraphQLClient),
}));

// Mock the Octokit constructor
jest.mock('@octokit/rest', () => ({
  Octokit: jest.fn().mockImplementation(() => mockOctokit),
}));

// Mock the exec function
const mockExec = jest.fn();
jest.mock('child_process', () => ({
  exec: mockExec,
}));

// Mock the util module
jest.mock('util', () => ({
  promisify: jest.fn(_fn => {
    return jest.fn(command => {
      return new Promise((resolve, reject) => {
        mockExec(command, (error, stdout, stderr) => {
          if (error) {
            reject(error);
          } else {
            resolve({ stdout, stderr });
          }
        });
      });
    });
  }),
}));

describe('GitHubAPIClient Integration Tests (REST + GraphQL)', () => {
  let client: GitHubAPIClient;
  const mockOwner = 'test-owner';
  const mockRepo = 'test-repo';
  const mockToken = 'ghp_test123';

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    client = new GitHubAPIClient(mockOwner, mockRepo, mockToken);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Constructor', () => {
    test('should initialize with correct properties', () => {
      expect(client.owner).toBe(mockOwner);
      expect(client.repo).toBe(mockRepo);
      expect(client.octokit).toBeDefined();
    });

    test('should log debug information', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      new GitHubAPIClient(mockOwner, mockRepo, mockToken);
      expect(consoleSpy).toHaveBeenCalledWith(
        `🔍 [DEBUG] Token type: ${typeof mockToken}, value: ${mockToken}`
      );
      consoleSpy.mockRestore();
    });
  });

  describe('checkAuth', () => {
    test('should return true for successful authentication', async () => {
      const mockUser = { login: 'test-user' };
      mockOctokit.rest.users.getAuthenticated.mockResolvedValue({
        data: mockUser,
      });

      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const result = await client.checkAuth();

      expect(result).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith('✅ Authenticated as: test-user');
      consoleSpy.mockRestore();
    });

    test('should return false for authentication failure', async () => {
      const mockError = new Error('Authentication failed');
      mockOctokit.rest.users.getAuthenticated.mockRejectedValue(mockError);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = await client.checkAuth();

      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith(
        '❌ GitHub authentication failed:',
        'Authentication failed'
      );
      consoleSpy.mockRestore();
    });
  });

  describe('createProject', () => {
    test('should create mock project', async () => {
      // Mock the exec function for GitHub CLI commands
      mockExec.mockImplementation((command, callback) => {
        if (command.includes('gh --version')) {
          callback(null, 'gh version 2.0.0', '');
        } else if (command.includes('gh project create')) {
          callback(
            null,
            JSON.stringify({
              number: 1,
              title: 'Test Project',
              description: 'Test description',
              url: 'https://github.com/testuser/testrepo/projects/1',
              closed: false,
              createdAt: '2024-01-01T00:00:00Z',
              updatedAt: '2024-01-01T00:00:00Z',
              owner: {
                id: 'U_1234567890',
                login: 'testuser',
              },
            }),
            ''
          );
        } else if (command.includes('gh project link')) {
          callback(null, '', '');
        }
        return {} as any;
      });

      const result = await client.createProject(
        'Test Project',
        'Test description'
      );

      expect(result.name).toBe('Test Project');
      expect(result.body).toBe('Test description');
      expect(result.state).toBe('open');
      expect(typeof result.id).toBe('number');
      expect(typeof result.number).toBe('number');
      expect(result.html_url).toContain(
        'https://github.com/test-owner/test-repo/projects/'
      );
    });

    test('should handle project creation error', async () => {
      // Mock the exec function to throw an error
      mockExec.mockImplementation((command, callback) => {
        if (command.includes('gh --version')) {
          callback(null, 'gh version 2.0.0', '');
        } else if (command.includes('gh project create')) {
          callback(new Error('Project creation failed'), '', '');
        }
        return {} as any;
      });

      await expect(client.createProject('Test Project')).rejects.toThrow(
        'Failed to create project "Test Project": Failed to create repository project: Project creation failed'
      );
    });
  });

  describe('getProject', () => {
    test('should get mock project', async () => {
      // Mock the GraphQL client response
      mockGraphQLClient.getProjectV2.mockResolvedValueOnce({
        id: 'PVT_kwDO123',
        title: 'Test Project',
        description: 'Test project description',
        url: 'https://github.com/testuser/testrepo/projects/1',
        number: 1,
        closed: false,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        owner: {
          id: 'U_1234567890',
          login: 'testuser',
        },
      });

      const result = await client.getProject(123);

      expect(result.id).toBe(123);
      expect(result.name).toBe('Test Project');
      expect(result.state).toBe('open');
    });

    test('should handle project retrieval error', async () => {
      // Mock the GraphQL client to throw an error
      mockGraphQLClient.getProjectV2.mockRejectedValueOnce(
        new Error('Project retrieval failed')
      );

      await expect(client.getProject(123)).rejects.toThrow(
        'Failed to get project 123: Project retrieval failed'
      );
    });
  });

  describe('addIssueToProject', () => {
    test('should log project addition', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      // Mock the GraphQL client response
      mockGraphQLClient.addProjectV2Item.mockResolvedValueOnce({
        id: 'PVTI_kwDO345678',
        content: {
          id: 'I_kwDO456',
          title: 'Test Issue',
          number: 456,
          url: 'https://github.com/testuser/testrepo/issues/456',
          type: 'ISSUE',
        },
        fieldValues: {
          nodes: [],
        },
      });

      await client.addIssueToProject(123, 456);

      expect(consoleSpy).toHaveBeenCalledWith(
        '  ✅ Added issue 456 to project 123'
      );

      consoleSpy.mockRestore();
    });

    test('should handle project addition error', async () => {
      // Mock the GraphQL client to throw an error
      mockGraphQLClient.addProjectV2Item.mockRejectedValueOnce(
        new Error('Project addition failed')
      );

      await expect(client.addIssueToProject(123, 456)).rejects.toThrow(
        'Failed to add issue 456 to project 123: Project addition failed'
      );
    });
  });

  describe('getProjectIssues', () => {
    test('should return empty map', async () => {
      // Mock the GraphQL client to return empty items
      mockGraphQLClient.getProjectV2Items.mockResolvedValueOnce([]);

      const result = await client.getProjectIssues(123);

      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBe(0);
    });

    test('should handle project issues error', async () => {
      // Mock the GraphQL client to throw an error
      mockGraphQLClient.getProjectV2Items.mockRejectedValueOnce(
        new Error('Project issues failed')
      );

      const result = await client.getProjectIssues(123);

      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBe(0);
    });
  });

  describe('setProjectFieldValue', () => {
    test('should set field value successfully', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      // Mock the GraphQL client responses
      mockGraphQLClient.findProjectV2FieldByName.mockResolvedValueOnce({
        id: 'PVTFF_kwDO123456',
        name: 'Priority',
        dataType: 'TEXT',
      });
      mockGraphQLClient.getProjectV2Items.mockResolvedValueOnce([
        {
          id: 'PVTI_kwDO345678',
          content: {
            id: 'I_kwDO456',
            title: 'Test Issue',
            number: 456,
            url: 'https://github.com/testuser/testrepo/issues/456',
            type: 'ISSUE',
          },
          fieldValues: {
            nodes: [],
          },
        },
      ]);
      mockGraphQLClient.updateProjectV2ItemFieldValue.mockResolvedValueOnce({
        id: 'PVTI_kwDO345678',
        content: {
          id: 'I_kwDO456',
          title: 'Test Issue',
          number: 456,
          url: 'https://github.com/testuser/testrepo/issues/456',
          type: 'ISSUE',
        },
        fieldValues: {
          nodes: [],
        },
      });

      await client.setProjectFieldValue(123, 'I_kwDO456', 'Priority', 'High');

      expect(consoleSpy).toHaveBeenCalledWith(
        "  ✅ Set Priority to 'High' for issue I_kwDO456"
      );

      consoleSpy.mockRestore();
    });

    test('should handle field not found', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Mock the GraphQL client to return null for field
      mockGraphQLClient.findProjectV2FieldByName.mockResolvedValueOnce(null);

      await client.setProjectFieldValue(123, 456, 'Priority', 'High');

      expect(consoleSpy).toHaveBeenCalledWith(
        "Field 'Priority' not found in project 123"
      );

      consoleSpy.mockRestore();
    });
  });

  describe('REST API Methods', () => {
    test('createIssue should create issue successfully', async () => {
      const mockIssue = {
        number: 1,
        id: 123456,
        node_id: 'I_kwDO123456',
        title: 'Test Issue',
        body: 'Test description',
        state: 'open' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        html_url: 'https://github.com/testuser/testrepo/issues/1',
        labels: [
          {
            id: 1,
            name: 'bug',
            color: 'd73a4a',
          },
        ],
      };

      mockOctokit.rest.issues.create.mockResolvedValue({ data: mockIssue });

      const result = await client.createIssue(
        'Test Issue',
        'Test description',
        ['bug']
      );

      expect(result.number).toBe(1);
      expect(result.title).toBe('Test Issue');
      expect(result.state).toBe('open');
    });

    test('updateIssue should update issue successfully', async () => {
      const mockIssue = {
        number: 1,
        id: 123456,
        node_id: 'I_kwDO123456',
        title: 'Updated Issue',
        body: 'Updated description',
        state: 'open' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        html_url: 'https://github.com/testuser/testrepo/issues/1',
        labels: [
          {
            id: 1,
            name: 'bug',
            color: 'd73a4a',
          },
        ],
      };

      mockOctokit.rest.issues.update.mockResolvedValue({ data: mockIssue });

      const result = await client.updateIssue(
        1,
        'Updated Issue',
        'Updated description',
        ['bug']
      );

      expect(result.number).toBe(1);
      expect(result.title).toBe('Updated Issue');
    });

    test('searchIssuesByTitle should search issues successfully', async () => {
      const mockSearchResult = {
        data: {
          items: [
            {
              number: 1,
              id: 123456,
              node_id: 'I_kwDO123456',
              title: 'Test Issue',
              body: 'Test description',
              state: 'open' as const,
              created_at: '2024-01-01T00:00:00Z',
              updated_at: '2024-01-01T00:00:00Z',
              html_url: 'https://github.com/testuser/testrepo/issues/1',
              labels: [
                {
                  id: 1,
                  name: 'bug',
                  color: 'd73a4a',
                },
              ],
            },
          ],
        },
      };

      mockOctokit.rest.search.issuesAndPullRequests.mockResolvedValue(
        mockSearchResult
      );

      const result = await client.searchIssuesByTitle('Test Issue');

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Test Issue');
    });

    test('getRepository should get repository successfully', async () => {
      const mockRepo = {
        data: {
          id: 123456,
          name: 'test-repo',
          full_name: 'testuser/test-repo',
        },
      };

      mockOctokit.rest.repos.get.mockResolvedValue(mockRepo);

      const result = await client.getRepository();

      expect(result.id).toBe(123456);
      expect(result.name).toBe('test-repo');
      expect(result.full_name).toBe('testuser/test-repo');
    });
  });
});
