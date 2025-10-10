# Contributing

## Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`npm test`)
5. Run linter (`npm run lint`)
6. Format code (`npm run format`)
7. Commit your changes (`npm run commit`)
8. Push to the branch (`git push origin feature/amazing-feature`)
9. Open a Pull Request

## Pull Request Process

1. Ensure all tests pass
2. Ensure code is properly formatted
3. Ensure commit messages follow conventional format
4. Update documentation if needed
5. Add tests for new features
6. Ensure coverage doesn't decrease

## Development Setup

### Prerequisites

- Node.js 22.x or higher
- npm or yarn
- GitHub personal access token with repository and project permissions

### Setup Development Environment

```bash
# Clone the repository
git clone <repository-url>
cd ghpi

# Install dependencies
npm install

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Build TypeScript
npm run build

# Type check
npm run type-check

# Format code
npm run format
```

### Local Development Workflow

#### 1. **Development Setup**

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Run in development mode (with TypeScript)
npm run start:dev

# Or build and run
npm run dev
```

#### 2. **Testing the CLI Locally**

```bash
# Test with dry run (recommended for development)
npm run dry-run

# Test creation mode
npm run create

# Test update mode
npm run update

# Show help
npm run help

# Run with debug logging
npm run debug
```

#### 3. **Environment Setup for Development**

```bash
# Copy environment file
cp env.example .env

# Edit .env with your development values
# Required:
# GITHUB_OWNER=your-username
# GITHUB_REPO=your-test-repo
# GITHUB_TOKEN=your-github-token
# GITHUB_YAML_FILE=project.yml

# Optional for testing:
# DRY_RUN=true
# DEBUG=true
```

#### 4. **Testing with NPX (Local Package)**

```bash
# Link the package globally for testing
npm link

# Now you can test it like a published package
npx ghpi create --name 'Test Project' --owner myusername --repo my-repo --yaml project.yml

# Unlink when done
npm unlink
```

#### 5. **Development Commands**

```bash
# Watch mode for TypeScript compilation
npm run build:watch

# Run TypeScript directly (faster for development)
npm run start:dev

# Run specific commands
npm run create    # Test creation mode
npm run update    # Test update mode
npm run dry-run   # Test without making changes
npm run debug     # Test with detailed logging
```

#### 6. **Testing Your Changes**

```bash
# 1. Make your changes to the code
# 2. Build the project
npm run build

# 3. Test with dry run first
DRY_RUN=true npm start

# 4. Test with a real repository (be careful!)
# Make sure to use a test repository, not production
npm start
```

#### 7. **Debugging Development Issues**

```bash
# Enable debug logging
DEBUG=true npm start

# Check your environment variables
echo $GITHUB_TOKEN
echo $GITHUB_OWNER
echo $GITHUB_REPO

# Test GitHub API access
curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user

# Validate your YAML file
node -e "const yaml = require('yaml'); const fs = require('fs'); console.log(yaml.parse(fs.readFileSync('project.yml', 'utf8')));"
```

#### 8. **Common Development Issues**

**"Module not found" errors:**

```bash
# Make sure you've built the project
npm run build

# Check if dist/ folder exists
ls -la dist/
```

**"Permission denied" errors:**

```bash
# Make sure the file is executable
chmod +x dist/index.js

# Check the shebang line
head -1 dist/index.js
# Should show: #!/usr/bin/env node
```

**TypeScript compilation errors:**

```bash
# Run type check
npm run type-check

# Check for syntax errors
npm run build
```

**GitHub API authentication issues:**

```bash
# Test your token
curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user

# Check token permissions (should have 'repo' and 'project' scopes)
curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user/repos
```

## Testing

The project includes comprehensive unit tests using Jest:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage

# Run tests for CI
npm run test:ci
```

## Code Quality

The project enforces code quality through:

- **ESLint**: Code linting with custom rules
- **Prettier**: Code formatting
- **Husky**: Git hooks for pre-commit checks
- **lint-staged**: Run linters on staged files
- **commitlint**: Enforce conventional commit messages

## Git Hooks

The project uses Husky to enforce code quality:

- **pre-commit**: Runs linting and formatting on staged files
- **commit-msg**: Validates commit message format
- **pre-push**: Runs tests before pushing

## Semantic Commits

This project uses conventional commits for automated versioning and changelog generation:

```bash
# Use commitizen for interactive commits
npm run commit

# Or commit manually following the format:
# type(scope): description
#
# Examples:
# feat: add new feature
# fix: resolve bug
# docs: update documentation
# test: add unit tests
# chore: update dependencies
```

## Automated Releases

The project uses semantic-release for automated versioning:

- **Version bumping**: Based on conventional commits
- **Changelog generation**: Automatic from commit messages
- **GitHub releases**: Automatic release creation
- **NPM publishing**: Automatic package publishing (if configured)
