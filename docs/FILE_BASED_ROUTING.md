# File-Based Routing Guide

MediaFlare implements automatic file-based routing similar to Next.js and Remix, providing an intuitive way to create pages, layouts, and API endpoints without manual route configuration.

## Quick Start

### Basic Page Example

```typescript
// pages/index.tsx
export default {
  // Data fetching (runs on server)
  async loader({ request, params, content }) {
    const articles = await content.article.find({ 
      featured: true 
    }).limit(5);
    
    return { articles };
  },
  
  // Component rendering
  component({ data }) {
    return (
      <div>
        <h1>Welcome to My News Site</h1>
        {data.articles.map(article => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    );
  },
  
  // SEO metadata
  meta({ data }) {
    return {
      title: 'Home - My News Site',
      description: 'Latest news and updates',
      openGraph: {
        title: 'My News Site',
        description: 'Your source for breaking news',
        image: '/og-image.jpg'
      }
    };
  }
};
```

## File Structure Mapping

```
pages/
├── _layout.tsx               → Root layout (wraps all pages)
├── index.tsx                 → /
├── about.tsx                 → /about
├── blog/
│   ├── _layout.tsx          → Blog section layout
│   ├── index.tsx            → /blog
│   └── [slug].tsx           → /blog/:slug
├── category/
│   └── [name]/
│       └── [page].tsx       → /category/:name/:page
├── admin/
│   ├── _layout.tsx          → Admin layout
│   └── [[...path]].tsx      → /admin/* (catch-all)
├── api/
│   ├── articles.ts          → /api/articles
│   └── search.ts            → /api/search
└── 404.tsx                   → Custom 404 page
```

## Dynamic Routes

### Single Parameter

```typescript
// pages/article/[id].tsx
export default {
  async loader({ params, content }) {
    const article = await content.article.findById(params.id);
    
    if (!article) {
      throw new Response('Not Found', { status: 404 });
    }
    
    // Fetch related data
    const related = await content.article.find({
      category: article.category,
      id: { $ne: article.id }
    }).limit(3);
    
    return { article, related };
  },
  
  component({ data }) {
    return (
      <ArticleLayout>
        <Article {...data.article} />
        <RelatedArticles articles={data.related} />
      </ArticleLayout>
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
          author: data.article.author.name
        }
      }
    };
  }
};
```

### Multiple Parameters

```typescript
// pages/[year]/[month]/[day]/[slug].tsx
export default {
  async loader({ params, content }) {
    const { year, month, day, slug } = params;
    
    const date = new Date(`${year}-${month}-${day}`);
    const article = await content.article.findOne({
      slug,
      published_at: {
        $gte: date,
        $lt: new Date(date.getTime() + 86400000)
      }
    });
    
    return { article };
  }
};
```

### Optional Catch-All Routes

```typescript
// pages/docs/[[...path]].tsx
export default {
  async loader({ params }) {
    // params.path is an array of segments
    const path = params.path || [];
    
    // Examples:
    // /docs → path = []
    // /docs/guide → path = ['guide']
    // /docs/guide/routing → path = ['guide', 'routing']
    
    const doc = await fetchDocument(path.join('/'));
    return { doc, breadcrumbs: path };
  },
  
  component({ data }) {
    return (
      <DocsLayout breadcrumbs={data.breadcrumbs}>
        <Document content={data.doc} />
      </DocsLayout>
    );
  }
};
```

## Layouts

Layouts wrap pages and can be nested to create complex UI structures. They preserve state during navigation and provide shared functionality.

### Root Layout

```typescript
// pages/_layout.tsx
export default {
  async loader({ request, content }) {
    // Load global data
    const navigation = await content.navigation.find();
    const settings = await content.settings.findOne();
    
    return { navigation, settings };
  },
  
  component({ children, data }) {
    return (
      <html lang="en">
        <head>
          <meta charSet="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <link rel="stylesheet" href="/styles/global.css" />
        </head>
        <body>
          <Header navigation={data.navigation} />
          <main>{children}</main>
          <Footer settings={data.settings} />
        </body>
      </html>
    );
  }
};
```

### Nested Layouts

