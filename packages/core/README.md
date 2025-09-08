# @mediaflare/core

> Core orchestration package for MediaFlare framework

## Overview

The core package is the main entry point that orchestrates all MediaFlare components, provides configuration management, and re-exports functionality from other packages.

## Installation

```bash
npm install @mediaflare/core
```

## What's Included

This package:
- Provides the main `MediaFlare` class for application setup
- Manages configuration across the framework  
- Re-exports all functionality from other MediaFlare packages
- Sets up API endpoints and routing

## Basic Usage

```typescript
import { MediaFlare, field } from '@mediaflare/core';

const app = new MediaFlare({
  site: {
    name: 'My Site',
    domain: 'example.com'
  },
  content: {
    article: {
      fields: {
        title: field.text().required().build(),
        content: field.markdown().build()
      }
    }
  }
});

export default app.export();
```

## Configuration

The `MediaFlare` constructor accepts a configuration object:

```typescript
interface MediaFlareConfig {
  site?: {
    name?: string;
    domain?: string;
    description?: string;
  };
  content?: Record<string, ContentTypeDefinition>;
  cors?: CORSOptions;
  rateLimit?: RateLimitConfig;
  seo?: SEOConfig;
  audit?: AuditConfig;
}
```

## Available Methods

- `app.page(path, handler)` - Register a custom route
- `app.pages(modules)` - Register file-based routing modules  
- `app.query(filter, options)` - Execute MongoDB-style queries
- `app.aggregate(pipeline)` - Execute aggregation pipeline
- `app.addToken(token)` - Add authentication token
- `app.export()` - Export Cloudflare Worker handler

## Actual Endpoints

The framework automatically sets up these endpoints:

- `POST /api` - Unified content API
- `POST /api/tokens` - Token management (admin only)
- `GET /health` - Basic health check
- `GET /health/detailed` - Detailed health status
- `GET /health/liveness` - Liveness probe
- `GET /health/readiness` - Readiness probe  
- `GET /status` - Service status
- `GET /sitemap.xml` - Auto-generated sitemap
- `GET /robots.txt` - Robots configuration
- `POST /api/schedule` - Schedule content operations
- `GET /api/audit/events` - Audit log events (admin only)

## Re-exported Packages

This package re-exports functionality from:

- `@mediaflare/content` - Content management and queries
- `@mediaflare/router` - Routing engine
- `@mediaflare/renderer` - JSX rendering  
- `@mediaflare/security` - Auth, CORS, rate limiting
- `@mediaflare/monitoring` - Health checks and audit logging
- `@mediaflare/seo` - SEO utilities
- `@mediaflare/dev` - Development tools

## License

MIT