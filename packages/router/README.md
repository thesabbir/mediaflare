# @mediaflare/router

> Routing system for MediaFlare applications

## Overview

This package provides the routing engine with support for file-based routing, dynamic parameters, and layouts.

## Installation

```bash
npm install @mediaflare/router
```

## Core Components

### Router
Basic HTTP routing with pattern matching.

### FileRouter  
File-based routing system that converts file paths to routes.

## Basic Usage

```typescript
import { Router, FileRouter } from '@mediaflare/router';

// Basic router
const router = new Router();

router.get('/', async (ctx) => {
  return new Response('Home page');
});

router.get('/article/:slug', async (ctx) => {
  const { slug } = ctx.params;
  return new Response(`Article: ${slug}`);
});

// File-based routing
const fileRouter = new FileRouter(renderer, app);
fileRouter.registerPage('pages/index.tsx', indexModule);
fileRouter.applyToRouter(router);
```

## File-based Routing

File paths are converted to routes:

```
pages/index.tsx         → /
pages/about.tsx        → /about
pages/blog/[slug].tsx  → /blog/:slug
pages/api/[...path].tsx → /api/* (catch-all)
pages/_layout.tsx      → Layout wrapper
```

## Page Module Structure

```typescript
interface PageModule {
  loader?: (context) => Promise<any>;  // Data loading
  component: (props) => JSX.Element;   // Render function
  meta?: (data) => MetaTags;          // SEO metadata
}
```

Example page module:

```typescript
export default {
  async loader({ params, Content }) {
    const article = await Content.article.findOne({ 
      slug: params.slug 
    });
    return { article };
  },
  
  component({ data }) {
    return (
      <article>
        <h1>{data.article.title}</h1>
        <div>{data.article.content}</div>
      </article>
    );
  },
  
  meta({ data }) {
    return {
      title: data.article.title,
      description: data.article.excerpt
    };
  }
};
```

## Router Methods

- `router.get(path, handler)` - GET route
- `router.post(path, handler)` - POST route  
- `router.put(path, handler)` - PUT route
- `router.delete(path, handler)` - DELETE route
- `router.handle(request, context)` - Handle request

## FileRouter Methods

- `fileRouter.registerPage(path, module)` - Register page
- `fileRouter.registerLayout(path, module)` - Register layout
- `fileRouter.applyToRouter(router)` - Apply routes to router

## Dynamic Routes

- `/user/:id` - Single parameter
- `/blog/:year/:month/:slug` - Multiple parameters
- `/api/*` - Wildcard/catch-all
- `/docs/[...path]` - File-based catch-all

## Exports

- `Router` - Basic router class
- `FileRouter` - File-based router class
- `PageModule` - TypeScript type for page modules
- `FileRoute` - TypeScript type for file routes

## Upcoming Features

### Advanced Routing
- **Middleware System** - Composable middleware pipeline
- **Route Groups** - Group routes with shared middleware
- **Route Prefixing** - Automatic route prefixes
- **Route Versioning** - API versioning support
- **Named Routes** - Reference routes by name

### Enhanced Patterns
- **Optional Parameters** - `/product/:id/:variant?`
- **Regex Constraints** - `/user/:id(\\d+)`
- **Multiple Handlers** - Chain multiple handlers
- **Sub-routers** - Mountable sub-applications

### File-based Enhancements
- **API Routes** - Special handling for API routes
- **Middleware Files** - `_middleware.ts` files
- **Error Boundaries** - `_error.tsx` error handling
- **Loading States** - `_loading.tsx` loading UI
- **Route Groups** - `(group)` folder naming

### Performance
- **Route Caching** - Cache route matches
- **Static Generation** - Pre-render static routes
- **Incremental Static Regeneration** - ISR support
- **Route Prefetching** - Prefetch route data

### Developer Experience
- **Route Testing** - Built-in route testing utilities
- **Route Analytics** - Performance metrics
- **Route Documentation** - Auto-generated API docs
- **TypeScript Routes** - Type-safe route parameters
- **Route Debugging** - Debug route matching

## License

MIT