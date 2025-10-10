# Troubleshooting

## Common Issues

### **"GitHub API authentication failed"**

```bash
# Check your GITHUB_TOKEN environment variable
echo $GITHUB_TOKEN

# Make sure your token has the required permissions:
# - repo (for repository access)
# - project (for project access)
# - write:org (if using organization projects)
```

### **"Repository not found"**

- Check your `GITHUB_OWNER` and `GITHUB_REPO` values
- Ensure you have access to the repository
- Verify the repository exists

### **"YAML file not found"**

- Check your `GITHUB_YAML_FILE` path is correct
- Ensure the file exists and is readable
- Use absolute paths if needed

### **"Invalid YAML structure"**

- Validate your YAML syntax
- Ensure the file has the correct structure
- Check for proper indentation

## Debug Mode

Enable detailed logging to troubleshoot issues:

```bash
DEBUG=true npm start
```

This will show:

- 🔍 GitHub API calls being made
- 🔍 Authentication status
- 🔍 Detailed error messages
- 🔍 Response data from GitHub API

## Validation Steps

### 1. Check Environment Variables

```bash
echo "Owner: $GITHUB_OWNER"
echo "Repo: $GITHUB_REPO"
echo "YAML: $GITHUB_YAML_FILE"
echo "Mode: $MODE"
echo "Token: ${GITHUB_TOKEN:0:10}..." # Show first 10 chars only
```

### 2. Test GitHub API Access

```bash
# Test your token
curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user

# Check repository access
curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/repos/$GITHUB_OWNER/$GITHUB_REPO
```

### 3. Validate YAML File

```bash
# Check YAML syntax
node -e "const yaml = require('yaml'); const fs = require('fs'); console.log(yaml.parse(fs.readFileSync('project.yml', 'utf8')));"
```

### 4. Test with Dry Run

```bash
# Always test with dry run first
DRY_RUN=true npm start
```

## Mode-Specific Issues

### Creation Mode Issues

**"Project name is required"**

- Ensure `GITHUB_PROJECT_NAME` is set
- Check that `MODE=creation` is set
- Verify the project name is not empty

**"Project already exists"**

- Check if a project with the same name already exists
- Use a different project name
- Or switch to update mode if you want to update an existing project

### Update Mode Issues

**"Project ID is required"**

- Ensure `GITHUB_PROJECT_ID` is set
- Check that `MODE=update` is set
- Verify the project ID is a valid number

**"Project not found"**

- Check that the project ID is correct
- Ensure you have access to the project
- Verify the project exists in the repository

## GitHub API Issues

### Token Permissions

Your GitHub token needs these permissions:

- `repo` - Full control of private repositories
- `project` - Full control of user and organization projects
- `write:org` - Write access to organization data (if using org projects)

### Rate Limiting

GitHub API has rate limits. If you hit them:

- Wait for the rate limit to reset
- Use fewer issues per run
- Split large imports into smaller batches

### Network Issues

If you're having network issues:

- Check your internet connection
- Try again after a few minutes
- Use a VPN if GitHub is blocked in your region

## YAML File Issues

### Syntax Errors

```bash
# Validate YAML syntax
node -e "const yaml = require('yaml'); const fs = require('fs'); try { console.log(yaml.parse(fs.readFileSync('project.yml', 'utf8'))); console.log('YAML is valid'); } catch(e) { console.error('YAML error:', e.message); }"
```

### Structure Issues

- Ensure proper indentation (use spaces, not tabs)
- Check that all required fields are present
- Verify section names are properly formatted

### File Path Issues

- Use absolute paths if relative paths don't work
- Check file permissions
- Ensure the file is readable

## Performance Issues

### Large YAML Files

If your YAML file is very large:

- Consider splitting it into smaller files
- Use pagination for large imports
- Run imports during off-peak hours

### Memory Issues

- Close other applications
- Use a machine with more RAM
- Split the import into smaller batches

## Getting Help

### Check the Logs

```bash
# Run with debug logging
DEBUG=true npm start

# Check for specific error messages
npm start 2>&1 | grep -i error
```

### Common Error Messages

**"Authentication failed"**

- Check your GitHub token
- Verify token permissions
- Ensure token hasn't expired

**"Repository not found"**

- Check repository name and owner
- Verify you have access
- Ensure repository exists

**"YAML parse error"**

- Check YAML syntax
- Validate file structure
- Check for proper indentation

**"Project creation failed"**

- Check project name
- Verify repository permissions
- Ensure project doesn't already exist

### Getting More Help

1. **Check the documentation** in the `/docs` folder
2. **Review existing issues** in the repository
3. **Create a new issue** with detailed information:
   - Error messages
   - Your configuration
   - Steps to reproduce
   - Debug output (if available)
