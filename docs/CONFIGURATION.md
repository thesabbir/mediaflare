# Configuration Guide

This guide covers all configuration options available in MediaFlare.

## Table of Contents

- [Basic Configuration](#basic-configuration)
- [Site Configuration](#site-configuration)
- [Content Types](#content-types)
- [Security Configuration](#security-configuration)
- [SEO Configuration](#seo-configuration)
- [Database Configuration](#database-configuration)
- [Environment Variables](#environment-variables)
- [Wrangler Configuration](#wrangler-configuration)

## Basic Configuration

MediaFlare applications are configured through the main app initialization:

```typescript
import { MediaFlare } from '@mediaflare/core';

const app = new MediaFlare({
  // Configuration options
});
```

## Site Configuration

Basic site metadata and settings:

```typescript
const app = new MediaFlare({
  site: {
    name: 'My News Site',           // Site name
    domain: 'example.com',          // Primary domain
    description: 'Latest news',     // Site description
  }
});
```

## Content Types

Define your content structure using field builders:

```typescript
import { field } from '@mediaflare/core';

const app = new MediaFlare({
  content: {
    article: {
      fields: {
        // Text fields
        title: field.text()
          .required()
          .min(10)
          .max(200)
          .build(),
        
        // Slug field (auto-generated from another field)
        slug: field.slug('title')
          .unique()
          .build(),
        
        // Markdown content
        content: field.markdown()
          .required()
          .build(),
        
        // Select from options
        category: field.select(['news', 'tech', 'sports'])
          .required()
          .build(),
        
        // Boolean field
        featured: field.boolean()
          .default(false)
          .build(),
        
        // Date/time field
        publishedAt: field.datetime()
          .default(() => new Date())
          .build(),
        
        // Number field
        viewCount: field.number()
          .default(0)
          .min(0)
          .build(),
        
        // JSON field for flexible data
        metadata: field.json()
          .build(),
        
        // Array field
        tags: field.array(field.text())
          .build(),
        
        // Relation to another content type
        author: field.relation('author')
          .required()
          .build()
      }
    },
    
    author: {
      fields: {
        name: field.text().required().build(),
        email: field.text().required().unique().build(),
        bio: field.markdown().build()
      }
    }
  }
});
```

### Field Validation Options

All field types support these validation methods:

- `.required()` - Field must have a value
- `.unique()` - Value must be unique across all records
- `.default(value)` - Default value if not provided
- `.validate(fn)` - Custom validation function

Type-specific validations:

**Text fields:**
- `.min(length)` - Minimum string length
- `.max(length)` - Maximum string length
- `.pattern(regex)` - Must match regex pattern

**Number fields:**
- `.min(value)` - Minimum value
- `.max(value)` - Maximum value
- `.integer()` - Must be an integer

**Array fields:**
- `.min(length)` - Minimum array length
- `.max(length)` - Maximum array length

## Security Configuration

### CORS (Cross-Origin Resource Sharing)

```typescript
const app = new MediaFlare({
  cors: {
    origins: ['https://app.example.com'],  // Allowed origins
    methods: ['GET', 'POST', 'PUT', 'DELETE'],  // Allowed methods
    headers: ['Content-Type', 'Authorization'],  // Allowed headers
    credentials: true,  // Allow credentials
    maxAge: 86400  // Preflight cache duration (seconds)
  }
});
```

### Rate Limiting

```typescript
const app = new MediaFlare({
  rateLimit: {
    global: {
      requests: 100,  // Max requests
      window: '1m'    // Time window (1m, 1h, 1d)
    },
    api: {
      requests: 50,
      window: '1m'
    }
  }
});
```

### Authentication Tokens

```typescript
// Add API tokens programmatically
app.addToken({
  id: 'api_key_123',
  name: 'Mobile App',
  permissions: ['read', 'create', 'update']
});

// Available permissions:
// - 'read' - Read content
// - 'create' - Create new content
// - 'update' - Update existing content
// - 'delete' - Delete content
// - '*' - All permissions (admin)
```

## SEO Configuration

```typescript
const app = new MediaFlare({
  seo: {
    siteName: 'My News Site',
    siteUrl: 'https://example.com',
    defaultTitle: 'Latest News',
    defaultDescription: 'Breaking news and updates',
    defaultImage: 'https://example.com/og-image.jpg',
    twitterHandle: '@mynewssite',
    facebookAppId: '123456789',
    language: 'en',
    locale: 'en_US',
    themeColor: '#000000',
    author: 'My News Team'
  }
});
```

## Audit Configuration

```typescript
const app = new MediaFlare({
  audit: {
    enabled: true,              // Enable audit logging
    retentionDays: 90,         // Keep logs for 90 days
    logLevel: 'info',          // Log level: debug, info, warn, error
    excludePaths: ['/health'], // Don't log these paths
    includeRequestBody: false, // Don't log request bodies
    includeResponseBody: false // Don't log response bodies
  }
});
```

## Admin Panel Configuration

```typescript
import { AdminPlugin } from '@mediaflare/admin';

const admin = new AdminPlugin({
  basePath: '/admin',        // Admin panel URL path
  auth: {
    username: 'admin',
    password: process.env.ADMIN_PASSWORD,
    sessionDuration: 3600,  // Session duration in seconds
  },
  itemsPerPage: 25,         // Pagination
  theme: 'light'            // 'light' or 'dark'
});

app.registerPlugin(admin);
```

## Environment Variables

MediaFlare uses environment variables for sensitive configuration:

### Local Development (.env file)

```env
# Admin credentials
ADMIN_PASSWORD=your_secure_password_here

# API tokens
API_TOKEN=your_api_token_here

# Environment
ENVIRONMENT=development

# Cloudflare resources (auto-populated by wrangler)
DB_DATABASE_ID=your_database_id
CACHE_NAMESPACE_ID=your_kv_namespace_id
MEDIA_BUCKET_NAME=your_r2_bucket_name

# Optional: External services
ANALYTICS_ID=your_analytics_id
SENTRY_DSN=your_sentry_dsn
```

### Production (Cloudflare Secrets)

Set secrets using Wrangler:

```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put API_TOKEN
```

## Wrangler Configuration

The `wrangler.toml` file configures Cloudflare Workers settings:

```toml
# Basic settings
name = "my-news-site"
main = "src/index.ts"
compatibility_date = "2024-01-01"
node_compat = true

# Account settings
account_id = "your_account_id"  # Optional
workers_dev = true

# Build settings
[build]
command = "npm run build"

# D1 Database binding
[[d1_databases]]
binding = "DB"
database_name = "mediaflare-db"
database_id = "your_database_id"

# KV Namespace for caching
[[kv_namespaces]]
binding = "CACHE"
id = "your_kv_namespace_id"

# R2 Bucket for media storage
[[r2_buckets]]
binding = "MEDIA"
bucket_name = "media"

# Environment-specific settings
[env.production]
name = "my-news-site-prod"
workers_dev = false

[env.staging]
name = "my-news-site-staging"
workers_dev = true

# Custom domains
[env.production.routes]
pattern = "example.com/*"
zone_name = "example.com"

# Cron triggers for scheduled tasks
[triggers]
crons = ["0 */6 * * *"]  # Every 6 hours
```

## TypeScript Configuration

MediaFlare projects use TypeScript. Recommended `tsconfig.json`:

```json
{
  "extends": "@mediaflare/tsconfig/base.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "lib": ["ES2022"],
    "jsx": "react-jsx",
    "jsxImportSource": "@mediaflare/core",
    "moduleResolution": "bundler",
    "types": ["@cloudflare/workers-types"],
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

## Package.json Scripts

Standard scripts for MediaFlare projects:

```json
{
  "scripts": {
    "dev": "wrangler dev",
    "build": "tsc",
    "deploy": "wrangler deploy",
    "deploy:staging": "wrangler deploy --env staging",
    "deploy:production": "wrangler deploy --env production",
    "tail": "wrangler tail",
    "typecheck": "tsc --noEmit",
    "clean": "rm -rf dist"
  }
}
```

## Configuration Best Practices

### 1. Environment-Specific Config

Use environment variables for values that change between environments:

```typescript
const app = new MediaFlare({
  site: {
    domain: process.env.SITE_DOMAIN || 'localhost:8787'
  }
});
```

### 2. Secrets Management

Never commit secrets to version control:

- Use `.env` for local development (add to `.gitignore`)
- Use Wrangler secrets for production
- Use environment-specific configurations

### 3. Content Type Organization

For large applications, organize content types in separate files:

```typescript
// content/article.ts
export const articleType = {
  fields: {
    // ... field definitions
  }
};

// app.tsx
import { articleType } from './content/article';

const app = new MediaFlare({
  content: {
    article: articleType
  }
});
```

### 4. Validation Functions

Create reusable validation functions:

```typescript
const emailValidator = (value: string) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) {
    throw new Error('Invalid email address');
  }
};

// Use in field definition
email: field.text()
  .required()
  .validate(emailValidator)
  .build()
```

## Configuration Loading Order

MediaFlare loads configuration in this order (later overrides earlier):

1. Default framework configuration
2. Application configuration (passed to `new MediaFlare()`)
3. Environment variables
4. Cloudflare Worker environment bindings

## Troubleshooting

### Configuration Not Loading

1. Check that environment variables are set correctly
2. Verify `wrangler.toml` syntax
3. Ensure Cloudflare resources are created and IDs are correct

### Type Errors

1. Update TypeScript to 5.0+
2. Install `@cloudflare/workers-types`
3. Check `tsconfig.json` settings

### Missing Bindings

If you get "DB is not defined" errors:

1. Create the D1 database: `npx wrangler d1 create db-name`
2. Add the binding to `wrangler.toml`
3. Restart the development server

## Next Steps

- [Content Types Guide](./CONTENT_TYPES.md) - Deep dive into content modeling
- [Deployment Guide](./DEPLOYMENT.md) - Deploy to production
- [API Reference](./API_REFERENCE.md) - Complete API documentation