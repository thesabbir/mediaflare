# Getting Started with MediaFlare

Welcome to MediaFlare! This guide will help you create your first edge-native media site in minutes.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** installed
- **npm** or **pnpm** package manager
- **Cloudflare account** (free tier works)
- Basic knowledge of JavaScript/TypeScript and React/JSX

## Quick Start

### 1. Create a New Project

```bash
npx create-mediaflare@latest my-news-site
cd my-news-site
```

You'll be prompted to:
- Choose a template (news-site, blog, or minimal)
- Enter your site name
- Configure Cloudflare resources (optional)

### 2. Install Dependencies

```bash
npm install
# or
pnpm install
```

### 3. Set Up Cloudflare Resources

Create the required Cloudflare resources:

```bash
# Create D1 database
npx wrangler d1 create mediaflare-db

# Create KV namespace for caching
npx wrangler kv:namespace create cache

# Create R2 bucket for media storage (optional)
npx wrangler r2 bucket create media
```

### 4. Configure Environment

Update `wrangler.toml` with the IDs from the previous commands:

```toml
name = "my-news-site"
main = "src/index.ts"
compatibility_date = "2024-01-01"

[[d1_databases]]
binding = "DB"
database_name = "mediaflare-db"
database_id = "YOUR_DATABASE_ID"

[[kv_namespaces]]
binding = "KV"
id = "YOUR_KV_ID"

[[r2_buckets]]
binding = "MEDIA"
bucket_name = "media"
```

### 5. Start Development Server

```bash
npm run dev
```

Your site will be available at `http://localhost:8787`

## Creating Your First Content Type

### Define Content Schema

```typescript
// src/index.ts
import { MediaFlare, field } from '@mediaflare/core';

const app = new MediaFlare({
  site: {
    name: 'My News Site',
    domain: 'mynews.com',
    description: 'Breaking news and updates'
  },
  
  content: {
    article: {
      fields: {
        title: field.text()
          .required()
          .min(10)
          .max(200)
          .build(),
        
        slug: field.slug('title')
          .unique()
          .build(),
        
        excerpt: field.text()
          .max(300)
          .build(),
        
        content: field.markdown()
          .required()
          .build(),
        
        author: field.relation('author')
          .required()
          .build(),
        
        category: field.select([
          'technology',
          'business',
          'science',
          'politics'
        ]).required().build(),
        
        featured_image: field.image()
          .build(),
        
        tags: field.tags()
          .max(5)
          .build(),
        
        published: field.boolean()
          .default(false)
          .build(),
        
        published_at: field.datetime()
          .build()
      }
    },
    
    author: {
      fields: {
        name: field.text().required().build(),
        email: field.email().unique().build(),
        bio: field.text().max(500).build(),
        avatar: field.image().build()
      }
    }
  }
});

export default app.export();
```

## Creating Pages

### Home Page

```typescript
// pages/index.tsx
export default {
  async loader({ content }) {
    const featured = await content.article.find({
      published: true,
      featured: true
    }).sort({ published_at: -1 }).limit(5);
    
    const recent = await content.article.find({
      published: true,
      featured: false
    }).sort({ published_at: -1 }).limit(10);
    
    return { featured, recent };
  },
  
  component({ data }) {
    return (
      <>
        <Hero articles={data.featured} />
        <section className="recent-articles">
          <h2>Recent Articles</h2>
          <ArticleGrid articles={data.recent} />
        </section>
      </>
    );
  },
  
  meta() {
    return {
      title: 'My News Site - Breaking News & Updates',
      description: 'Stay informed with the latest news'
    };
  }
};
```

### Article Page

```typescript
// pages/article/[slug].tsx
export default {
  async loader({ params, content }) {
    const article = await content.article.findOne({
      slug: params.slug,
      published: true
    });
    
    if (!article) {
      throw new Response('Article not found', { status: 404 });
    }
    
    const author = await content.author.findById(article.author);
    const related = await content.article.find({
      category: article.category,
      id: { $ne: article.id },
      published: true
    }).limit(3);
    
    return { article, author, related };
  },
  
  component({ data }) {
    return (
      <article>
        <header>
          <h1>{data.article.title}</h1>
          <AuthorByline author={data.author} />
          <time>{data.article.published_at}</time>
        </header>
        
        {data.article.featured_image && (
          <img src={data.article.featured_image} alt={data.article.title} />
        )}
        
        <div className="content">
          <Markdown content={data.article.content} />
        </div>
        
        <footer>
          <TagList tags={data.article.tags} />
          <RelatedArticles articles={data.related} />
        </footer>
      </article>
    );
  },
  
  meta({ data }) {
    return {
      title: data.article.title,
      description: data.article.excerpt,
      openGraph: {
        type: 'article',
        article: {
          publishedTime: data.article.published_at,
          author: data.author.name,
          tags: data.article.tags
        }
      }
    };
  }
};
```

## Creating API Endpoints

### Articles API

