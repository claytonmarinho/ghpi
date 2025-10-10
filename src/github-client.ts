import { Octokit } from '@octokit/rest';
import type {
  ExistingIssuesMap,
  GitHubClient,
  GitHubIssue,
  GitHubProject,
} from './types.js';

export class GitHubAPIClient implements GitHubClient {
  public octokit: Octokit;
  public owner: string;
  public repo: string;

  constructor(owner: string, repo: string, token: string) {
    this.owner = owner;
    this.repo = repo;

    console.log(`🔍 [DEBUG] Token type: ${typeof token}, value: ${token}`);

    // Create authenticated Octokit instance
    this.octokit = new Octokit({
      auth: token,
    });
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
   * Create a new issue
   */
  async createIssue(
    title: string,
    body: string,
    labels: string[] = []
  ): Promise<GitHubIssue> {
    try {
      const { data } = await this.octokit.rest.issues.create({
        owner: this.owner,
        repo: this.repo,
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
   * Update an existing issue
   */
  async updateIssue(
    issueNumber: number,
    title: string,
    body: string,
    labels: string[] = []
  ): Promise<GitHubIssue> {
    try {
      const { data } = await this.octokit.rest.issues.update({
        owner: this.owner,
        repo: this.repo,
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
   * Create a new GitHub project (v2)
   */
  async createProject(name: string, body?: string): Promise<GitHubProject> {
    try {
      // Note: GitHub Projects v2 API requires GraphQL
      // For now, we'll simulate project creation
      const mockProject: GitHubProject = {
        id: Math.floor(Math.random() * 1000000),
        number: Math.floor(Math.random() * 100),
        name,
        body: body || '',
        state: 'open',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        html_url: `https://github.com/${this.owner}/${this.repo}/projects/${Math.floor(Math.random() * 100)}`,
        owner_url: `https://github.com/${this.owner}`,
        url: `https://api.github.com/projects/${Math.floor(Math.random() * 1000000)}`,
      };

      console.log(
        `⚠️  Note: GitHub Projects v2 API requires GraphQL. Using mock project for now.`
      );
      return mockProject;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create project "${name}": ${errorMessage}`);
    }
  }

  /**
   * Get project by ID
   */
  async getProject(projectId: number): Promise<GitHubProject> {
    try {
      // Note: GitHub Projects v2 API requires GraphQL
      // For now, we'll simulate project retrieval
      const mockProject: GitHubProject = {
        id: projectId,
        number: Math.floor(Math.random() * 100),
        name: `Project ${projectId}`,
        body: '',
        state: 'open',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        html_url: `https://github.com/${this.owner}/${this.repo}/projects/${Math.floor(Math.random() * 100)}`,
        owner_url: `https://github.com/${this.owner}`,
        url: `https://api.github.com/projects/${projectId}`,
      };

      console.log(
        `⚠️  Note: GitHub Projects v2 API requires GraphQL. Using mock project for now.`
      );
      return mockProject;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get project ${projectId}: ${errorMessage}`);
    }
  }

  /**
   * Add an issue to a project
   */
  async addIssueToProject(projectId: number, issueId: number): Promise<void> {
    try {
      // Note: GitHub Projects v2 API requires GraphQL
      console.log(
        `⚠️  Note: GitHub Projects v2 API requires GraphQL. Skipping project item addition for now.`
      );
      console.log(`  Would add issue ${issueId} to project ${projectId}`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to add issue to project: ${errorMessage}`);
    }
  }

  /**
   * Get existing issues from a project
   */
  async getProjectIssues(projectId: number): Promise<ExistingIssuesMap> {
    try {
      // Note: GitHub Projects v2 API requires GraphQL
      console.log(
        `⚠️  Note: GitHub Projects v2 API requires GraphQL. Returning empty project issues for now.`
      );
      return new Map();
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
        repo: this.repo,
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
}
