# THIS IS A WORK IN PROGRESS

This is a proof of concept for a MediaFlare framework. It is not ready for production.

# MediaFlare

<div align="center">
  <h3>Edge-Native Web Framework for News & Media Sites</h3>
  <p>Built on Cloudflare Workers • MongoDB-style queries • File-based routing • Professional admin interface</p>
  
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
  [![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-orange)](https://workers.cloudflare.com/)
  [![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
</div>

## 🚀 Features

### Core Framework

- **Zero Database Setup** - Define content types, framework handles storage
- **MongoDB-style Queries** - Familiar query syntax with aggregation pipelines
- **File-based Routing** - Automatic route generation from file structure
- **Edge-First Architecture** - Optimized for Cloudflare Workers global deployment
- **Professional Admin Panel** - Auto-generated admin interface with content management
- **Built-in SEO** - Automatic meta tags, structured data, and sitemap generation
- **Type-Safe Content** - Field builder DSL with TypeScript support
- **Multi-layer Caching** - D1 + KV + CDN caching strategies

### Will be ready for production in Q2 2026

- 🔐 **Authentication & Authorization** - OAuth and Token-based with role permissions
- ⚡ **Rate Limiting** - Configurable limits per endpoint
- 📊 **Health Monitoring** - Comprehensive health checks for all components
- 📝 **Audit Logging** - Complete activity tracking for compliance
- 🛡️ **CORS Support** - Configurable cross-origin policies
- 📅 **Content Scheduling** - Publish/unpublish at specific times
- 🎨 **CSS-in-JS** - UnoCSS integration for optimized styling
- 🔍 **Search** - Built-in search across content
- 🌍 **Multi-tenant** - Support for multiple tenants
- 📦 **Plugin System** - Extendable with plugins
- 📦 **Theme System** - Extendable with themes
- 📦 **Widget System** - Extendable with widgets
- 📦 **Webhooks** - Support for webhooks
- 🖼️ **Image Optimization** - Built-in image optimization
- 🔄 **AI Assist** - AI-powered content assistance
- 🔄 **Personalization** - Personalized content recommendations
- 🔄 **CDN** - Built-in CDN support
- 🔴 **Live Content Updates** - Push article changes to readers in real-time
- 👥 **Collaboration System** - Multiple editors working on same content
- 👁️ **Presence Indicators** - Show who's online/editing
- 💬 **Comment Streaming** - Real-time comment updates

## 📦 Installation

### Create a New Project

```bash
npx create-mediaflare@latest my-site
cd my-site
npm install
```

### Choose a Template

- **news-site** - Full-featured news website with categories and authors
- **blog** - Simple blog with posts and pages
- **minimal** - Basic setup for custom development

## 🎯 Quick Start

### 1. Define Your Content

```typescript
import { MediaFlare, field } from "@mediaflare/core";

const app = new MediaFlare({
  site: {
    name: "TechNews",
    domain: "technews.com",
  },
  content: {
    article: {
      fields: {
        title: field.text().required().max(200).build(),
        slug: field.slug("title").build(),
        content: field.markdown().required().build(),
        author: field.relation("author").required().build(),
        category: field.select(["tech", "science", "business"]).build(),
        featured_image: field.image().build(),
        published_at: field.datetime().build(),
        featured: field.boolean().default(false).build(),
      },
    },
  },
});
```

### 2. Create Pages with File-based Routing

```typescript
// pages/index.tsx
export default {
  async loader({ content }) {
    const articles = await content.article
      .find({
        featured: true,
      })
      .limit(10);
    return { articles };
  },

  component({ data }) {
    return (
      <Layout>
        <h1>Featured Articles</h1>
        {data.articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </Layout>
    );
  },

  meta({ data }) {
    return {
      title: "TechNews - Latest Technology News",
      description: "Stay updated with the latest in technology",
    };
  },
};
```

### 3. Query Your Content

```typescript
// MongoDB-style queries with MQL
const articles = await content.article
  .find({
    category: "tech",
    published_at: { $lte: new Date() },
    $or: [{ featured: true }, { views: { $gte: 1000 } }],
  })
  .sort({ published_at: -1 })
  .limit(20);

// Aggregation pipelines
const stats = await content.article.aggregate([
  { $match: { category: "tech" } },
  {
    $group: {
      _id: "$author",
      count: { $sum: 1 },
      avgViews: { $avg: "$views" },
    },
  },
  { $sort: { count: -1 } },
]);
```

### 4. Deploy to Cloudflare

```bash
# Setup Cloudflare resources
npx wrangler d1 create mediaflare-db
npx wrangler kv:namespace create cache
npx wrangler r2 bucket create media

# Deploy
npm run deploy
```

## 📚 Documentation

| Document                                         | Description                       |
| ------------------------------------------------ | --------------------------------- |
| [Getting Started](docs/GETTING_STARTED.md)       | Quick setup guide and first steps |
| [API Reference](docs/API_REFERENCE.md)           | Complete API documentation        |
| [Architecture](docs/ARCHITECTURE.md)             | System design and components      |
| [File-based Routing](docs/FILE_BASED_ROUTING.md) | Routing system guide              |
| [Content Types](docs/CONTENT_TYPES.md)           | Defining and using content types  |
| [Admin Panel](docs/ADMIN_PANEL.md)               | Admin interface features          |
| [Deployment](docs/DEPLOYMENT.md)                 | Production deployment guide       |
| [Configuration](docs/CONFIGURATION.md)           | All configuration options         |

## 🏗️ Project Structure

```
mediaflare/
├── packages/
│   ├── core/              # Core framework
│   │   ├── src/
│   │   │   ├── mediaflare.ts    # Main class
│   │   │   ├── content.ts       # Content management
│   │   │   ├── router.ts        # Routing engine
│   │   │   ├── mql.ts          # Query language
│   │   │   └── ...
│   │   └── package.json
│   │
│   ├── admin/             # Admin panel
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── components/
│   │   │   └── styles/
│   │   └── package.json
│   │
│   └── create-mediaflare/ # CLI tool
│       ├── src/
│       ├── templates/
│       └── package.json
│
├── example/               # Example implementation
├── docs/                  # Documentation
└── package.json          # Workspace root
```

## 💡 Use Cases

MediaFlare is perfect for:

- 📰 **News Websites** - High-traffic news sites with real-time updates
- 📝 **Blogs & Magazines** - Content-heavy sites with rich media
- 📚 **Documentation Sites** - Technical documentation with search
- 🛍️ **Content Commerce** - Product catalogs with editorial content

## 🛠️ Development

### Prerequisites

- Node.js 18+
- pnpm or npm
- Cloudflare account (free tier works)

### Local Development

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Start development server
pnpm dev

# Run type checking
pnpm type-check
```

### Testing

```bash
# Run tests
pnpm test

# Run with coverage
pnpm test:coverage
```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Roadmap

- [ ] GraphQL API generation
- [ ] Real-time updates with Durable Objects
- [ ] Plugin marketplace
- [ ] Visual page builder
- [ ] A/B testing framework
- [ ] Advanced analytics
- [ ] Multi-tenant support
- [ ] Content versioning

## 📄 License

MIT © MediaFlare Contributors

## 🙏 Acknowledgments

Built with:

- [Cloudflare Workers](https://workers.cloudflare.com/)
- [TypeScript](https://www.typescriptlang.org/)
- [Mingo](https://github.com/kofrasa/mingo) - MongoDB query engine
- [UnoCSS](https://unocss.dev/) - Atomic CSS engine

---

<div align="center">
  <p>Made with ❤️ for the modern web</p>
  <p>
    <a href="https://github.com/mediaflare/mediaflare">GitHub</a> •
    <a href="https://mediaflare.dev">Website</a> •
    <a href="https://discord.gg/mediaflare">Discord</a>
  </p>
</div>
