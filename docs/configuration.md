# Configuration

## Environment Variables

| Variable              | Required | Description                                            |
| --------------------- | -------- | ------------------------------------------------------ |
| `GITHUB_OWNER`        | ✅       | GitHub username or organization                        |
| `GITHUB_REPO`         | ✅       | Repository name                                        |
| `GITHUB_TOKEN`        | ✅       | GitHub personal access token                           |
| `GITHUB_YAML_FILE`    | ✅       | Path to your YAML file                                 |
| `GITHUB_PROJECT_NAME` | -        | Project name (required for creation mode)              |
| `GITHUB_PROJECT_ID`   | -        | Project ID (required for update mode)                  |
| `DRY_RUN`             | -        | Set to `'true'` for testing                            |
| `DEBUG`               | -        | Set to `'true'` for detailed logging                   |
| `UPSERT_ISSUES`       | -        | Update existing issues in update mode (default: false) |

## GitHub API Authentication

The script uses GitHub API with personal access tokens for authentication:

1. **Token-based authentication**: Uses GitHub personal access tokens
2. **Secure**: Uses OAuth flow with your GitHub account
3. **Repository access**: Automatically respects your repository permissions
4. **No project access needed**: Creates issues directly in the repository

## Upsert Issues Flag (Update Mode Only)

The `--upsertIssues` flag controls how existing issues are handled in update mode:

| Flag Value        | Behavior                                                                  |
| ----------------- | ------------------------------------------------------------------------- |
| `false` (default) | **Skip existing issues** - Only creates new issues, skips existing ones   |
| `true`            | **Update existing issues** - Updates existing issues and creates new ones |

**Examples:**

```bash
# Skip existing issues (default behavior)
npx ghpi update --owner myusername --repo my-repo --yaml project.yml --projectId 123

# Update existing issues
npx ghpi update --owner myusername --repo my-repo --yaml project.yml --projectId 123 --upsertIssues true

# Mixing with environment variable - arguments will overwrite the env vars
UPSERT_ISSUES=true npx ghpi update --owner myusername --repo my-repo --yaml project.yml --projectId 123
```

**When to use each mode:**

- **Skip mode (`--upsertIssues false`)**: Use when you want to add only new issues without modifying existing ones
- **Update mode (`--upsertIssues true`)**: Use when you want to update existing issues with new information (descriptions, labels, priorities, etc.)

## NPM Scripts

For convenience, several npm scripts are available:

```bash
# Show help and all available options
npm run help

# Quick creation mode (requires env vars for other values)
npm run create

# Quick update mode (requires env vars for other values)
npm run update

# Run in dry-run mode
npm run dry-run

# Run with debug logging
npm run debug

# Standard start (uses .env file)
npm start

# Development and Testing
npm test              # Run tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage
npm run test:ci       # Run tests for CI

# TypeScript
npm run build         # Build TypeScript to JavaScript
npm run build:watch   # Build in watch mode
npm run type-check    # Type check without emitting files
npm run start:dev     # Run TypeScript directly with tsx
npm run dev           # Build and run (convenience script)

# Code Quality
npm run format        # Format code with Prettier
npm run format:check  # Check code formatting

# Git and Release
npm run commit        # Interactive commit with commitizen
npm run release       # Run semantic release
```

## Mode Configuration

You can use either **command-line arguments** or **environment variables** (or mix both):

**Creation:**

```bash
node dist/index.js create --owner myusername --repo my-repo --yaml project.yml --projectName "My SaaS Project"
```

**Update:**

```bash
node dist/index.js update --owner myusername --repo my-repo --yaml project.yml --projectId 123
```

### Using Environment Variables

**Creation:**

```bash
MODE=creation GITHUB_PROJECT_NAME="My SaaS Project" npm start
```

**Update:**

```bash
MODE=update GITHUB_PROJECT_ID=123 npm start
```

### Mixed Approach

```bash
# Use CLI args for some values, env vars for others
node dist/index.js create --owner myusername --repo my-repo --yaml project.yml
# (projectName will be taken from GITHUB_PROJECT_NAME env var)
```

**Finding Your Project ID:**

1. Go to your GitHub Project
2. Look at the URL: `https://github.com/orgs/your-org/projects/123`
3. The Project ID is the number at the end of the URL (e.g., `123`)
4. Or go to your repository's Projects tab to see project numbers
