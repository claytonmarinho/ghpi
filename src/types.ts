// Type definitions for the GitHub Project Import Script
import type { Octokit } from '@octokit/rest';

// Node.js types
type BufferEncoding =
  | 'ascii'
  | 'utf8'
  | 'utf-8'
  | 'utf16le'
  | 'ucs2'
  | 'ucs-2'
  | 'base64'
  | 'latin1'
  | 'binary'
  | 'hex';

// Note: CliArgs, IssueItem, and ProjectSection are now defined in schemas.ts using Zod
// These are kept for backward compatibility but should be imported from schemas.ts
export interface CliArgs {
  owner?: string;
  repo?: string;
  yaml?: string;
  mode?: 'creation' | 'update';
  projectName?: string;
  projectId?: string;
  token?: string;
  dryRun?: string;
  debug?: string;
  upsertIssues?: string;
  help?: boolean;
}

export interface IssueItem {
  title: string;
  description?: string;
  labels?: string[];
  priority?: 'critical' | 'high' | 'medium' | 'low';
  tags?: string[];
  dependencies?: string[];
  blocks?: string[];
}

export interface ProjectSection {
  [sectionName: string]: IssueItem[];
}

export interface GitHubIssue {
  number: number;
  id: number;
  node_id: string;
  title: string;
  body: string;
  state: 'open' | 'closed';
  created_at: string;
  updated_at: string;
  html_url: string;
  labels: Array<{
    id: number;
    name: string;
    color: string;
  }>;
}

export interface GitHubProject {
  id: number;
  number: number;
  name: string;
  body: string;
  state: 'open' | 'closed';
  created_at: string;
  updated_at: string;
  html_url: string;
  owner_url: string;
  url: string;
  graphql_id?: string; // Store the original GraphQL ID for project operations
}

// Projects v2 GraphQL Types
export interface ProjectV2 {
  id: string;
  title: string;
  description?: string;
  shortDescription?: string;
  url: string;
  number: number;
  closed: boolean;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
  };
}

export interface ProjectV2Field {
  id: string;
  name: string;
  dataType: 'TEXT' | 'SINGLE_SELECT' | 'NUMBER' | 'DATE' | 'ITERATION';
  options?: ProjectV2FieldOption[];
}

export interface ProjectV2FieldOption {
  id: string;
  name: string;
  nameHTML: string;
}

export interface ProjectV2Item {
  id: string;
  content: {
    id: string;
    title: string;
    number: number;
    url: string;
    type: 'ISSUE' | 'PULL_REQUEST' | 'DRAFT_ISSUE';
  };
  fieldValues: {
    nodes: ProjectV2ItemFieldValue[];
  };
}

export interface ProjectV2ItemFieldValue {
  id: string;
  field: ProjectV2Field;
  value?: string | number | ProjectV2FieldOption;
}

export interface CreateProjectV2Input {
  ownerId: string;
  title: string;
  body?: string;
}

export interface AddProjectV2ItemByIdInput {
  projectId: string;
  contentId: string;
}

export interface UpdateProjectV2ItemFieldValueInput {
  projectId: string;
  itemId: string;
  fieldId: string;
  value: {
    text?: string;
    number?: number;
    date?: string;
    singleSelectOptionId?: string;
  };
}

export interface ProjectV2Response {
  createProjectV2?: {
    projectV2: ProjectV2;
  };
  addProjectV2Item?: {
    item: ProjectV2Item;
  };
  updateProjectV2ItemFieldValue?: {
    projectV2Item: ProjectV2Item;
  };
}

export interface GitHubProjectItem {
  id: number;
  content_id: number;
  content_node_id: string;
  content_type: 'Issue' | 'PullRequest' | 'DraftIssue';
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface GitHubClient {
  octokit: Octokit;
  owner: string;
  repo: string | undefined;
}

export interface CommandResult {
  stdout: string;
  stderr: string;
}

export interface ImportStats {
  processedItems: number;
  errorItems: number;
  createdItems: number;
  updatedItems: number;
  totalItems: number;
}

export interface EnvironmentConfig {
  GITHUB_OWNER?: string;
  GITHUB_REPO?: string;
  GITHUB_YAML_FILE?: string;
  GITHUB_PROJECT_NAME?: string;
  GITHUB_PROJECT_ID?: string;
  MODE?: 'creation' | 'update';
  DRY_RUN?: string;
  DEBUG?: string;
  UPSERT_ISSUES?: string;
}

export interface ExistingIssue {
  id: string;
  number: string;
  url: string;
}

export type ExistingIssuesMap = Map<string, ExistingIssue>;

// Utility types
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug: (message: string, data?: unknown) => void;
  info: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string) => void;
}

// GitHub CLI command types
export interface GhCommandOptions {
  encoding: BufferEncoding;
  stdio: ('pipe' | 'inherit' | 'ignore')[];
}

export interface GhAuthStatus {
  authenticated: boolean;
  user?: string;
  token?: string;
}

export interface GhProjectItem {
  content: {
    id: string;
    title: string;
    number: string;
    url: string;
  };
}

export interface GhProjectData {
  items: GhProjectItem[];
}

export interface GhIssueData {
  id: string;
  number: string;
  title: string;
  body: string;
  labels: Array<{ name: string }>;
}

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface IssueValidationResult extends ValidationResult {
  issue: IssueItem;
}

// Progress tracking
export interface ProgressInfo {
  current: number;
  total: number;
  percentage: number;
  section: string;
}
