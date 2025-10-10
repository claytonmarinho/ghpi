# YAML File Format

[Example SaaS Project](../project.example.yml)

Your YAML file should follow this enhanced structure:

```yaml
Section Name:
  - title: Issue Title
    description: Issue description (optional)
    priority: critical # critical, high, medium, low
    tags: [foundation, ops] # foundation, ops, security, backend, frontend, auth, billing, monitoring, compliance, admin
    dependencies: ['Other Issue'] # Array of items this depends on
    blocks: ['Blocked Issue'] # Array of items this blocks
    labels: [label1, label2] # optional

Another Section:
  - title: Another Issue
    description: This is a longer description
    priority: high
    tags: [backend, security]
    dependencies: ['Issue Title']
    blocks: []
    labels: [priority:high, type:bug]
```

## Example YAML Structure

```yaml
Foundation / Setup:
  - title: Project scaffolding and base folder structure
    description: Establish the base monorepo or folder structure separating app, admin, and backend components.
    labels: [area:foundation, type:task, priority:high]

  - title: Conventional commits & semantic-release setup
    description: Enforce conventional commits and automate versioning and changelogs using semantic-release.
    labels: [area:foundation, type:config, priority:high]

Backend / API Layer:
  - title: Supabase setup (migrations, seed, RLS policies)
    description: Configure Supabase with remote migrations, seeding scripts, and Row Level Security policies.
    labels: [area:backend, type:config, priority:high]
```

## Field Descriptions

### Required Fields

- **`title`**: The issue title (required, max 255 characters)

### Optional Fields

- **`description`**: Detailed description of the issue (max 65,536 characters)
- **`priority`**: Priority level (`critical`, `high`, `medium`, `low`)
- **`tags`**: Array of category tags for organization
- **`dependencies`**: Array of issue titles this issue depends on
- **`blocks`**: Array of issue titles this issue blocks
- **`labels`**: Array of custom labels for the issue

### Available Tags

The following tags are available for categorization:

- `foundation` - Core setup and infrastructure
- `ops` - Operations and deployment
- `security` - Security-related tasks
- `backend` - Backend development
- `frontend` - Frontend development
- `auth` - Authentication and authorization
- `billing` - Payment and billing features
- `monitoring` - Monitoring and analytics
- `compliance` - Legal and compliance
- `admin` - Administrative features

## Example Files

The project includes example files:

- **`env.example`** - Example environment configuration
- **`project.example.yml`** - Comprehensive SaaS project template with 81+ items
- **`project.yml`** - Your actual project file (copy from example)

The example files provide a complete SaaS foundation template with:

- 🏗️ **Foundation & Setup** (23 items)
- 🔧 **Backend & API** (11 items)
- 🔐 **Authentication & Authorization** (6 items)
- 💳 **Billing & Monetization** (7 items)
- 🎨 **Frontend & App** (16 items)
- ⚙️ **Admin Panel** (11 items)
- 🚀 **CI/CD** (4 items)
- 📚 **Documentation** (5 items)
- ⚖️ **Legal & Compliance** (9 items)
