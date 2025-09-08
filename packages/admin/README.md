# @mediaflare/admin

> Admin panel for MediaFlare applications

## Overview

This package provides an auto-generated admin interface for managing content in MediaFlare applications. It creates a complete CRUD interface based on your content type definitions.

## Installation

```bash
npm install @mediaflare/admin
```

## Basic Usage

```typescript
import { AdminPlugin } from '@mediaflare/admin';
import { MediaFlare } from '@mediaflare/core';

const app = new MediaFlare({
  // ... your config
});

// Register admin plugin
const admin = new AdminPlugin({
  basePath: '/admin',
  auth: {
    // Admin authentication config
  }
});

app.registerPlugin(admin);
```

## Features

The admin panel automatically generates:

- **List Views** - Paginated tables for all content types
- **Create/Edit Forms** - Forms based on field definitions
- **Delete Confirmation** - Safe deletion with confirmation
- **Search & Filter** - Search across content
- **Responsive Design** - Works on mobile and desktop

## How It Works

The admin panel reads your content type definitions and automatically generates the appropriate UI components:

- Text fields → Input boxes
- Boolean fields → Checkboxes
- Select fields → Dropdowns
- Markdown fields → Rich text editors
- Relation fields → Select dropdowns
- Date fields → Date pickers

## Routes Generated

When you register the admin plugin, it creates these routes:

- `/admin` - Admin dashboard
- `/admin/login` - Login page
- `/admin/[contentType]` - List view for content type
- `/admin/[contentType]/new` - Create new content
- `/admin/[contentType]/[id]` - Edit existing content

## Authentication

The admin panel includes built-in authentication:

```typescript
const admin = new AdminPlugin({
  auth: {
    username: 'admin',
    password: process.env.ADMIN_PASSWORD,
    sessionDuration: 3600 // seconds
  }
});
```

## Customization

While the admin panel is auto-generated, you can customize:

- Theme colors and styling
- Field display formats
- Custom validation rules
- Additional actions

## Current Implementation

The package includes:
- Core admin plugin class
- Component library for forms and tables
- Authentication system
- Route generation

## Upcoming Features

### Enhanced UI Components
- **Dashboard Widgets** - Customizable dashboard cards
- **Advanced Tables** - Sorting, filtering, column selection
- **Bulk Operations** - Multi-select actions
- **Drag & Drop** - Reorder content items
- **Keyboard Shortcuts** - Power user features

### Content Management
- **Media Library** - Integrated media management
- **Content Versioning** - Track content changes
- **Content Preview** - Preview before publish
- **Content Scheduling** - Schedule publish times
- **Content Templates** - Reusable content structures

### Workflow & Collaboration
- **Approval Workflows** - Multi-stage approvals
- **User Roles** - Granular permissions
- **Activity Feed** - Recent activity tracking
- **Comments** - Internal content comments
- **Content Locking** - Prevent simultaneous edits

### Analytics & Insights
- **Content Analytics** - View counts, engagement
- **User Analytics** - User activity tracking
- **Performance Metrics** - Page load times
- **SEO Insights** - SEO scoring and tips
- **Custom Reports** - Build custom reports

### Import/Export
- **CSV Import** - Bulk content import
- **JSON Export** - Export content as JSON
- **WordPress Import** - Migrate from WordPress
- **Content Backup** - Automated backups
- **API Export** - Programmatic export

### Customization
- **Custom Fields** - Add custom form fields
- **Custom Actions** - Add custom buttons
- **Custom Validators** - Field validation rules
- **Theme Customization** - Branding options
- **Plugin System** - Extend admin functionality

### Search & Discovery
- **Global Search** - Search across all content
- **Advanced Filters** - Complex filter combinations
- **Saved Searches** - Save common searches
- **Search Analytics** - What users search for
- **AI-powered Search** - Semantic search

### Developer Tools
- **API Explorer** - Test API endpoints
- **Database Browser** - View database directly
- **Log Viewer** - Application logs
- **Performance Monitor** - Real-time metrics
- **Debug Mode** - Development helpers

### Localization
- **Multi-language UI** - Translated admin interface
- **Content Translation** - Manage translations
- **RTL Support** - Right-to-left languages
- **Locale Management** - Currency, date formats
- **Translation Memory** - Reuse translations

### Mobile Experience
- **Responsive Design** - Full mobile support
- **Touch Gestures** - Swipe, pinch, drag
- **Mobile App** - Native mobile admin
- **Offline Support** - Work without connection
- **Push Notifications** - Real-time alerts

## License

MIT