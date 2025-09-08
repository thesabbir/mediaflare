# create-mediaflare

> CLI tool for scaffolding MediaFlare projects with templates

## Overview

The create-mediaflare package provides a command-line interface for quickly bootstrapping new MediaFlare projects with pre-configured templates for different use cases.

## Installation

You don't need to install this package. Use it directly with npx:

```bash
npx create-mediaflare@latest my-app
```

## Quick Start

### Interactive Mode

```bash
npx create-mediaflare@latest
```

Follow the prompts to:
1. Enter project name
2. Choose a template
3. Select additional features
4. Configure deployment options

### Direct Creation

```bash
# With template selection
npx create-mediaflare@latest my-news-site --template news-site

# With all options
npx create-mediaflare@latest my-blog \
  --template blog \
  --typescript \
  --git \
  --install
```

## Templates

### news-site

Full-featured news website with categories, authors, and rich media support.

**Features:**
- Multiple content types (articles, authors, categories)
- Homepage with featured articles
- Category pages with filtering
- Author profiles
- SEO optimized
- RSS feeds
- Search functionality
- Admin interface

```bash
npx create-mediaflare@latest my-news --template news-site
```

### blog

Simple blog with posts and pages.

**Features:**
- Blog posts with tags
- Static pages
- Archive page
- Tag cloud
- Comments support
- RSS feed
- Admin interface

```bash
npx create-mediaflare@latest my-blog --template blog
```

### minimal

Basic setup for custom development.

**Features:**
- Core MediaFlare setup
- Single content type
- Basic routing
- Minimal styling
- Health check API

```bash
npx create-mediaflare@latest my-app --template minimal
```

## CLI Options

```bash
npx create-mediaflare [project-name] [options]
```

### Options

| Option | Description | Default |
|--------|-------------|---------|
| `--template, -t` | Template to use (`news-site`, `blog`, `minimal`) | Prompts |
| `--typescript, --ts` | Use TypeScript | `true` |
| `--javascript, --js` | Use JavaScript | `false` |
| `--git` | Initialize git repository | `true` |
| `--install, -i` | Install dependencies | `true` |
| `--pm <manager>` | Package manager (`npm`, `yarn`, `pnpm`) | Auto-detect |

## Project Structure

After creation, your project will have this structure:

```
my-app/
├── src/
│   ├── app.tsx           # Main application file
│   ├── pages/            # File-based routing
│   │   ├── index.tsx     # Homepage
│   │   └── [...slug].tsx # Dynamic routes
│   ├── components/       # Reusable components
│   └── types/           # TypeScript definitions
├── public/              # Static assets
├── wrangler.toml        # Cloudflare config
├── package.json         # Dependencies
├── tsconfig.json        # TypeScript config
└── README.md           # Project documentation
```

## Post-Creation Steps

After creating your project:

### 1. Install Dependencies

```bash
cd my-app
npm install  # If not auto-installed
```

### 2. Configure Cloudflare

```bash
# Create D1 database
npx wrangler d1 create my-app-db

# Create KV namespace
npx wrangler kv:namespace create cache

# Create R2 bucket
npx wrangler r2 bucket create media
```

### 3. Update Configuration

Edit `wrangler.toml` with your resource IDs:

```toml
[[d1_databases]]
binding = "DB"
database_name = "my-app-db"
database_id = "your-database-id"

[[kv_namespaces]]
binding = "CACHE"
id = "your-kv-namespace-id"

[[r2_buckets]]
binding = "MEDIA"
bucket_name = "media"
```

### 4. Start Development

```bash
npm run dev
```

The development server will run on `http://localhost:8787`

### 5. Deploy

```bash
npm run deploy
```

## Features by Template

| Feature | news-site | blog | minimal |
|---------|-----------|------|---------|
| TypeScript | ✅ | ✅ | ✅ |
| Admin Panel | ✅ | ✅ | ❌ |
| Multiple Content Types | ✅ | ✅ | ❌ |
| File-based Routing | ✅ | ✅ | ✅ |
| SEO Optimization | ✅ | ✅ | ⚡ |
| RSS Feeds | ✅ | ✅ | ❌ |
| Search | ✅ | ⚡ | ❌ |
| Media Management | ✅ | ✅ | ❌ |

✅ = Included, ⚡ = Optional, ❌ = Not included

## License

MIT