```typescript
// pages/admin/_layout.tsx
export default {
  async loader({ request, auth }) {
    // Check authentication
    const user = await auth.verify(request);
    
    if (!user || user.role !== 'admin') {
      return redirect('/login');
    }
    
    // Load admin-specific data
    const stats = await getAdminStats();
    
    return { user, stats };
  },
  
  component({ children, data }) {
    return (
      <div className="admin-layout">
        <AdminSidebar user={data.user} />
        <div className="admin-content">
          <AdminHeader stats={data.stats} />
          {children}
        </div>
      </div>
    );
  }
};
```

### Layout Inheritance

Layouts are inherited through the directory structure:

```
pages/
├── _layout.tsx          (applies to all pages)
├── blog/
│   ├── _layout.tsx     (applies to all blog pages)
│   ├── index.tsx       (uses both layouts)
│   └── [slug].tsx      (uses both layouts)
└── about.tsx           (uses only root layout)
```

## API Routes

API routes handle HTTP requests and return responses. They support all HTTP methods.

### Basic API Route

```typescript
// pages/api/articles.ts
export async function GET({ request, content }) {
  const url = new URL(request.url);
  const category = url.searchParams.get('category');
  const limit = parseInt(url.searchParams.get('limit') || '10');
  const offset = parseInt(url.searchParams.get('offset') || '0');
  
  const query = category ? { category } : {};
  const articles = await content.article
    .find(query)
    .sort({ published_at: -1 })
    .limit(limit)
    .skip(offset);
  
  const total = await content.article.count(query);
  
  return Response.json({
    articles,
    pagination: {
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    }
  });
}

export async function POST({ request, content, auth }) {
  // Verify authentication
  const user = await auth.verify(request);
  if (!user || !['admin', 'editor'].includes(user.role)) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  // Validate input
  const data = await request.json();
  const validation = validateArticle(data);
  
  if (!validation.valid) {
    return Response.json(
      { error: 'Validation failed', details: validation.errors },
      { status: 400 }
    );
  }
  
  // Create article
  const article = await content.article.create({
    ...data,
    author_id: user.id,
    created_at: new Date()
  });
  
  return Response.json(article, { status: 201 });
}

export async function PUT({ request, params, content, auth }) {
  const user = await auth.verify(request);
  if (!user) return new Response('Unauthorized', { status: 401 });
  
  const data = await request.json();
  const updated = await content.article.updateById(params.id, data);
  
  return Response.json(updated);
}

export async function DELETE({ request, params, content, auth }) {
  const user = await auth.verify(request);
  if (!user || user.role !== 'admin') {
    return new Response('Forbidden', { status: 403 });
  }
  
  await content.article.deleteById(params.id);
  return new Response(null, { status: 204 });
}
```

### Middleware in API Routes

```typescript
// pages/api/protected/[...path].ts
import { rateLimit } from '@/middleware/rateLimit';
import { cors } from '@/middleware/cors';

export async function middleware({ request, next }) {
  // Apply CORS
  const corsResponse = cors(request);
  if (corsResponse) return corsResponse;
  
  // Apply rate limiting
  const rateLimitResponse = await rateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;
  
  return next();
}

export async function GET({ request, params }) {
  // Handle the request
  return Response.json({ path: params.path });
}
```

## Error Handling

### Page-Level Error Boundaries

```typescript
// pages/article/[slug].tsx
export default {
  async loader({ params, content }) {
    try {
      const article = await content.article.findOne({ 
        slug: params.slug 
      });
      
      if (!article) {
        throw new Response('Article not found', { status: 404 });
      }
      
      return { article };
    } catch (error) {
      // Log error for monitoring
      console.error('Failed to load article:', error);
      throw error;
    }
  },
  
  // Custom error boundary
  errorBoundary({ error, reset }) {
    if (error.status === 404) {
      return (
        <NotFoundLayout>
          <h1>Article Not Found</h1>
          <p>The article you're looking for doesn't exist.</p>
          <Link href="/blog">Browse all articles</Link>
        </NotFoundLayout>
      );
    }
    
    if (error.status === 500) {
      return (
        <ErrorLayout>
          <h1>Server Error</h1>
          <p>Something went wrong on our end.</p>
          <button onClick={reset}>Try again</button>
        </ErrorLayout>
      );
    }
    
    return (
      <ErrorLayout>
        <h1>Unexpected Error</h1>
        <p>{error.message || 'An unexpected error occurred'}</p>
        <Link href="/">Go home</Link>
      </ErrorLayout>
    );
  }
};
```

### Global Error Handling

