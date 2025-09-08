# Admin Panel Guide

Comprehensive guide to MediaFlare's auto-generated admin interface for content management.

## Table of Contents

- [Overview](#overview)
- [Installation & Setup](#installation--setup)
- [Authentication](#authentication)
- [Dashboard](#dashboard)
- [Content Management](#content-management)
- [Media Management](#media-management)
- [User Management](#user-management)
- [Settings & Configuration](#settings--configuration)
- [Customization](#customization)
- [API Integration](#api-integration)
- [Troubleshooting](#troubleshooting)

## Overview

The MediaFlare Admin Panel provides a complete content management interface that's automatically generated based on your content type definitions. No additional configuration needed - it just works!

### Key Features

- **Auto-generated UI** - Forms and tables created from your content schemas
- **CRUD Operations** - Create, read, update, delete all content types
- **Media Management** - Upload and manage images, videos, documents
- **User Management** - Manage editors, authors, and administrators
- **Real-time Preview** - See changes as you make them
- **Mobile Responsive** - Works on all devices
- **Dark Mode** - Easy on the eyes for late-night editing

## Installation & Setup

### Basic Setup

```typescript
import { MediaFlare } from '@mediaflare/core';
import { AdminPlugin } from '@mediaflare/admin';

const app = new MediaFlare({
  // Your app configuration
});

// Register admin plugin
const admin = new AdminPlugin({
  basePath: '/admin',
  auth: {
    username: 'admin',
    password: process.env.ADMIN_PASSWORD
  }
});

app.registerPlugin(admin);

export default app.export();
```

### Advanced Configuration

```typescript
const admin = new AdminPlugin({
  basePath: '/admin',
  
  // Authentication
  auth: {
    username: 'admin',
    password: process.env.ADMIN_PASSWORD,
    sessionDuration: 3600, // 1 hour
    maxAttempts: 5,
    lockoutDuration: 900 // 15 minutes
  },
  
  // UI Configuration
  ui: {
    theme: 'light', // 'light' | 'dark' | 'auto'
    primaryColor: '#3b82f6',
    logo: '/assets/logo.png',
    favicon: '/assets/favicon.ico',
    title: 'MediaFlare Admin'
  },
  
  // Features
  features: {
    media: true,
    users: true,
    analytics: true,
    settings: true,
    preview: true
  },
  
  // Pagination
  pagination: {
    itemsPerPage: 25,
    pageSizes: [10, 25, 50, 100]
  },
  
  // Permissions
  permissions: {
    create: ['admin', 'editor'],
    update: ['admin', 'editor'],
    delete: ['admin'],
    publish: ['admin', 'editor']
  }
});
```

## Authentication

### Login Flow

1. Navigate to `/admin`
2. Enter username and password
3. Session created with JWT token
4. Token stored in httpOnly cookie
5. Automatic renewal before expiry

### Security Features

- **Brute Force Protection** - Lock after failed attempts
- **Session Management** - Secure JWT tokens
- **CSRF Protection** - Token validation
- **IP Whitelisting** - Restrict access by IP (optional)
- **Two-Factor Auth** - TOTP support (coming soon)

### Managing Access

```typescript
// Create admin user
app.createUser({
  username: 'editor',
  password: 'secure_password',
  role: 'editor',
  permissions: ['create', 'update', 'publish']
});

// Update permissions
app.updateUserPermissions('editor', {
  content: ['create', 'update'],
  media: ['upload', 'delete'],
  users: ['view']
});
```

## Dashboard

### Overview Widget

The dashboard displays key metrics:

- **Content Stats** - Total articles, drafts, published
- **Recent Activity** - Latest content changes
- **Traffic Overview** - Page views, visitors
- **Quick Actions** - Create new content, view analytics

### Customizing Dashboard

```typescript
admin.addDashboardWidget({
  id: 'custom-stats',
  title: 'Custom Statistics',
  position: 'top-right',
  component: CustomStatsWidget,
  refresh: 60 // Refresh every 60 seconds
});
```

## Content Management

### List View

The list view provides:

- **Sortable Columns** - Click headers to sort
- **Filtering** - Filter by status, category, author
- **Search** - Full-text search across content
- **Bulk Actions** - Select multiple items for batch operations
- **Quick Edit** - Inline editing for simple changes

### Create/Edit Forms

Forms are auto-generated based on field types:

#### Text Fields
```typescript
title: field.text().required().max(200).build()
// Generates: <input type="text" maxlength="200" required>
```

#### Rich Text Editor
```typescript
content: field.markdown().required().build()
// Generates: Markdown editor with preview
```

#### Select Dropdowns
```typescript
category: field.select(['news', 'tech', 'sports']).build()
// Generates: <select> with options
```

#### Date Pickers
```typescript
publishedAt: field.datetime().build()
// Generates: Date/time picker component
```

#### Image Upload
```typescript
featuredImage: field.image().build()
// Generates: Drag-and-drop image uploader
```

#### Relation Fields
```typescript
author: field.relation('author').build()
// Generates: Searchable dropdown of authors
```

### Content Preview

Preview content before publishing:

1. Click "Preview" button in editor
2. Opens in split-screen or new tab
3. See exactly how content will appear
4. Test responsive layouts
5. Check SEO metadata

### Version History

```typescript
// Enable versioning
const admin = new AdminPlugin({
  versioning: {
    enabled: true,
    maxVersions: 10,
    autoSave: true,
    autoSaveInterval: 30 // seconds
  }
});
```

Features:
- View all versions
- Compare changes
- Restore previous versions
- See who made changes

### Publishing Workflow

```typescript
// Configure workflow
const admin = new AdminPlugin({
  workflow: {
    statuses: ['draft', 'review', 'approved', 'published'],
    transitions: {
      draft: ['review'],
      review: ['draft', 'approved'],
      approved: ['published', 'review'],
      published: ['draft']
    },
    permissions: {
      review: ['editor', 'admin'],
      approved: ['admin'],
      published: ['admin']
    }
  }
});
```

## Media Management

### Media Library

Centralized media management:

- **Grid/List View** - Visual browsing
- **Folders** - Organize media
- **Search** - Find by filename, type, tags
- **Bulk Upload** - Drag multiple files
- **Image Editing** - Crop, resize, filters

### Upload Configuration

```typescript
const admin = new AdminPlugin({
  media: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/*', 'video/*', 'application/pdf'],
    storage: 'r2', // 'r2' | 'kv' | 'local'
    
    // Image processing
    images: {
      quality: 85,
      formats: ['webp', 'avif'],
      sizes: [
        { name: 'thumb', width: 150, height: 150 },
        { name: 'medium', width: 800, height: 600 },
        { name: 'large', width: 1920, height: 1080 }
      ]
    },
    
    // Video processing
    videos: {
      maxDuration: 600, // 10 minutes
      formats: ['mp4', 'webm'],
      thumbnail: true
    }
  }
});
```

### CDN Integration

```typescript
// Cloudflare Images integration
const admin = new AdminPlugin({
  cdn: {
    provider: 'cloudflare',
    accountId: process.env.CF_ACCOUNT_ID,
    apiToken: process.env.CF_IMAGES_TOKEN,
    deliveryUrl: 'https://imagedelivery.net/your-account'
  }
});
```

## User Management

### User Roles

Default roles:

- **Admin** - Full access to everything
- **Editor** - Create, edit, publish content
- **Author** - Create and edit own content
- **Viewer** - Read-only access

### Creating Custom Roles

```typescript
admin.createRole({
  name: 'moderator',
  permissions: {
    content: ['read', 'update', 'publish'],
    comments: ['read', 'update', 'delete'],
    users: ['read'],
    media: ['read', 'upload']
  }
});
```

### User Profile Management

```typescript
// User profile fields
const userProfile = {
  avatar: field.image().build(),
  bio: field.text().max(500).build(),
  social: {
    twitter: field.url().build(),
    linkedin: field.url().build(),
    github: field.url().build()
  },
  preferences: {
    theme: field.select(['light', 'dark', 'auto']).build(),
    language: field.select(['en', 'es', 'fr']).build(),
    timezone: field.timezone().build()
  }
};
```

## Settings & Configuration

### Site Settings

Manage global site configuration:

```typescript
// Editable in admin panel
const siteSettings = {
  general: {
    siteName: 'My News Site',
    tagline: 'Breaking news and updates',
    logo: '/assets/logo.png',
    favicon: '/assets/favicon.ico'
  },
  
  seo: {
    defaultTitle: 'Latest News',
    defaultDescription: 'Stay informed',
    defaultImage: '/assets/og-image.jpg',
    twitterHandle: '@mynewssite'
  },
  
  social: {
    facebook: 'https://facebook.com/mynewssite',
    twitter: 'https://twitter.com/mynewssite',
    instagram: 'https://instagram.com/mynewssite'
  },
  
  features: {
    comments: true,
    newsletter: true,
    search: true,
    darkMode: true
  }
};
```

### Email Configuration

```typescript
const emailSettings = {
  provider: 'sendgrid', // 'sendgrid' | 'mailgun' | 'ses'
  apiKey: process.env.EMAIL_API_KEY,
  
  templates: {
    welcome: 'template-id-123',
    passwordReset: 'template-id-456',
    newsletter: 'template-id-789'
  },
  
  defaults: {
    from: 'noreply@example.com',
    replyTo: 'support@example.com'
  }
};
```

## Customization

### Custom Fields

```typescript
// Register custom field component
admin.registerFieldComponent('color-picker', ColorPickerComponent);

// Use in content type
const article = {
  fields: {
    accentColor: field.custom('color-picker').build()
  }
};
```

### Custom Actions

```typescript
// Add custom action to list view
admin.addAction({
  id: 'export-csv',
  label: 'Export to CSV',
  icon: 'download',
  position: 'toolbar',
  handler: async (items) => {
    const csv = await generateCSV(items);
    downloadFile(csv, 'export.csv');
  }
});

// Add custom action to edit form
admin.addAction({
  id: 'ai-summary',
  label: 'Generate AI Summary',
  position: 'form',
  handler: async (content) => {
    const summary = await generateAISummary(content);
    return { excerpt: summary };
  }
});
```

### Custom Pages

```typescript
// Add custom admin page
admin.addPage({
  path: '/admin/analytics',
  title: 'Analytics',
  icon: 'chart',
  component: AnalyticsPage,
  permissions: ['admin', 'editor']
});
```

### Theming

```typescript
// Custom theme
const customTheme = {
  colors: {
    primary: '#3b82f6',
    secondary: '#8b5cf6',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6'
  },
  
  typography: {
    fontFamily: 'Inter, sans-serif',
    fontSize: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem'
    }
  },
  
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem'
  },
  
  borderRadius: {
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    full: '9999px'
  }
};

admin.setTheme(customTheme);
```

## API Integration

### Admin API Endpoints

The admin panel exposes REST API endpoints:

```typescript
// Authentication
POST   /admin/api/auth/login
POST   /admin/api/auth/logout
GET    /admin/api/auth/me

// Content management
GET    /admin/api/content/:type
GET    /admin/api/content/:type/:id
POST   /admin/api/content/:type
PUT    /admin/api/content/:type/:id
DELETE /admin/api/content/:type/:id

// Media
POST   /admin/api/media/upload
GET    /admin/api/media
DELETE /admin/api/media/:id

// Users
GET    /admin/api/users
POST   /admin/api/users
PUT    /admin/api/users/:id
DELETE /admin/api/users/:id
```

### Using the API

```javascript
// Authenticate
const response = await fetch('/admin/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'admin',
    password: 'password'
  })
});

const { token } = await response.json();

// Use token for subsequent requests
const articles = await fetch('/admin/api/content/article', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### Webhooks

```typescript
// Configure webhooks
const admin = new AdminPlugin({
  webhooks: {
    enabled: true,
    events: ['content.created', 'content.updated', 'content.deleted'],
    endpoints: [
      {
        url: 'https://api.example.com/webhook',
        secret: process.env.WEBHOOK_SECRET,
        events: ['content.created']
      }
    ]
  }
});
```

## Performance

### Caching Strategy

```typescript
const admin = new AdminPlugin({
  cache: {
    enabled: true,
    ttl: 300, // 5 minutes
    
    // Cache specific queries
    queries: {
      'content.list': 60,
      'content.get': 300,
      'media.list': 600
    },
    
    // Clear cache on mutations
    invalidation: {
      'content.create': ['content.list'],
      'content.update': ['content.list', 'content.get'],
      'content.delete': ['content.list']
    }
  }
});
```

### Lazy Loading

```typescript
// Lazy load admin panel components
const admin = new AdminPlugin({
  lazyLoad: true,
  chunks: {
    dashboard: () => import('./dashboard'),
    content: () => import('./content'),
    media: () => import('./media'),
    users: () => import('./users')
  }
});
```

## Troubleshooting

### Common Issues

#### Admin Panel Not Loading

**Problem**: Blank page or 404 error

**Solutions**:
1. Verify plugin is registered: `app.registerPlugin(admin)`
2. Check base path configuration
3. Ensure authentication is configured
4. Check browser console for errors

#### Login Failures

**Problem**: Can't log into admin panel

**Solutions**:
1. Verify credentials are correct
2. Check environment variables are set
3. Clear browser cookies
4. Check for account lockout

#### Form Submission Errors

**Problem**: Content won't save

**Solutions**:
1. Check validation errors in form
2. Verify required fields are filled
3. Check network tab for API errors
4. Ensure proper permissions

#### Slow Performance

**Problem**: Admin panel is sluggish

**Solutions**:
1. Enable caching
2. Optimize database queries
3. Use pagination for large datasets
4. Enable lazy loading

### Debug Mode

```typescript
// Enable debug mode
const admin = new AdminPlugin({
  debug: true,
  logLevel: 'verbose',
  
  // Log specific events
  logging: {
    api: true,
    auth: true,
    errors: true,
    performance: true
  }
});
```

### Getting Help

- Check browser console for errors
- Enable debug mode for verbose logging
- Review server logs with `npx wrangler tail`
- Check [GitHub Issues](https://github.com/mediaflare/mediaflare/issues)
- Join [Discord Community](https://discord.gg/mediaflare)

## Best Practices

### Security

1. **Use strong passwords** - Enforce minimum requirements
2. **Enable HTTPS** - Always use SSL in production
3. **Regular backups** - Schedule automated backups
4. **Audit logs** - Track all admin actions
5. **IP whitelisting** - Restrict access to known IPs

### Performance

1. **Enable caching** - Cache API responses
2. **Use pagination** - Don't load all data at once
3. **Optimize images** - Compress and resize
4. **Lazy load** - Load components on demand
5. **Index database** - Add indexes for common queries

### User Experience

1. **Consistent naming** - Use clear, descriptive labels
2. **Helpful validation** - Provide clear error messages
3. **Keyboard shortcuts** - Support power users
4. **Mobile responsive** - Test on all devices
5. **Dark mode** - Support user preferences

## Next Steps

- [Configuration Guide](./CONFIGURATION.md) - Advanced configuration
- [Content Types Guide](./CONTENT_TYPES.md) - Define content schemas
- [Deployment Guide](./DEPLOYMENT.md) - Deploy to production
- [API Reference](./API_REFERENCE.md) - Complete API documentation