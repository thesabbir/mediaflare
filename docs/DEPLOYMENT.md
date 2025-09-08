# Deployment Guide

This guide covers deploying MediaFlare applications to production on Cloudflare Workers.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Database Setup](#database-setup)
- [Build Process](#build-process)
- [Deployment Strategies](#deployment-strategies)
- [Custom Domains](#custom-domains)
- [Monitoring & Logging](#monitoring--logging)
- [Performance Optimization](#performance-optimization)
- [Troubleshooting](#troubleshooting)

## Prerequisites

Before deploying, ensure you have:

1. **Cloudflare Account** with Workers enabled
2. **Wrangler CLI** installed and authenticated
3. **Production resources** created (D1 database, KV namespace, R2 bucket)
4. **Environment variables** configured
5. **Domain** (optional) for custom domain setup

## Environment Setup

### 1. Install Wrangler CLI

```bash
npm install -g wrangler
# or
pnpm add -g wrangler
```

### 2. Authenticate with Cloudflare

```bash
npx wrangler login
```

### 3. Verify Authentication

```bash
npx wrangler whoami
```

## Database Setup

### Create Production Database

```bash
# Create D1 database
npx wrangler d1 create mediaflare-prod

# Output will show:
# ✅ Successfully created DB 'mediaflare-prod' in region REGION
# Created your new D1 database.
# [[d1_databases]]
# binding = "DB"
# database_name = "mediaflare-prod"
# database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

### Run Migrations

```bash
# Apply schema to production database
npx wrangler d1 execute mediaflare-prod --file=./schema.sql

# Verify tables were created
npx wrangler d1 execute mediaflare-prod --command="SELECT name FROM sqlite_master WHERE type='table'"
```

### Create KV Namespace

```bash
# Create KV namespace for caching
npx wrangler kv:namespace create "cache" --preview

# Output:
# ✅ Add the following to your configuration file in your kv_namespaces array:
# [[kv_namespaces]]
# binding = "CACHE"
# id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

### Create R2 Bucket

```bash
# Create R2 bucket for media storage
npx wrangler r2 bucket create media-prod

# List buckets to verify
npx wrangler r2 bucket list
```

## Build Process

### 1. TypeScript Compilation

```bash
# Type check your code
npm run typecheck

# Build the application
npm run build
```

### 2. Bundle Optimization

MediaFlare automatically optimizes bundles for Cloudflare Workers:

- Tree shaking removes unused code
- Minification reduces bundle size
- Code splitting for optimal loading

### 3. Environment-Specific Builds

```json
// package.json
{
  "scripts": {
    "build": "tsc",
    "build:prod": "NODE_ENV=production tsc",
    "build:staging": "NODE_ENV=staging tsc"
  }
}
```

## Deployment Strategies

### Direct Deployment

Simplest approach for small teams:

```bash
# Deploy to production
npx wrangler deploy

# Deploy to staging environment
npx wrangler deploy --env staging
```

### CI/CD Pipeline

#### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Cloudflare Workers

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Type check
        run: npm run typecheck
        
      - name: Build
        run: npm run build
        
      - name: Deploy to staging
        if: github.ref != 'refs/heads/main'
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CF_API_TOKEN }}
          environment: staging
          
      - name: Deploy to production
        if: github.ref == 'refs/heads/main'
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CF_API_TOKEN }}
          environment: production
```

#### GitLab CI

```yaml
# .gitlab-ci.yml
stages:
  - build
  - deploy

build:
  stage: build
  script:
    - npm ci
    - npm run typecheck
    - npm run build
  artifacts:
    paths:
      - dist/

deploy_staging:
  stage: deploy
  script:
    - npx wrangler deploy --env staging
  environment:
    name: staging
  except:
    - main

deploy_production:
  stage: deploy
  script:
    - npx wrangler deploy --env production
  environment:
    name: production
  only:
    - main
```

### Blue-Green Deployment

Deploy to a new worker and switch traffic:

```bash
# Deploy to green environment
npx wrangler deploy --env green

# Test green environment
curl https://my-app-green.workers.dev/health

# Switch traffic in Cloudflare dashboard
# Workers & Pages > Your Worker > Versions > Promote
```

### Gradual Rollout

Use Cloudflare's percentage-based routing:

```toml
# wrangler.toml
[env.production.routes]
pattern = "example.com/*"
zone_name = "example.com"

[env.canary.routes]
pattern = "example.com/*"
zone_name = "example.com"
percentage = 10  # 10% of traffic to canary
```

## Environment Variables

### Setting Secrets

```bash
# Set production secrets
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put API_KEY
npx wrangler secret put JWT_SECRET

# List secrets (names only, not values)
npx wrangler secret list
```

### Environment-Specific Variables

```toml
# wrangler.toml
[vars]
ENVIRONMENT = "development"
LOG_LEVEL = "debug"

[env.staging.vars]
ENVIRONMENT = "staging"
LOG_LEVEL = "info"

[env.production.vars]
ENVIRONMENT = "production"
LOG_LEVEL = "error"
```

## Custom Domains

### 1. Add Domain to Cloudflare

First, add your domain to Cloudflare:

1. Log into Cloudflare Dashboard
2. Add Site > Enter your domain
3. Update nameservers at your registrar

### 2. Configure Worker Route

```toml
# wrangler.toml
[env.production.routes]
pattern = "example.com/*"
zone_name = "example.com"

# Multiple domains
[[env.production.routes]]
pattern = "example.com/*"
zone_name = "example.com"

[[env.production.routes]]
pattern = "www.example.com/*"
zone_name = "example.com"
```

### 3. SSL/TLS Configuration

Cloudflare automatically provides SSL certificates. Configure in dashboard:

1. SSL/TLS > Overview
2. Select "Full (strict)" for maximum security
3. Enable "Always Use HTTPS"

### 4. Page Rules (Optional)

```bash
# Redirect www to non-www
Page Rule: www.example.com/*
Forwarding URL: 301 - https://example.com/$1
```

## Monitoring & Logging

### Real-time Logs

```bash
# Stream live logs
npx wrangler tail

# Filter logs
npx wrangler tail --format json | jq '.outcome'

# Save logs to file
npx wrangler tail > logs.txt
```

### Analytics

View in Cloudflare Dashboard:

1. Workers & Pages > Your Worker
2. Analytics tab
3. Metrics available:
   - Requests per second
   - CPU time
   - Duration
   - Errors
   - Subrequests

### Custom Logging

```typescript
// Structured logging
const log = {
  info: (message: string, data?: any) => {
    console.log(JSON.stringify({ 
      level: 'info', 
      message, 
      data,
      timestamp: new Date().toISOString()
    }));
  },
  error: (message: string, error?: any) => {
    console.error(JSON.stringify({ 
      level: 'error', 
      message, 
      error: error?.message,
      stack: error?.stack,
      timestamp: new Date().toISOString()
    }));
  }
};
```

### Error Tracking

Integrate with error tracking services:

```typescript
// Sentry integration
import * as Sentry from '@sentry/cloudflare';

Sentry.init({
  dsn: env.SENTRY_DSN,
  environment: env.ENVIRONMENT,
  tracesSampleRate: 0.1
});

// Wrap handler
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return Sentry.withSentry(env, ctx, async () => {
      return app.handle(request, env, ctx);
    });
  }
};
```

## Performance Optimization

### 1. Caching Strategy

```typescript
// Cache static assets
const cacheControl = {
  'text/html': 'public, max-age=3600',
  'text/css': 'public, max-age=86400',
  'application/javascript': 'public, max-age=86400',
  'image/*': 'public, max-age=604800'
};

// KV caching for dynamic content
const cached = await env.CACHE.get(key);
if (cached) {
  return new Response(cached, {
    headers: { 'X-Cache': 'HIT' }
  });
}
```

### 2. Database Optimization

```sql
-- Create indexes for common queries
CREATE INDEX idx_articles_published ON articles(published, published_at);
CREATE INDEX idx_articles_slug ON articles(slug);
CREATE INDEX idx_articles_category ON articles(category);

-- Analyze query performance
EXPLAIN QUERY PLAN SELECT * FROM articles WHERE category = 'tech';
```

### 3. Bundle Size

```bash
# Analyze bundle size
npx wrangler deploy --dry-run --outdir dist
ls -lh dist/

# Tips for reducing size:
# - Remove unused dependencies
# - Use dynamic imports for large libraries
# - Enable minification in wrangler.toml
```

### 4. Edge Caching

```typescript
// Use Cloudflare's edge cache
const response = await fetch(request, {
  cf: {
    cacheTtl: 300,
    cacheEverything: true,
    cacheKey: customKey
  }
});
```

## Rollback Strategy

### Quick Rollback

```bash
# List deployments
npx wrangler deployments list

# Rollback to previous version
npx wrangler rollback [deployment-id]
```

### Version Management

```toml
# wrangler.toml
[version]
tag = "v1.2.3"  # Tag each deployment
```

## Health Checks

### Implement Health Endpoint

```typescript
// pages/api/health.ts
export async function GET({ env }) {
  const checks = {
    database: false,
    cache: false,
    storage: false
  };
  
  try {
    // Check database
    await env.DB.prepare('SELECT 1').first();
    checks.database = true;
    
    // Check KV
    await env.CACHE.get('health-check');
    checks.cache = true;
    
    // Check R2
    await env.MEDIA.head('health-check');
    checks.storage = true;
  } catch (error) {
    // Log error
  }
  
  const healthy = Object.values(checks).every(v => v);
  
  return Response.json({
    status: healthy ? 'healthy' : 'degraded',
    checks,
    timestamp: new Date().toISOString()
  }, {
    status: healthy ? 200 : 503
  });
}
```

### External Monitoring

Set up monitoring with services like:

- **Pingdom** - Uptime monitoring
- **New Relic** - Application performance
- **Datadog** - Infrastructure monitoring
- **Better Uptime** - Status pages

## Security Best Practices

### 1. Secrets Management

```bash
# Never commit secrets
echo ".env" >> .gitignore
echo "wrangler.toml" >> .gitignore

# Use different secrets per environment
npx wrangler secret put API_KEY --env production
npx wrangler secret put API_KEY --env staging
```

### 2. Rate Limiting

```typescript
const rateLimit = {
  global: { requests: 100, window: '1m' },
  api: { requests: 50, window: '1m' }
};
```

### 3. Security Headers

```typescript
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'"
};
```

## Troubleshooting

### Common Issues

#### Script exceeded CPU limits

**Problem**: Worker exceeds 10ms CPU time limit

**Solution**:
- Optimize database queries
- Use caching more aggressively
- Move heavy computation to background tasks

#### Memory limit exceeded

**Problem**: Worker uses more than 128MB memory

**Solution**:
- Stream large responses instead of buffering
- Reduce in-memory caching
- Use KV for storage instead of memory

#### Deployment fails

**Problem**: Wrangler deployment errors

**Solutions**:
```bash
# Clear cache and retry
rm -rf node_modules .wrangler
npm install
npx wrangler deploy

# Check syntax errors
npm run typecheck

# Verify bindings in wrangler.toml
npx wrangler config
```

#### Database connection issues

**Problem**: D1 database not accessible

**Solution**:
```bash
# Verify database exists
npx wrangler d1 list

# Check binding configuration
grep "d1_databases" wrangler.toml

# Test connection
npx wrangler d1 execute YOUR_DB --command="SELECT 1"
```

### Debug Mode

Enable verbose logging:

```toml
# wrangler.toml
[env.development]
compatibility_flags = ["nodejs_compat"]

[env.development.vars]
DEBUG = "true"
LOG_LEVEL = "debug"
```

### Support Resources

- **Cloudflare Discord**: Real-time community help
- **Workers Forum**: https://community.cloudflare.com/c/workers
- **Status Page**: https://www.cloudflarestatus.com/
- **Documentation**: https://developers.cloudflare.com/workers/

## Cost Optimization

### Monitor Usage

```bash
# Check current usage
Cloudflare Dashboard > Workers & Pages > Your Worker > Analytics
```

### Optimization Tips

1. **Use KV for caching** - Reduce database reads
2. **Batch operations** - Combine multiple requests
3. **Optimize images** - Use Cloudflare Images API
4. **Enable compression** - Reduce bandwidth usage
5. **Set appropriate cache headers** - Reduce repeat requests

## Next Steps

After deployment:

1. Set up monitoring and alerts
2. Configure backup strategies
3. Implement CI/CD pipeline
4. Document deployment procedures
5. Create runbooks for common issues
6. Schedule regular security audits

## Additional Resources

- [Admin Panel Guide](./ADMIN_PANEL.md) - Managing content in production
- [Configuration Guide](./CONFIGURATION.md) - Production configuration
- [API Reference](./API_REFERENCE.md) - API documentation