```typescript
// pages/api/articles.ts
export async function GET({ request, content }) {
  const url = new URL(request.url);
  const category = url.searchParams.get('category');
  const limit = parseInt(url.searchParams.get('limit') || '10');
  
  const query = { published: true };
  if (category) query.category = category;
  
  const articles = await content.article
    .find(query)
    .sort({ published_at: -1 })
    .limit(limit);
  
  return Response.json({ articles });
}

export async function POST({ request, content, auth }) {
  const user = await auth.verify(request);
  
  if (!user || !['admin', 'editor'].includes(user.role)) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const data = await request.json();
  const article = await content.article.create({
    ...data,
    author: user.id,
    created_at: new Date()
  });
  
  return Response.json(article, { status: 201 });
}
```

## Adding Admin Interface

### Enable Admin Panel

```typescript
// src/index.ts
import { MediaFlare } from '@mediaflare/core';
import { Admin } from '@mediaflare/admin';

const app = new MediaFlare({
  // ... your config
});

// Add admin interface
const admin = new Admin({
  brand: {
    name: 'My News Admin',
    primaryColor: '#3b82f6'
  }
});

app.registerPlugin(admin);

export default app.export();
```

Access the admin panel at `http://localhost:8787/admin`

## Working with Content

### Creating Content Programmatically

```typescript
// Create an author
const author = await content.author.create({
  name: 'John Doe',
  email: 'john@example.com',
  bio: 'Senior Technology Reporter'
});

// Create an article
const article = await content.article.create({
  title: 'Breaking: Major Tech Announcement',
  slug: 'breaking-major-tech-announcement',
  excerpt: 'Industry leaders reveal groundbreaking innovation',
  content: '# Full article content here...',
  author: author.id,
  category: 'technology',
  tags: ['breaking', 'tech', 'innovation'],
  published: true,
  published_at: new Date()
});
```

### Querying Content

```typescript
// Find all published articles
const articles = await content.article.find({ 
  published: true 
});

// Complex query with sorting and limiting
const featured = await content.article.find({
  published: true,
  category: { $in: ['technology', 'science'] },
  published_at: { $lte: new Date() }
})
.sort({ views: -1, published_at: -1 })
.limit(5);

// Aggregation for statistics
const stats = await content.article.aggregate([
  { $match: { published: true } },
  { $group: {
    _id: '$category',
    count: { $sum: 1 },
    avgViews: { $avg: '$views' }
  }},
  { $sort: { count: -1 } }
]);
```

## Deployment

### 1. Build Your Application

```bash
npm run build
```

### 2. Deploy to Cloudflare

```bash
npm run deploy
```

### 3. Set Up Custom Domain (Optional)

In your Cloudflare dashboard:
1. Go to Workers & Pages
2. Select your worker
3. Go to Custom Domains
4. Add your domain

## Environment Variables

Set sensitive configuration using Wrangler secrets:

```bash
# Set API keys
npx wrangler secret put API_KEY

# Set admin password
npx wrangler secret put ADMIN_PASSWORD
```

Access in your code:

```typescript
export default {
  async fetch(request, env) {
    const apiKey = env.API_KEY;
    // Use the secret
  }
};
```

## Next Steps

Now that you have a basic site running:

1. **Explore the Admin Panel**: Create and manage content visually
2. **Customize the Theme**: Add your own styles and components
3. **Add Features**: Implement search, comments, or user accounts
4. **Optimize Performance**: Configure caching strategies
5. **Set Up Analytics**: Track visitor metrics
6. **Configure SEO**: Optimize for search engines

## Common Patterns

### Protected Routes

```typescript
// pages/admin/[[...path]].tsx
export default {
  async loader({ request, auth }) {
    const user = await auth.verify(request);
    
    if (!user || user.role !== 'admin') {
      return redirect('/login');
    }
    
    return { user };
  }
};
```

### Search Implementation

```typescript
// pages/api/search.ts
export async function GET({ request, content }) {
  const url = new URL(request.url);
  const q = url.searchParams.get('q');
  
  if (!q) {
    return Response.json({ results: [] });
  }
  
  const results = await content.article.find({
    published: true,
    $or: [
      { title: { $regex: q, $options: 'i' } },
      { content: { $regex: q, $options: 'i' } },
      { tags: { $in: [q.toLowerCase()] } }
    ]
  }).limit(20);
  
  return Response.json({ results });
}
```

### RSS Feed

```typescript
// pages/feed.xml.ts
export async function GET({ content }) {
  const articles = await content.article.find({
    published: true
  }).sort({ published_at: -1 }).limit(20);
  
  const rss = generateRSS(articles);
  
  return new Response(rss, {
    headers: {
      'Content-Type': 'application/rss+xml'
    }
  });
}
```

## Troubleshooting

### Common Issues

**Database not found**
- Ensure you've created the D1 database
- Check the database ID in wrangler.toml

**KV namespace error**
- Create the KV namespace first
- Update the binding name in your code

**Build errors**
- Run `npm run type-check` to find TypeScript issues
- Ensure all dependencies are installed

**Deployment fails**
- Check you're logged into Wrangler: `npx wrangler login`
- Verify your account has the necessary permissions

## Getting Help

- **Documentation**: [docs.mediaflare.dev](https://docs.mediaflare.dev)
- **GitHub Issues**: [github.com/mediaflare/mediaflare/issues](https://github.com/mediaflare/mediaflare/issues)
- **Discord Community**: [discord.gg/mediaflare](https://discord.gg/mediaflare)
- **Examples**: [github.com/mediaflare/examples](https://github.com/mediaflare/examples)

Happy building with MediaFlare! 🚀