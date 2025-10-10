# Support

If you encounter issues:

## Quick Checklist

1. **Check your mode configuration:**
   - For creation: Ensure `MODE=creation` and `GITHUB_PROJECT_NAME` is set
   - For update: Ensure `MODE=update` and `GITHUB_PROJECT_ID` is set

2. **Verify your environment variables:**
   - `GITHUB_OWNER` - Your GitHub username or organization
   - `GITHUB_REPO` - Repository name
   - `GITHUB_YAML_FILE` - Path to your YAML file
   - `MODE` - Either 'creation' or 'update'

3. **Test with dry run mode first:**

   ```bash
   DRY_RUN=true npm start
   ```

4. **Check GitHub API authentication:**

   ```bash
   # Check your token is set
   echo $GITHUB_TOKEN

   # Test API access
   curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user
   ```

5. **Validate your YAML file structure:**
   - Check for proper indentation
   - Ensure all required fields are present
   - Test with the example file first

6. **For update mode, verify your Project ID:**

   ```bash
   gh project list --owner your-org
   ```

7. **Show all available CLI options:**

   ```bash
   node dist/index.js --help
   # or
   npm run help
   ```

8. **Check argument priority:**
   - CLI arguments override environment variables
   - Environment variables override defaults
   - Use `--debug true` to see which values are being used

## Getting Help

### Documentation

- Check the documentation in the `/docs` folder
- Review the main README.md for quick start guide
- Look at example files for reference

### Common Issues

- **Authentication**: Check your GitHub token and permissions
- **Repository Access**: Verify you have access to the repository
- **YAML Format**: Validate your YAML file structure
- **Project ID**: Ensure you're using the correct project ID for update mode

### Debug Information

When reporting issues, include:

1. **Error messages** - Copy the exact error output
2. **Your configuration** - Environment variables (without sensitive data)
3. **YAML file structure** - Show the structure of your YAML file
4. **Debug output** - Run with `DEBUG=true` and include the output
5. **Steps to reproduce** - What you did before the error occurred

### Example Debug Output

```bash
# Run with debug logging
DEBUG=true npm start

# This will show:
# - GitHub API calls being made
# - Authentication status
# - Detailed error messages
# - Response data from GitHub API
```

### Creating an Issue

When creating an issue, include:

1. **Description** - What you're trying to do
2. **Expected behavior** - What should happen
3. **Actual behavior** - What actually happens
4. **Environment** - OS, Node.js version, etc.
5. **Configuration** - Your environment variables (without sensitive data)
6. **Debug output** - Output from `DEBUG=true npm start`
7. **YAML file** - Structure of your YAML file (without sensitive data)

### Example Issue Template

```markdown
## Description

I'm trying to create a new GitHub project from a YAML file, but getting an authentication error.

## Expected Behavior

The script should create a new GitHub project with issues from my YAML file.

## Actual Behavior

Getting "GitHub API authentication failed" error.

## Environment

- OS: macOS 12.0
- Node.js: 18.17.0
- npm: 9.6.7

## Configuration

- GITHUB_OWNER: myusername
- GITHUB_REPO: my-repo
- GITHUB_YAML_FILE: project.yml
- MODE: creation

## Debug Output
```

[Debug output here]

````

## YAML File Structure
```yaml
[YAML structure here]
````

```

## Additional Resources

- **GitHub API Documentation**: https://docs.github.com/en/rest
- **YAML Syntax Guide**: https://yaml.org/spec/1.2/spec.html
- **Node.js Documentation**: https://nodejs.org/docs/
- **GitHub Projects**: https://docs.github.com/en/issues/planning-and-tracking-with-projects

For additional help, create an issue in the repository with the information above.
```