```typescript
// pages/_error.tsx
export default {
  component({ error, reset }) {
    useEffect(() => {
      // Log to error reporting service
      logErrorToService(error);
    }, [error]);
    
    return (
      <div className="error-page">
        <h1>{error.status || 500}</h1>
        <h2>{error.statusText || 'Internal Server Error'}</h2>
        <p>{error.message}</p>
        {process.env.NODE_ENV === 'development' && (
          <pre>{error.stack}</pre>
        )}
      </div>
    );
  }
};
```

## Middleware

Middleware functions run before route handlers and can modify requests/responses.

### Global Middleware

```typescript
// middleware.ts
export async function middleware(request: Request, context) {
  // Add request ID for tracking
  context.requestId = crypto.randomUUID();
  
  // Authentication check for protected routes
  if (request.url.includes('/admin')) {
    const token = request.headers.get('Authorization');
    
    if (!token) {
      return new Response('Unauthorized', { 
        status: 401,
        headers: {
          'WWW-Authenticate': 'Bearer'
        }
      });
    }
    
    try {
      const user = await verifyToken(token);
      context.user = user;
    } catch (error) {
      return new Response('Invalid token', { status: 401 });
    }
  }
  
  // Add security headers
  const response = await context.next();
  response.headers.set('X-Request-ID', context.requestId);
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  
  return response;
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/api/protected/:path*'
  ]
};
```

### Route-Specific Middleware

```typescript
// pages/api/users/[id].ts
export async function middleware({ request, params, next }) {
  // Rate limiting
  const ip = request.headers.get('CF-Connecting-IP');
  const limited = await checkRateLimit(ip);
  
  if (limited) {
    return new Response('Too Many Requests', { 
      status: 429,
      headers: {
        'Retry-After': '60'
      }
    });
  }
  
  // Validate user ID
  if (!isValidUUID(params.id)) {
    return Response.json(
      { error: 'Invalid user ID format' },
      { status: 400 }
    );
  }
  
  return next();
}

export async function GET({ params, content }) {
  const user = await content.user.findById(params.id);
  return Response.json(user);
}
```

## Route Precedence

MediaFlare resolves routes in the following order:

1. **Static routes** (exact matches)
2. **Dynamic routes** with specific segments
3. **Catch-all routes**
4. **Optional catch-all routes**

### Examples

Given this file structure:
```
pages/
├── blog/
│   ├── index.tsx
│   ├── new.tsx
│   ├── [slug].tsx
│   └── [...path].tsx
└── [[...catchAll]].tsx
```

Route resolution:
- `/blog` → `pages/blog/index.tsx` (static)
- `/blog/new` → `pages/blog/new.tsx` (static)
- `/blog/my-post` → `pages/blog/[slug].tsx` (dynamic)
- `/blog/2024/01/post` → `pages/blog/[...path].tsx` (catch-all)
- `/anything/else` → `pages/[[...catchAll]].tsx` (optional catch-all)

## Data Loading Patterns

### Parallel Data Loading

```typescript
// pages/dashboard.tsx
export default {
  async loader({ request, content, auth }) {
    // Check authentication
    const user = await auth.getUser(request);
    if (!user) {
      return redirect('/login');
    }
    
    // Load data in parallel for better performance
    const [stats, recentPosts, notifications, trending] = await Promise.all([
      content.stats.findOne({ user_id: user.id }),
      content.post.find({ author_id: user.id })
        .sort({ created_at: -1 })
        .limit(5),
      content.notification.find({ 
        user_id: user.id, 
        read: false 
      }).limit(10),
      content.post.aggregate([
        { $match: { published: true } },
        { $group: { 
          _id: '$category',
          count: { $sum: 1 },
          avgViews: { $avg: '$views' }
        }},
        { $sort: { count: -1 } },
        { $limit: 5 }
      ])
    ]);
    
    return {
      user,
      stats,
      recentPosts,
      notifications,
      trending
    };
  },
  
  component({ data }) {
    return (
      <DashboardLayout user={data.user}>
        <StatsOverview stats={data.stats} />
        <RecentPosts posts={data.recentPosts} />
        <NotificationPanel notifications={data.notifications} />
        <TrendingCategories data={data.trending} />
      </DashboardLayout>
    );
  }
};
```

### Streaming Data

