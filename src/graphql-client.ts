import { graphql } from '@octokit/graphql';
import type {
  AddProjectV2ItemByIdInput,
  CreateProjectV2Input,
  ProjectV2,
  ProjectV2Field,
  ProjectV2Item,
  ProjectV2Response,
  UpdateProjectV2ItemFieldValueInput,
} from './types.js';

/**
 * GraphQL client for GitHub Projects v2 operations
 */
export class GitHubProjectsV2Client {
  private graphql: typeof graphql;

  constructor(token: string) {
    this.graphql = graphql.defaults({
      headers: {
        authorization: `token ${token}`,
      },
    });
  }

  /**
   * Get the node ID of a user or organization
   */
  async getOwnerNodeId(owner: string): Promise<string> {
    // First try to get as a user
    try {
      const userQuery = `
        query($login: String!) {
          user(login: $login) {
            id
          }
        }
      `;

      const userResponse = await this.graphql(userQuery, { login: owner });

      if ((userResponse as { user?: { id: string } }).user) {
        return (userResponse as { user: { id: string } }).user.id;
      }
    } catch (_userError) {
      // User not found, try organization
    }

    // If user not found, try organization
    try {
      const orgQuery = `
        query($login: String!) {
          organization(login: $login) {
            id
          }
        }
      `;

      const orgResponse = await this.graphql(orgQuery, { login: owner });

      if ((orgResponse as { organization?: { id: string } }).organization) {
        return (orgResponse as { organization: { id: string } }).organization
          .id;
      }
    } catch (_orgError) {
      // Organization not found
    }

    throw new Error(`Owner '${owner}' not found as user or organization`);
  }

