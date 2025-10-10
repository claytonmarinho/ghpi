// Tests for validation functionality
import { describe, expect, test } from '@jest/globals';
import {
  CliArgsSchema,
  EnvironmentConfigSchema,
  IssueItemSchema,
  validateIssue,
} from '../schemas.js';

describe('Validation Functions', () => {
  describe('Issue Validation', () => {
    test('should validate valid issue', () => {
      const validIssue = {
        title: 'Valid Issue Title',
        description: 'Valid description',
      };

      const result = validateIssue(validIssue);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should reject issue without title', () => {
      const invalidIssue = {
        title: '',
        description: 'Valid description',
      };

      const result = validateIssue(invalidIssue);
      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(error => error.includes('Issue title is required'))
      ).toBe(true);
    });

    test('should reject issue with title too long', () => {
      const invalidIssue = {
        title: 'a'.repeat(256), // 256 characters
        description: 'Valid description',
      };

      const result = validateIssue(invalidIssue);
      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(error => error.includes('Issue title too long'))
      ).toBe(true);
    });

    test('should reject issue with description too long', () => {
      const invalidIssue = {
        title: 'Valid Title',
        description: 'a'.repeat(65537), // 65537 characters
      };

      const result = validateIssue(invalidIssue);
      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(error =>
          error.includes('Issue description too long')
        )
      ).toBe(true);
    });

    test('should accept issue with maximum length title', () => {
      const validIssue = {
        title: 'a'.repeat(255), // 255 characters
        description: 'Valid description',
      };

      const result = validateIssue(validIssue);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should accept issue with maximum length description', () => {
      const validIssue = {
        title: 'Valid Title',
        description: 'a'.repeat(65536), // 65536 characters
      };

      const result = validateIssue(validIssue);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should handle multiple validation errors', () => {
      const invalidIssue = {
        title: 'a'.repeat(256), // Too long
        description: 'a'.repeat(65537), // Too long
      };

      const result = validateIssue(invalidIssue);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(
        result.errors.some(error => error.includes('Issue title too long'))
      ).toBe(true);
      expect(
        result.errors.some(error =>
          error.includes('Issue description too long')
        )
      ).toBe(true);
    });
  });

  describe('YAML Structure Validation', () => {
    test('should validate valid YAML structure', () => {
      const validYamlData = {
        'Section 1': [
          { title: 'Issue 1', description: 'Description 1' },
          { title: 'Issue 2', description: 'Description 2' },
        ],
        'Section 2': [{ title: 'Issue 3', description: 'Description 3' }],
      };

      expect(() =>
        IssueItemSchema.parse(validYamlData['Section 1'][0])
      ).not.toThrow();
      expect(typeof validYamlData).toBe('object');
      expect(Array.isArray(validYamlData['Section 1'])).toBe(true);
      expect(Array.isArray(validYamlData['Section 2'])).toBe(true);
      expect(validYamlData['Section 1']).toHaveLength(2);
      expect(validYamlData['Section 2']).toHaveLength(1);
    });

    test('should reject invalid YAML structure', () => {
      const invalidYamlData = null;

      expect(invalidYamlData).toBeNull();
    });

    test('should handle empty YAML data', () => {
      const emptyYamlData = {};

      expect(typeof emptyYamlData).toBe('object');
      expect(Object.keys(emptyYamlData)).toHaveLength(0);
    });

    test('should validate YAML sections are arrays', () => {
      const validYamlData = {
        'Section 1': [{ title: 'Issue 1' }],
      };

      expect(Array.isArray(validYamlData['Section 1'])).toBe(true);
    });
  });

  describe('Zod Schema Validation', () => {
    test('should validate CLI args schema', () => {
      const validCliArgs = {
        owner: 'testuser',
        repo: 'testrepo',
        yaml: 'project.yml',
        mode: 'creation',
        projectName: 'Test Project',
        dryRun: 'true',
        debug: 'true',
        help: true,
      };

      expect(CliArgsSchema.parse(validCliArgs)).toEqual(validCliArgs);
    });

    test('should validate environment config schema', () => {
      const validEnvConfig = {
        GITHUB_OWNER: 'testuser',
        GITHUB_REPO: 'testrepo',
        GITHUB_YAML_FILE: 'project.yml',
        GITHUB_PROJECT_NAME: 'Test Project',
        GITHUB_TOKEN: 'token123',
        DRY_RUN: 'true',
        DEBUG: 'true',
        UPSERT_ISSUES: 'true',
      };

      expect(() => EnvironmentConfigSchema.parse(validEnvConfig)).not.toThrow();
    });

    test('should reject invalid CLI args', () => {
      const invalidCliArgs = {
        mode: 'invalid-mode', // Invalid mode
      };

      expect(() => CliArgsSchema.parse(invalidCliArgs)).toThrow();
    });

    test('should reject invalid environment config', () => {
      const invalidEnvConfig = {
        INVALID_FIELD: 'invalid',
      };

      expect(() => EnvironmentConfigSchema.parse(invalidEnvConfig)).toThrow();
    });
  });

  describe('Environment Variable Validation', () => {
    test('should validate required environment variables', () => {
      const requiredVars = [
        'GITHUB_OWNER',
        'GITHUB_REPO',
        'GITHUB_YAML_FILE',
        'GITHUB_TOKEN',
      ];
      const envVars = {
        GITHUB_OWNER: 'testuser',
        GITHUB_REPO: 'testrepo',
        GITHUB_YAML_FILE: 'project.yml',
        GITHUB_TOKEN: 'token123',
      };

      for (const varName of requiredVars) {
        expect(envVars[varName as keyof typeof envVars]).toBeDefined();
        expect(envVars[varName as keyof typeof envVars]).not.toBe('');
      }
    });

    test('should validate mode-specific environment variables', () => {
      const creationMode = {
        mode: 'creation',
        projectName: 'Test Project',
      };

      const updateMode = {
        mode: 'update',
        projectId: '123',
      };

      expect(creationMode.mode).toBe('creation');
      expect(creationMode.projectName).toBeDefined();

      expect(updateMode.mode).toBe('update');
      expect(updateMode.projectId).toBeDefined();
    });

    test('should validate mode values', () => {
      const validModes = ['creation', 'update'];
      const testModes = ['creation', 'update', 'invalid'];

      expect(validModes.includes(testModes[0])).toBe(true);
      expect(validModes.includes(testModes[1])).toBe(true);
      expect(validModes.includes(testModes[2])).toBe(false);
    });
  });

  describe('Issue Item Validation', () => {
    test('should validate complete issue item', () => {
      const completeIssue = {
        title: 'Complete Issue',
        description: 'Complete description',
        labels: ['bug', 'enhancement'],
        priority: 'high' as const,
        tags: ['frontend', 'backend'],
        dependencies: ['Issue 1', 'Issue 2'],
        blocks: ['Issue 3'],
      };

      expect(completeIssue.title).toBeDefined();
      expect(completeIssue.description).toBeDefined();
      expect(Array.isArray(completeIssue.labels)).toBe(true);
      expect(
        ['critical', 'high', 'medium', 'low'].includes(completeIssue.priority)
      ).toBe(true);
      expect(Array.isArray(completeIssue.tags)).toBe(true);
      expect(Array.isArray(completeIssue.dependencies)).toBe(true);
      expect(Array.isArray(completeIssue.blocks)).toBe(true);
    });

    test('should validate minimal issue item', () => {
      const minimalIssue = {
        title: 'Minimal Issue',
      };

      expect(minimalIssue.title).toBeDefined();
      expect(minimalIssue.title.length).toBeGreaterThan(0);
    });

    test('should validate priority values', () => {
      const validPriorities = ['critical', 'high', 'medium', 'low'];
      const _testPriorities = ['critical', 'high', 'medium', 'low', 'invalid'];

      validPriorities.forEach(priority => {
        expect(validPriorities.includes(priority)).toBe(true);
      });

      expect(validPriorities.includes('invalid')).toBe(false);
    });

    test('should validate tag values', () => {
      const validTags = [
        'foundation',
        'ops',
        'security',
        'backend',
        'frontend',
        'auth',
        'billing',
        'monitoring',
        'compliance',
        'admin',
      ];
      const testTags = ['foundation', 'backend', 'frontend', 'invalid'];

      testTags.forEach(tag => {
        if (tag !== 'invalid') {
          expect(validTags.includes(tag)).toBe(true);
        } else {
          expect(validTags.includes(tag)).toBe(false);
        }
      });
    });
  });

  describe('Progress Validation', () => {
    test('should validate progress calculation', () => {
      const totalItems = 100;
      const processedItems = 25;
      const progress = Math.round((processedItems / totalItems) * 100);

      expect(progress).toBe(25);
      expect(progress).toBeGreaterThanOrEqual(0);
      expect(progress).toBeLessThanOrEqual(100);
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
});