```typescript
// pages/feed.tsx
export default {
  async loader({ request, content }) {
    // Return initial data immediately
    const initialPosts = await content.post
      .find({ featured: true })
      .limit(5);
    
    // Stream additional data
    return {
      posts: initialPosts,
      // Deferred data loading
      morePostsPromise: content.post
        .find({ featured: false })
        .limit(20)
    };
  },
  
  component({ data }) {
    return (
      <Feed 
        initialPosts={data.posts}
        morePostsPromise={data.morePostsPromise}
      />
    );
  }
};
```

### Conditional Data Loading

```typescript
// pages/profile/[username].tsx
export default {
  async loader({ params, request, content, auth }) {
    const profile = await content.user.findOne({ 
      username: params.username 
    });
    
    if (!profile) {
      throw new Response('User not found', { status: 404 });
    }
    
    // Check if viewing own profile
    const currentUser = await auth.getUser(request);
    const isOwnProfile = currentUser?.id === profile.id;
    
    // Load different data based on context
    const data = {
      profile,
      posts: await content.post.find({ 
        author_id: profile.id,
        // Show all posts if own profile, only published otherwise
        ...(isOwnProfile ? {} : { published: true })
      }).limit(20)
    };
    
    // Add private data if viewing own profile
    if (isOwnProfile) {
      data.drafts = await content.post.find({ 
        author_id: profile.id,
        published: false 
      });
      data.settings = await content.settings.findOne({ 
        user_id: profile.id 
      });
    }
    
    return data;
  }
};
```

## Best Practices

### 1. File Organization

```
pages/
├── _components/        # Shared page components
│   ├── ArticleCard.tsx
│   └── Pagination.tsx
├── _hooks/            # Custom hooks
│   └── useUser.ts
├── _utils/            # Utility functions
│   └── formatDate.ts
├── _layout.tsx        # Root layout
├── index.tsx          # Home page
└── blog/
    ├── _components/   # Blog-specific components
    ├── _layout.tsx    # Blog layout
    └── [slug].tsx     # Blog post page
```

### 2. Performance Optimization

- **Parallel data loading**: Use `Promise.all()` for independent queries
- **Lazy loading**: Defer non-critical data loading
- **Caching**: Set appropriate cache headers
- **Image optimization**: Use Cloudflare Images for automatic optimization

### 3. SEO Best Practices

```typescript
export default {
  meta({ data, request }) {
    const url = new URL(request.url);
    
    return {
      title: data.article.title,
      description: data.article.excerpt,
      canonical: `${url.origin}/blog/${data.article.slug}`,
      openGraph: {
        type: 'article',
        title: data.article.title,
        description: data.article.excerpt,
        image: data.article.featured_image,
        article: {
          publishedTime: data.article.published_at,
          modifiedTime: data.article.updated_at,
          author: data.article.author.name,
          tags: data.article.tags
        }
      },
      twitter: {
        card: 'summary_large_image',
        title: data.article.title,
        description: data.article.excerpt,
        image: data.article.featured_image
      },
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: data.article.title,
        description: data.article.excerpt,
        image: data.article.featured_image,
        datePublished: data.article.published_at,
        dateModified: data.article.updated_at,
        author: {
          '@type': 'Person',
          name: data.article.author.name
        }
      }
    };
  }
};
```

### 4. Error Handling

- **Always validate input** in API routes
- **Provide meaningful error messages**
- **Use proper HTTP status codes**
- **Implement error boundaries** for graceful degradation
- **Log errors** for monitoring and debugging

### 5. Security

- **Authenticate protected routes** in middleware
- **Validate and sanitize** all user input
- **Use CSRF tokens** for state-changing operations
- **Implement rate limiting** on API endpoints
- **Set security headers** in middleware

### 6. Type Safety

```typescript
// types/page.ts
export interface PageModule<T = any> {
  loader?: (context: LoaderContext) => Promise<T>;
  component: (props: { data: T }) => JSX.Element;
  meta?: (props: { data: T }) => MetaTags;
  errorBoundary?: (props: { error: Error }) => JSX.Element;
}

// pages/article/[slug].tsx
import type { PageModule } from '@/types/page';

interface ArticleData {
  article: Article;
  related: Article[];
}

const ArticlePage: PageModule<ArticleData> = {
  async loader({ params, content }) {
    // TypeScript knows the return type
    return {
      article: await content.article.findOne({ slug: params.slug }),
      related: await content.article.find().limit(3)
    };
  },
  
  component({ data }) {
    // data is fully typed as ArticleData
    return <Article {...data.article} />;
  }
};

export default ArticlePage;
```