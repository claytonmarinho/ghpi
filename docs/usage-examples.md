# Usage Examples

## Basic Import

```bash
# Set environment variables
export GITHUB_OWNER=your-org
export GITHUB_REPO=your-repo
export GITHUB_YAML_FILE=project.yml

# Run import
npm start
```

## Dry Run Testing

```bash
# Test without making changes
DRY_RUN=true npm start
```

## Debug Mode

```bash
# Enable detailed logging
DEBUG=true npm start
```

## Using npm Scripts

The project includes these scripts:

```bash
npm start           # Run the import
```

## Environment Variables

```bash
# Test mode
DRY_RUN=true DEBUG=true npm start

# Live import
DRY_RUN=false npm start
```

## Practical Examples

### **Creating a New SaaS Project from Template**

```bash
# 1. Create your project template YAML
cat > saas-blueprint.yml << EOF
"Foundation / Setup":
  - title: "Project scaffolding and base folder structure"
    description: "Establish the base monorepo or folder structure"
    priority: critical
    tags: [foundation, ops]
  - title: "Supabase setup (migrations, seed, RLS policies)"
    description: "Configure Supabase with remote migrations"
    priority: critical
    tags: [backend, foundation]

"Authentication & Authorization":
  - title: "Core Auth setup"
    description: "Implement email/password, magic link, and OAuth"
    priority: critical
    tags: [auth, security]
EOF

# 2. Create new GitHub project
node dist/index.js create \
  --owner mycompany \
  --repo saas-project \
  --yaml saas-blueprint.yml \
  --projectName "SaaS Development Roadmap"
```

### **Updating an Existing Project**

```bash
# 1. Add new features to existing project
cat > new-features.yml << EOF
"New Features":
  - title: "AI Integration"
    description: "Add OpenAI integration for content generation"
    priority: high
    tags: [backend, ai]
  - title: "Mobile App"
    description: "Create React Native mobile application"
    priority: medium
    tags: [frontend, mobile]
EOF

# 2. Update existing project (ID: 123) - Skip existing issues
node dist/index.js update \
  --owner mycompany \
  --repo saas-project \
  --yaml new-features.yml \
  --projectId 123

# 3. Update existing project (ID: 123) - Update existing issues
node dist/index.js update \
  --owner mycompany \
  --repo saas-project \
  --yaml new-features.yml \
  --projectId 123 \
  --upsertIssues true
```

### **Creating Project Templates**

```bash
# 1. Create a reusable template
cat > react-app-template.yml << EOF
"Setup":
  - title: "Initialize React project"
    description: "Create new React app with TypeScript"
    priority: critical
    tags: [frontend, setup]
  - title: "Configure ESLint and Prettier"
    description: "Set up code quality tools"
    priority: high
    tags: [frontend, tooling]

"Development":
  - title: "Create component library"
    description: "Build reusable UI components"
    priority: high
    tags: [frontend, components]
EOF

# 2. Use template for new project
node dist/index.js create \
  --owner mycompany \
  --repo new-react-app \
  --yaml react-app-template.yml \
  --projectName "React App Development"
```

### **Template Management Workflow**

```bash
# 1. Create template library
mkdir templates
cp saas-blueprint.yml templates/
cp react-app-template.yml templates/
cp nodejs-api-template.yml templates/

# 2. Use different templates for different projects
node dist/index.js create --owner mycompany --repo project1 --yaml templates/saas-blueprint.yml --projectName "SaaS Project 1"
node dist/index.js create --owner mycompany --repo project2 --yaml templates/react-app-template.yml --projectName "React App 2"
node dist/index.js create --owner mycompany --repo project3 --yaml templates/nodejs-api-template.yml --projectName "Node.js API"
```

## Output Examples

### **Creation Mode Output**

```
🚀 GitHub Project Import Script (GitHub API Version)
📁 YAML File: project.yml
🏢 Owner: myusername
📦 Repository: my-repo
🔄 Mode: CREATION
📋 Project Name: My SaaS Project

📊 Found 81 total items across 8 sections
🔄 Mode: CREATION

📋 Creating GitHub Project: My SaaS Project - 10/9/2025
✅ Project created: #123

📂 Importing section: Foundation / Setup (23 items)
  ➕ Creating new issue: "Project scaffolding and base folder structure"
  📝 Created issue #456: Project scaffolding and base folder structure
    🏷️ Priority: critical | Tags: foundation, ops

🎉 Import completed!
📊 Summary:
  🔄 Mode: CREATION
  ✅ Processed: 81 issues
  ❌ Errors: 0 failed
  📋 Project: #123
  🔗 View project: https://github.com/myusername/my-repo/projects/123
```

### **Update Mode Output**

```
🚀 GitHub Project Import Script (GitHub API Version)
📁 YAML File: project.yml
🏢 Owner: myusername
📦 Repository: my-repo
🔄 Mode: UPDATE
📋 Project ID: 123

📊 Found 81 total items across 8 sections
🔄 Mode: UPDATE

📋 Using existing GitHub Project: 123
✅ Project found: 123

📂 Importing section: Foundation / Setup (23 items)
  🔄 Updating existing issue: "Project scaffolding and base folder structure"
  📝 Updated issue #456: Project scaffolding and base folder structure
    🏷️ Priority: critical | Tags: foundation, ops
  ➕ Creating new issue: "New feature implementation"
  📝 Created issue #789: New feature implementation
    🏷️ Priority: high | Tags: frontend, feature

🎉 Import completed!
📊 Summary:
  🔄 Mode: UPDATE
  ✅ Processed: 81 issues
  ➕ Created: 5 new issues
  🔄 Updated: 76 existing issues
  ❌ Errors: 0 failed
  📋 Project: 123
```

### **Dry Run Output**

```
🚀 GitHub Project Import Script (GitHub API Version)
📁 YAML File: project.yml
🏢 Owner: your-org
📦 Repository: your-repo
🔍 DRY RUN MODE - No actual changes will be made

📖 Reading YAML file: project.yml
📊 Found 50 total items across 6 sections

📂 Importing section: Foundation / Setup (10 items)
  🔍 [DRY RUN] Would create issue: "Project scaffolding and base folder structure"
  📊 Progress: 1/50 (2%)

📂 Importing section: Backend / API Layer (8 items)
  📝 Created issue #123: Supabase setup (migrations, seed, RLS policies)
  📊 Progress: 11/50 (22%)

🎉 Import completed!
📊 Summary:
  ✅ Processed: 48 issues
  ❌ Errors: 0 failed
```
