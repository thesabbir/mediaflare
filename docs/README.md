# MediaFlare Documentation

Comprehensive documentation for MediaFlare - an edge-native web framework designed specifically for news and media sites, built on Cloudflare Workers.

## Documentation Index

### Getting Started
- **[Getting Started Guide](./GETTING_STARTED.md)** - Quick start guide to create your first MediaFlare application
- **[Configuration Guide](./CONFIGURATION.md)** - Complete configuration reference
- **[Content Types Guide](./CONTENT_TYPES.md)** - Deep dive into content modeling and field types

### Development & Deployment
- **[Deployment Guide](./DEPLOYMENT.md)** - Production deployment strategies and best practices
- **[Admin Panel Guide](./ADMIN_PANEL.md)** - Managing content with the auto-generated admin interface

### API Reference (Coming Soon)
- **API Reference** - Complete API documentation
- **Plugin Development** - Create custom plugins
- **Migration Guide** - Migrate from other platforms

## Framework Overview

MediaFlare is an edge-native web framework that makes it incredibly easy to build and deploy news and media sites on Cloudflare Workers.

### Key Features

- 🚀 **Zero Database Management** - Define content types, framework handles storage
- ⚡ **Edge-First Architecture** - Runs entirely on Cloudflare Workers
- 📦 **Auto-Generated APIs** - REST endpoints created from content definitions
- 🎨 **Built-in Rendering** - Server-side rendering with streaming HTML
- 💾 **Multi-Layer Caching** - D1 + KV + CDN caching strategy
- 🔍 **Full-Text Search** - Built-in search across all content
- 🛠️ **Admin Panel** - Auto-generated content management interface
- 🔒 **Security Built-in** - CORS, rate limiting, authentication
- 📊 **Analytics Ready** - Track metrics and performance
- 🌍 **SEO Optimized** - Meta tags, sitemaps, structured data

## Quick Example

```typescript
import { MediaFlare, field } from '@mediaflare/core';

const app = new MediaFlare({
  site: {
    name: 'My News Site',
    domain: 'mynews.com'
  }
});

// Define content types - no database setup needed!
app.content({
  article: {
    fields: {
      title: field.text().required().max(200).build(),
      slug: field.slug('title').unique().build(),
      content: field.markdown().required().build(),
      author: field.relation('author').required().build(),
      category: field.select(['tech', 'news', 'sports']).build(),
      published: field.boolean().default(false).build(),
      publishedAt: field.datetime().build()
    }
  }
});

// Pages are automatically generated from content types
// Admin panel available at /admin
// REST API available at /api/articles

export default app.export();
```

## Architecture

MediaFlare uses a modular architecture with these core packages:

### Core Packages

- **[@mediaflare/core](../packages/core)** - Core framework and orchestration
- **[@mediaflare/content](../packages/content)** - Content management and storage
- **[@mediaflare/router](../packages/router)** - Routing and request handling
- **[@mediaflare/renderer](../packages/renderer)** - Server-side rendering engine
- **[@mediaflare/admin](../packages/admin)** - Admin panel interface

### Supporting Packages

- **[@mediaflare/security](../packages/security)** - Authentication, authorization, CORS
- **[@mediaflare/seo](../packages/seo)** - SEO optimization and meta tags
- **[@mediaflare/monitoring](../packages/monitoring)** - Analytics and performance tracking
- **[@mediaflare/dev](../packages/dev)** - Development utilities

### CLI Tool

- **[create-mediaflare](../packages/create-mediaflare)** - Project scaffolding CLI

## Getting Help

### Resources

- **GitHub Issues**: [Report bugs or request features](https://github.com/mediaflare/mediaflare/issues)
- **Discord Community**: [Join our Discord](https://discord.gg/mediaflare)
- **Stack Overflow**: Tag questions with `mediaflare`
- **Twitter**: [@mediaflare](https://twitter.com/mediaflare)

### Contributing

We welcome contributions! Please see our [Contributing Guide](../CONTRIBUTING.md) for details.

### Support

- **Community Support**: GitHub Discussions and Discord
- **Priority Support**: Available for enterprise customers
- **Professional Services**: Custom development and consulting

## Roadmap

### Current Focus (v0.1)
- ✅ Core framework implementation
- ✅ Content management system
- ✅ Auto-generated admin panel
- ✅ Basic SEO features
- ✅ Documentation

### Next Release (v0.2)
- [ ] Plugin system
- [ ] GraphQL API generation
- [ ] Advanced caching strategies
- [ ] Media optimization
- [ ] Workflow management

### Future (v1.0)
- [ ] Real-time updates with Durable Objects
- [ ] A/B testing framework
- [ ] Advanced analytics
- [ ] Multi-language support
- [ ] Enterprise features

## License

MIT - See [LICENSE](../LICENSE) for details

---

**MediaFlare** - Build better media sites, faster.