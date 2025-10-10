# Safety Features

## Dry Run Mode

- Preview what will be created without making changes
- Perfect for testing your YAML file structure
- Shows exactly what issues would be created

## Input Validation

- Validates issue titles (required, max 255 characters)
- Validates descriptions (max 65,536 characters)
- Provides clear error messages for invalid data

## Error Handling

- Continues processing even if individual issues fail
- Provides detailed error messages
- Shows summary of successful vs failed imports

## GitHub API Security

- Uses GitHub personal access tokens for authentication
- Respects your repository permissions automatically
- Secure token-based authentication

## Safety Best Practices

### Always Test First

```bash
# Always run dry run first
DRY_RUN=true npm start

# Check the output before running for real
DRY_RUN=false npm start
```

### Use Test Repositories

- Test with a dedicated test repository first
- Never run on production repositories without testing
- Use a separate GitHub account for testing if needed

### Backup Important Data

- Export existing project data before major updates
- Keep backups of your YAML files
- Document your project structure before making changes

### Environment Variable Security

- Never commit `.env` files to version control
- Use strong, unique GitHub tokens
- Rotate tokens regularly
- Use environment-specific tokens

### Validation Checklist

Before running the script:

1. ✅ **Validate YAML syntax**

   ```bash
   # Check YAML syntax
   node -e "const yaml = require('yaml'); const fs = require('fs'); console.log(yaml.parse(fs.readFileSync('project.yml', 'utf8')));"
   ```

2. ✅ **Test GitHub API access**

   ```bash
   # Test your token
   curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user
   ```

3. ✅ **Verify repository access**

   ```bash
   # Check repository access
   curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/repos/$GITHUB_OWNER/$GITHUB_REPO
   ```

4. ✅ **Run dry run first**

   ```bash
   DRY_RUN=true npm start
   ```

5. ✅ **Check environment variables**
   ```bash
   echo "Owner: $GITHUB_OWNER"
   echo "Repo: $GITHUB_REPO"
   echo "YAML: $GITHUB_YAML_FILE"
   echo "Mode: $MODE"
   ```

## Error Recovery

### If Something Goes Wrong

1. **Stop the script immediately** (Ctrl+C)
2. **Check the error messages** in the output
3. **Verify your configuration** (environment variables, YAML file)
4. **Test with dry run** to identify issues
5. **Fix the configuration** and try again

### Common Recovery Scenarios

**Partial Import Completed:**

- The script will show which issues were created successfully
- You can run again to create the remaining issues
- Existing issues won't be duplicated (by title matching)

**Authentication Failed:**

- Check your GitHub token permissions
- Verify the token hasn't expired
- Ensure you have access to the repository

**YAML File Issues:**

- Validate YAML syntax
- Check file path and permissions
- Ensure proper indentation

**Repository Access Issues:**

- Verify repository exists
- Check your access permissions
- Ensure the repository name is correct