  /**
   * Create a new GitHub Project v2
   */
  async createProjectV2(input: CreateProjectV2Input): Promise<ProjectV2> {
    const mutation = `
      mutation($input: CreateProjectV2Input!) {
        createProjectV2(input: $input) {
          projectV2 {
            id
            title
            shortDescription
            url
            number
            closed
            closedAt
            createdAt
            updatedAt
            owner {
              id
            }
          }
        }
      }
    `;

    try {
      const response = (await this.graphql(mutation, {
        input,
      })) as ProjectV2Response;

      if (
        !(response as { createProjectV2?: { projectV2?: ProjectV2 } })
          .createProjectV2?.projectV2
      ) {
        throw new Error('Failed to create project');
      }

      return (response as { createProjectV2: { projectV2: ProjectV2 } })
        .createProjectV2.projectV2;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create project: ${errorMessage}`);
    }
  }

  /**
   * Get project by ID
   */
  async getProjectV2(projectId: string): Promise<ProjectV2> {
    const query = `
      query($id: ID!) {
        node(id: $id) {
          ... on ProjectV2 {
            id
            title
            shortDescription
            url
            number
            closed
            closedAt
            createdAt
            updatedAt
            owner {
              id
            }
          }
        }
      }
    `;

    try {
      const response = await this.graphql(query, { id: projectId });

      if (!(response as { node?: ProjectV2 }).node) {
        throw new Error(`Project with ID '${projectId}' not found`);
      }

      return (response as { node: ProjectV2 }).node;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get project: ${errorMessage}`);
    }
  }

  /**
   * Get project fields
   */
  async getProjectV2Fields(projectId: string): Promise<ProjectV2Field[]> {
    const query = `
      query($id: ID!) {
        node(id: $id) {
          ... on ProjectV2 {
            fields(first: 100) {
              nodes {
                ... on ProjectV2Field {
                  id
                  name
                  dataType
                }
                ... on ProjectV2SingleSelectField {
                  id
                  name
                  dataType
                  options {
                    id
                    name
                    nameHTML
                  }
                }
                ... on ProjectV2IterationField {
                  id
                  name
                  dataType
                }
              }
            }
          }
        }
      }
    `;

    try {
      const response = await this.graphql(query, { id: projectId });

      if (
        !(response as { node?: { fields?: { nodes: ProjectV2Field[] } } }).node
          ?.fields
      ) {
        throw new Error(`Project fields not found for project '${projectId}'`);
      }

      return (response as { node: { fields: { nodes: ProjectV2Field[] } } })
        .node.fields.nodes;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get project fields: ${errorMessage}`);
    }
  }

  /**
   * Add an item to a project
   */
  async addProjectV2Item(
    input: AddProjectV2ItemByIdInput
  ): Promise<ProjectV2Item> {
    const mutation = `
      mutation($input: AddProjectV2ItemByIdInput!) {
        addProjectV2ItemById(input: $input) {
          item {
            id
            content {
              ... on Issue {
                id
                title
                number
                url
                type: __typename
              }
              ... on PullRequest {
                id
                title
                number
                url
                type: __typename
              }
            }
            fieldValues(first: 100) {
              nodes {
                ... on ProjectV2ItemFieldTextValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  text
                }
                ... on ProjectV2ItemFieldNumberValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  number
                }
                ... on ProjectV2ItemFieldSingleSelectValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  name
                }
                ... on ProjectV2ItemFieldDateValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  date
                }
                ... on ProjectV2ItemFieldIterationValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  title
                }
              }
            }
          }
        }
      }
    `;

    try {
      const response = (await this.graphql(mutation, {
        input,
      })) as ProjectV2Response;

      if (
        !(response as { addProjectV2ItemById?: { item?: ProjectV2Item } })
          .addProjectV2ItemById?.item
      ) {
        throw new Error('Failed to add item to project');
      }

      return (response as { addProjectV2ItemById: { item: ProjectV2Item } })
        .addProjectV2ItemById.item;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to add item to project: ${errorMessage}`);
    }
  }

  /**
   * Create a custom field in a project v2
   */
  async createProjectV2Field(input: {
    projectId: string;
    name: string;
    dataType: 'TEXT' | 'SINGLE_SELECT' | 'NUMBER' | 'DATE';
    options?: Array<{ name: string }>;
  }): Promise<{ id: string; name: string }> {
    const mutation = `
      mutation CreateProjectV2Field($input: CreateProjectV2FieldInput!) {
        createProjectV2Field(input: $input) {
          projectV2Field {
            id
            name
          }
        }
      }
    `;

    const variables = {
      input: {
        projectId: input.projectId,
        name: input.name,
        dataType: input.dataType,
        ...(input.dataType === 'SINGLE_SELECT' &&
          input.options && {
            singleSelectOptions: input.options,
          }),
      },
    };

    try {
      const response = await this.graphql(mutation, variables);
      return (
        response as {
          createProjectV2Field: {
            projectV2Field: { id: string; name: string };
          };
        }
      ).createProjectV2Field.projectV2Field;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create project field: ${errorMessage}`);
    }
  }

  /**
   * Update a project item field value
   */
  async updateProjectV2ItemFieldValue(
    input: UpdateProjectV2ItemFieldValueInput
  ): Promise<ProjectV2Item> {
    const mutation = `
      mutation($input: UpdateProjectV2ItemFieldValueInput!) {
        updateProjectV2ItemFieldValue(input: $input) {
          projectV2Item {
            id
            content {
              id
              title
              number
              url
              type: __typename
            }
            fieldValues(first: 100) {
              nodes {
                ... on ProjectV2ItemFieldTextValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  text
                }
                ... on ProjectV2ItemFieldNumberValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  number
                }
                ... on ProjectV2ItemFieldSingleSelectValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  name
                }
                ... on ProjectV2ItemFieldDateValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  date
                }
                ... on ProjectV2ItemFieldIterationValue {
                  id
                  field {
                    ... on ProjectV2Field {
                      id
                      name
                      dataType
                    }
                  }
                  title
                }
              }
            }
          }
        }
      }
    `;

    try {
      const response = (await this.graphql(mutation, {
        input,
      })) as ProjectV2Response;

      if (
        !(
          response as {
            updateProjectV2ItemFieldValue?: { projectV2Item?: ProjectV2Item };
          }
        ).updateProjectV2ItemFieldValue?.projectV2Item
      ) {
        throw new Error('Failed to update project item field value');
      }

      return (
        response as {
          updateProjectV2ItemFieldValue: { projectV2Item: ProjectV2Item };
        }
      ).updateProjectV2ItemFieldValue.projectV2Item;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(
        `Failed to update project item field value: ${errorMessage}`
      );
    }
  }

  /**
   * Get project items
   */
  async getProjectV2Items(
    projectId: string,
    first: number = 100
  ): Promise<ProjectV2Item[]> {
    const query = `
      query($id: ID!, $first: Int!) {
        node(id: $id) {
          ... on ProjectV2 {
            items(first: $first) {
              nodes {
                id
                content {
                  ... on Issue {
                    id
                    title
                    number
                    url
                    type: __typename
                  }
                  ... on PullRequest {
                    id
                    title
                    number
                    url
                    type: __typename
                  }
                }
                fieldValues(first: 100) {
                  nodes {
                    ... on ProjectV2ItemFieldTextValue {
                      id
                      field {
                        ... on ProjectV2Field {
                          id
                          name
                          dataType
                        }
                      }
                      text
                    }
                    ... on ProjectV2ItemFieldNumberValue {
                      id
                      field {
                        ... on ProjectV2Field {
                          id
                          name
                          dataType
                        }
                      }
                      number
                    }
                    ... on ProjectV2ItemFieldSingleSelectValue {
                      id
                      field {
                        ... on ProjectV2Field {
                          id
                          name
                          dataType
                        }
                      }
                      name
                    }
                    ... on ProjectV2ItemFieldDateValue {
                      id
                      field {
                        ... on ProjectV2Field {
                          id
                          name
                          dataType
                        }
                      }
                      date
                    }
                    ... on ProjectV2ItemFieldIterationValue {
                      id
                      field {
                        ... on ProjectV2Field {
                          id
                          name
                          dataType
                        }
                      }
                      title
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    try {
      const response = await this.graphql(query, { id: projectId, first });

      if (
        !(response as { node?: { items?: { nodes: ProjectV2Item[] } } }).node
          ?.items
      ) {
        throw new Error(`Project items not found for project '${projectId}'`);
      }

      return (response as { node: { items: { nodes: ProjectV2Item[] } } }).node
        .items.nodes;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get project items: ${errorMessage}`);
    }
  }

  /**
   * Find a field by name in a project
   */
  async findProjectV2FieldByName(
    projectId: string,
    fieldName: string
  ): Promise<ProjectV2Field | null> {
    const fields = await this.getProjectV2Fields(projectId);
    return (
      fields.find(
        field => field.name.toLowerCase() === fieldName.toLowerCase()
      ) || null
    );
  }

  /**
   * Find a field option by name
   */
  findFieldOptionByName(
    field: ProjectV2Field,
    optionName: string
  ): string | null {
    if (field.dataType !== 'SINGLE_SELECT' || !field.options) {
      return null;
    }

    const option = field.options.find(
      opt => opt.name.toLowerCase() === optionName.toLowerCase()
    );

    return option?.id || null;
  }
}
