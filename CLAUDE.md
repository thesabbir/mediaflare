# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MediaFlare is an edge-native web framework for news and media sites built on Cloudflare Workers. It provides a complete content management system with MongoDB-style queries, file-based routing, and an auto-generated admin interface.

## Development Commands

### Core Commands
```bash
# Install dependencies (uses pnpm)
pnpm install

# Development - runs all packages in watch mode
pnpm dev

# Build all packages
pnpm build

# Type checking
pnpm typecheck

# Run tests
pnpm test

# Linting
pnpm lint

# Clean build artifacts
pnpm clean
```

### Cloudflare Deployment
```bash
# Create Cloudflare resources
npx wrangler d1 create mediaflare-db
npx wrangler kv:namespace create cache
npx wrangler r2 bucket create media

# Deploy to Cloudflare Workers
npm run deploy
```

### Package-specific Commands
Each package in the monorepo has its own scripts defined in its package.json:
- `build`: Compile TypeScript
- `dev`: Watch mode compilation
- `clean`: Remove dist folder
- `typecheck`: Type checking without emit

## Architecture

### Monorepo Structure
This is a pnpm workspace monorepo using Turbo for orchestration. The main packages are:

- **@mediaflare/core**: Main framework class and orchestration
  - Integrates all other packages
  - Handles request routing and middleware
  - Manages configuration

- **@mediaflare/content**: Content management system
  - Field builders and schema definition
  - Database operations with D1

- **@mediaflare/router**: Routing engine
  - File-based routing support
  - Dynamic route parameters
  - Layout system

- **@mediaflare/renderer**: JSX rendering and SEO
  - Server-side rendering
  - Meta tag management
  - CSS-in-JS with UnoCSS

- **@mediaflare/security**: Authentication, authorization, CORS, rate limiting
  - Token-based auth with ACL
  - Configurable CORS policies
  - Rate limiting per endpoint

- **@mediaflare/monitoring**: Health checks, audit logging, error handling, content scheduling
  - Comprehensive health monitoring
  - Audit trail for compliance
  - Job scheduling system

- **@mediaflare/seo**: SEO utilities and optimizations

- **@mediaflare/dev**: Development utilities

- **@mediaflare/admin**: Admin panel UI

- **@mediaflare/create-mediaflare**: CLI tool for project scaffolding
  - Templates: news-site, blog, minimal

### Core Dependencies
- **Hono**: Lightweight web framework for routing
- **Cloudflare Workers Types**: TypeScript definitions for Workers runtime
- **UnoCSS**: Atomic CSS engine for styling
- **TypeScript 5.9**: Type safety throughout

### Key Architectural Patterns

1. **MongoDB-style Query Language (MQL)**
   - Queries are executed through the MQL class in @mediaflare/content
   - Supports find, aggregate, and complex queries
   - Example: `content.article.find({ category: "tech" }).limit(10)`

2. **File-based Routing**
   - Pages in `pages/` directory automatically become routes
   - Dynamic routes with `[param]` syntax
   - Layout support with `_layout.tsx` files

3. **Content Type Definition**
   - Content types defined using field builder DSL
   - Automatic validation and type generation
   - Migration handled automatically

4. **Plugin System**
   - Plugins can register routes via `generateRoutes` method
   - Access to router, auth, and content APIs

5. **Multi-layer Caching**
   - D1 for persistent storage
   - KV for edge caching
   - CDN for static assets

6. **API Structure**
   - Unified `/api` endpoint with operation-based routing
   - Token-based authentication with permissions
   - Health check endpoints at `/health/*`
   - SEO endpoints: `/sitemap.xml`, `/robots.txt`

### Environment Variables
The framework expects these Cloudflare bindings:
- `DB`: D1 database instance
- `CACHE`: KV namespace for caching
- `MEDIA`: R2 bucket for media storage
- `ENVIRONMENT`: Environment name (development/production)

### Request Flow
1. Request enters through `MediaFlare.fetch()`
2. Configuration and middleware setup (CORS, rate limiting)
3. Router attempts to match routes
4. If matched, execute handler with Content API access
5. Render response with SEO metadata
6. Error handling and audit logging throughout

### Testing Approach
The project uses Turbo to run tests across all packages. Test files should be colocated with source files using `.test.ts` or `.spec.ts` extensions.