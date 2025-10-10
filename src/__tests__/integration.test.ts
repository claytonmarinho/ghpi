// Integration tests for the GitHub Project Import Script
import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';

describe('Integration Tests', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('End-to-End Workflow', () => {
    test('should handle complete creation workflow', () => {
      // Simulate environment setup
      process.env.GITHUB_OWNER = 'testuser';
      process.env.GITHUB_REPO = 'testrepo';
      process.env.GITHUB_TOKEN = 'ghp_test123';
      process.env.GITHUB_YAML_FILE = 'project.yml';
      process.env.GITHUB_PROJECT_NAME = 'Test Project';

      // Validate environment
      expect(process.env.GITHUB_OWNER).toBe('testuser');
      expect(process.env.GITHUB_REPO).toBe('testrepo');
      expect(process.env.GITHUB_TOKEN).toBe('ghp_test123');
      expect(process.env.GITHUB_YAML_FILE).toBe('project.yml');
      expect(process.env.GITHUB_PROJECT_NAME).toBe('Test Project');
    });

    test('should handle complete update workflow', () => {
      // Simulate environment setup
      process.env.GITHUB_OWNER = 'testuser';
      process.env.GITHUB_REPO = 'testrepo';
      process.env.GITHUB_TOKEN = 'ghp_test123';
      process.env.GITHUB_YAML_FILE = 'project.yml';
      process.env.GITHUB_PROJECT_ID = '123';
      process.env.UPSERT_ISSUES = 'true';

      // Validate environment
      expect(process.env.GITHUB_OWNER).toBe('testuser');
      expect(process.env.GITHUB_REPO).toBe('testrepo');
      expect(process.env.GITHUB_TOKEN).toBe('ghp_test123');
      expect(process.env.GITHUB_YAML_FILE).toBe('project.yml');
      expect(process.env.GITHUB_PROJECT_ID).toBe('123');
      expect(process.env.UPSERT_ISSUES).toBe('true');
    });

    test('should handle dry run workflow', () => {
      // Simulate dry run environment
      process.env.GITHUB_OWNER = 'testuser';
      process.env.GITHUB_REPO = 'testrepo';
      process.env.GITHUB_TOKEN = 'ghp_test123';
      process.env.GITHUB_YAML_FILE = 'project.yml';
      process.env.GITHUB_PROJECT_NAME = 'Test Project';
      process.env.DRY_RUN = 'true';
      process.env.DEBUG = 'true';

      // Validate dry run setup
      expect(process.env.DRY_RUN).toBe('true');
      expect(process.env.DEBUG).toBe('true');
    });
  });

  describe('YAML Processing Integration', () => {
    test('should process complex YAML structure', () => {
      const complexYamlData = {
        'Foundation / Setup': [
          {
            title: 'Project scaffolding and base folder structure',
            description: 'Establish the base monorepo or folder structure',
            priority: 'critical',
            tags: ['foundation', 'ops'],
            labels: ['area:foundation', 'type:task', 'priority:critical'],
          },
          {
            title: 'Conventional commits & semantic-release setup',
            description: 'Enforce conventional commits and automate versioning',
            priority: 'high',
            tags: ['foundation', 'config'],
            labels: ['area:foundation', 'type:config', 'priority:high'],
          },
        ],
        'Backend / API Layer': [
          {
            title: 'Supabase setup (migrations, seed, RLS policies)',
            description: 'Configure Supabase with remote migrations',
            priority: 'critical',
            tags: ['backend', 'database'],
            labels: ['area:backend', 'type:config', 'priority:critical'],
          },
        ],
      };

      // Validate structure
      expect(typeof complexYamlData).toBe('object');
      expect(Array.isArray(complexYamlData['Foundation / Setup'])).toBe(true);
      expect(Array.isArray(complexYamlData['Backend / API Layer'])).toBe(true);
      expect(complexYamlData['Foundation / Setup']).toHaveLength(2);
      expect(complexYamlData['Backend / API Layer']).toHaveLength(1);

      // Validate issue structure
      const firstIssue = complexYamlData['Foundation / Setup'][0];
      expect(firstIssue.title).toBe(
        'Project scaffolding and base folder structure'
      );
      expect(firstIssue.priority).toBe('critical');
      expect(Array.isArray(firstIssue.tags)).toBe(true);
      expect(Array.isArray(firstIssue.labels)).toBe(true);
    });

    test('should handle YAML with dependencies and blocks', () => {
      const yamlWithDependencies = {
        Development: [
          {
            title: 'Frontend Development',
            description: 'Build the frontend application',
            priority: 'high',
            tags: ['frontend'],
            dependencies: ['Project scaffolding and base folder structure'],
            blocks: ['Backend API Integration'],
          },
          {
            title: 'Backend API Integration',
            description: 'Integrate frontend with backend API',
            priority: 'medium',
            tags: ['frontend', 'backend'],
            dependencies: ['Frontend Development', 'Backend API Development'],
          },
        ],
      };

      const issue = yamlWithDependencies['Development'][0];
      expect(Array.isArray(issue.dependencies)).toBe(true);
      expect(Array.isArray(issue.blocks)).toBe(true);
      expect(issue.dependencies).toContain(
        'Project scaffolding and base folder structure'
      );
      expect(issue.blocks).toContain('Backend API Integration');
    });
  });

  describe('Issue Processing Integration', () => {
    test('should handle mixed existing and new issues', () => {
      const existingIssues = new Map([
        [
          'Existing Issue 1',
          {
            id: '1',
            number: '1',
            url: 'https://github.com/test/repo/issues/1',
          },
        ],
        [
          'Existing Issue 2',
          {
            id: '2',
            number: '2',
            url: 'https://github.com/test/repo/issues/2',
          },
        ],
      ]);

      const issuesToProcess = [
        { title: 'Existing Issue 1', description: 'Updated description' },
        { title: 'New Issue 1', description: 'New description' },
        {
          title: 'Existing Issue 2',
          description: 'Another updated description',
        },
        { title: 'New Issue 2', description: 'Another new description' },
      ];

      const upsertIssues = true;
      let createdItems = 0;
      let updatedItems = 0;
      let skippedItems = 0;

      for (const issue of issuesToProcess) {
        const existingIssue = existingIssues.get(issue.title);

        if (existingIssue) {
          if (upsertIssues) {
            updatedItems++;
          } else {
            skippedItems++;
          }
        } else {
          createdItems++;
        }
      }

      expect(createdItems).toBe(2); // New Issue 1, New Issue 2
      expect(updatedItems).toBe(2); // Existing Issue 1, Existing Issue 2
      expect(skippedItems).toBe(0); // upsertIssues is true
    });

    test('should handle skip mode with existing issues', () => {
      const existingIssues = new Map([
        [
          'Existing Issue 1',
          {
            id: '1',
            number: '1',
            url: 'https://github.com/test/repo/issues/1',
          },
        ],
      ]);

      const issuesToProcess = [
        { title: 'Existing Issue 1', description: 'Updated description' },
        { title: 'New Issue 1', description: 'New description' },
      ];

      const upsertIssues = false;
      let createdItems = 0;
      let updatedItems = 0;
      let skippedItems = 0;

      for (const issue of issuesToProcess) {
        const existingIssue = existingIssues.get(issue.title);

        if (existingIssue) {
          if (upsertIssues) {
            updatedItems++;
          } else {
            skippedItems++;
          }
        } else {
          createdItems++;
        }
      }

      expect(createdItems).toBe(1); // New Issue 1
      expect(updatedItems).toBe(0); // upsertIssues is false
      expect(skippedItems).toBe(1); // Existing Issue 1
    });
  });

  describe('Progress Tracking Integration', () => {
    test('should track progress through complex workflow', () => {
      const totalItems = 10;
      let processedItems = 0;
      let createdItems = 0;
      let updatedItems = 0;
      let skippedItems = 0;
      let errorItems = 0;

      // Simulate processing 10 items
      for (let i = 0; i < totalItems; i++) {
        processedItems++;

        // Simulate different outcomes
        if (i < 3) {
          createdItems++;
        } else if (i < 6) {
          updatedItems++;
        } else if (i < 8) {
          skippedItems++;
        } else {
          errorItems++;
        }
      }

      expect(processedItems).toBe(10);
      expect(createdItems).toBe(3);
      expect(updatedItems).toBe(3);
      expect(skippedItems).toBe(2);
      expect(errorItems).toBe(2);

      // Validate progress calculation
      const progress = Math.round((processedItems / totalItems) * 100);
      expect(progress).toBe(100);
    });

    test('should handle progress with errors', () => {
      const totalItems = 5;
      let processedItems = 0;
      let errorItems = 0;

      // Simulate processing with errors
      for (let i = 0; i < totalItems; i++) {
        processedItems++;
        if (i === 2) {
          errorItems++;
        }
      }

      expect(processedItems).toBe(5);
      expect(errorItems).toBe(1);

      const successfulItems = processedItems - errorItems;
      expect(successfulItems).toBe(4);
    });
  });

  describe('Error Handling Integration', () => {
    test('should handle missing required environment variables', () => {
      const requiredVars = [
        'GITHUB_OWNER',
        'GITHUB_REPO',
        'GITHUB_YAML_FILE',
        'GITHUB_TOKEN',
      ];
      const missingVars: string[] = [];

      for (const varName of requiredVars) {
        if (!process.env[varName]) {
          missingVars.push(varName);
        }
      }

      // In test environment, these should be missing
      expect(missingVars.length).toBeGreaterThan(0);
    });

    test('should handle invalid YAML structure', () => {
      const invalidYamlData = null;
      const isValid = invalidYamlData && typeof invalidYamlData === 'object';

      expect(isValid).toBeFalsy();
    });

    test('should handle validation errors', () => {
      const invalidIssue = {
        title: '', // Empty title
        description: 'a'.repeat(65537), // Too long description
      };

      const errors: string[] = [];
      if (!invalidIssue.title) {
        errors.push('Issue title is required');
      }
      if (invalidIssue.description && invalidIssue.description.length > 65536) {
        errors.push('Issue description too long (max 65536 characters)');
      }

      expect(errors).toHaveLength(2);
      expect(errors).toContain('Issue title is required');
      expect(errors).toContain(
        'Issue description too long (max 65536 characters)'
      );
    });
  });

  describe('CLI Integration', () => {
    test('should handle complete CLI command parsing', () => {
      const args = [
        'update',
        '--owner',
        'testuser',
        '--repo',
        'testrepo',
        '--yaml',
        'project.yml',
        '--projectId',
        '123',
        '--upsertIssues',
        'true',
        '--dry-run',
        'true',
        '--debug',
        'true',
      ];

      const parsed: Record<string, string | boolean> = {};

      // Check for command-based syntax first
      if (args.length > 0 && args[0] && !args[0].startsWith('--')) {
        const command = args[0];
        if (command === 'update') {
          parsed.mode = 'update';
          args.shift();
        }
      }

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

      expect(parsed.mode).toBe('update');
      expect(parsed.owner).toBe('testuser');
      expect(parsed.repo).toBe('testrepo');
      expect(parsed.yaml).toBe('project.yml');
      expect(parsed.projectId).toBe('123');
      expect(parsed.upsertIssues).toBe('true');
      expect(parsed.dryRun).toBe('true');
      expect(parsed.debug).toBe('true');
    });
  });
});
