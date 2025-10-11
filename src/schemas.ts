import { z } from 'zod';

// CLI Arguments Schema
export const CliArgsSchema = z
  .object({
    owner: z.string().optional(),
    repo: z.string().optional(),
    yaml: z.string().optional(),
    projectName: z.string().optional(),
    projectId: z.string().optional(),
    token: z.string().optional(),
    dryRun: z.string().optional(),
    debug: z.string().optional(),
    upsertIssues: z.string().optional(),
    help: z.boolean().optional(),
    mode: z.enum(['creation', 'update']).optional(),
  })
  .strict(); // Reject additional properties

// Environment Variables Schema
export const EnvironmentConfigSchema = z
  .object({
    GITHUB_OWNER: z.string().optional(),
    GITHUB_REPO: z.string().optional(),
    GITHUB_YAML_FILE: z.string().optional(),
    GITHUB_PROJECT_NAME: z.string().optional(),
    GITHUB_PROJECT_ID: z.string().optional(),
    GITHUB_TOKEN: z.string().optional(),
    DRY_RUN: z.string().optional(),
    DEBUG: z.string().optional(),
    UPSERT_ISSUES: z.string().optional(),
  })
  .strict(); // Reject additional properties

// Issue Item Schema
export const IssueItemSchema = z.object({
  title: z
    .string()
    .min(1, 'Issue title is required')
    .max(255, 'Issue title too long (max 255 characters)'),
  description: z
    .string()
    .max(65536, 'Issue description too long (max 65536 characters)')
    .optional(),
  labels: z.array(z.string()).optional(),
  priority: z.enum(['critical', 'high', 'medium', 'low']).optional(),
  tags: z.array(z.string()).optional(),
  dependencies: z.array(z.string()).optional(),
  blocks: z.array(z.string()).optional(),
});

// Project Section Schema (YAML structure)
export const ProjectSectionSchema = z.record(
  z.string(),
  z.array(IssueItemSchema)
);

// Validated Configuration Schema
export const ValidatedConfigSchema = z
  .object({
    owner: z.string().min(1, 'GITHUB_OWNER is required'),
    repo: z.string().min(1, 'GITHUB_REPO is required').optional(),
    yamlFile: z.string().min(1, 'GITHUB_YAML_FILE is required'),
    githubToken: z.string().min(1, 'GITHUB_TOKEN is required'),
    mode: z.enum(['creation', 'update']),
    projectName: z.string().optional(),
    projectId: z.string().optional(),
    dryRun: z.string().transform(val => val === 'true'),
    debug: z.string().transform(val => val === 'true'),
    upsertIssues: z.string().transform(val => val === 'true'),
  })
  .refine(
    data => {
      if (data.mode === 'creation') {
        return data.projectName && data.projectName.length > 0;
      }
      return true;
    },
    {
      message: 'GITHUB_PROJECT_NAME is required for creation mode',
      path: ['projectName'],
    }
  )
  .refine(
    data => {
      if (data.mode === 'update') {
        return data.projectId && data.projectId.length > 0;
      }
      return true;
    },
    {
      message: 'GITHUB_PROJECT_ID is required for update mode',
      path: ['projectId'],
    }
  );

// Type exports
export type CliArgs = z.infer<typeof CliArgsSchema>;
export type EnvironmentConfig = z.infer<typeof EnvironmentConfigSchema>;
export type IssueItem = z.infer<typeof IssueItemSchema>;
export type ProjectSection = z.infer<typeof ProjectSectionSchema>;
export type ValidatedConfig = z.infer<typeof ValidatedConfigSchema>;

// Validation result type
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// Helper function to validate issue items
export function validateIssue(item: unknown): ValidationResult {
  try {
    IssueItemSchema.parse(item);
    return { isValid: true, errors: [] };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        isValid: false,
        errors: error.errors.map(
          err => `${err.path.join('.')}: ${err.message}`
        ),
      };
    }
    return {
      isValid: false,
      errors: ['Unknown validation error'],
    };
  }
}

// Helper function to validate configuration
export function validateConfig(
  cliArgs: Record<string, unknown>,
  envConfig: EnvironmentConfig
): ValidationResult {
  try {
    // Merge CLI args and environment variables with CLI taking precedence
    const mergedConfig = {
      owner: cliArgs['owner'] || envConfig.GITHUB_OWNER || '',
      repo: cliArgs['repo'] || envConfig.GITHUB_REPO || '',
      yamlFile: cliArgs['yaml'] || envConfig.GITHUB_YAML_FILE || '',
      githubToken: envConfig.GITHUB_TOKEN || '',
      mode: (cliArgs['mode'] || 'creation') as 'creation' | 'update',
      projectName:
        cliArgs['projectName'] || envConfig.GITHUB_PROJECT_NAME || '',
      projectId: cliArgs['projectId'] || envConfig.GITHUB_PROJECT_ID || '',
      dryRun: cliArgs['dryRun'] === 'true' || envConfig.DRY_RUN === 'true',
      debug: cliArgs['debug'] === 'true' || envConfig.DEBUG === 'true',
      upsertIssues:
        cliArgs['upsertIssues'] === 'true' ||
        envConfig.UPSERT_ISSUES === 'true',
    };

    ValidatedConfigSchema.parse(mergedConfig);
    return { isValid: true, errors: [] };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        isValid: false,
        errors: error.errors.map(
          err => `${err.path.join('.')}: ${err.message}`
        ),
      };
    }
    return {
      isValid: false,
      errors: ['Unknown validation error'],
    };
  }
}
