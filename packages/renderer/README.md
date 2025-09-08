# @mediaflare/renderer

> HTML rendering and CSS utilities for MediaFlare

## Overview

This package provides HTML rendering with SEO support and CSS-in-JS capabilities using UnoCSS.

## Installation

```bash
npm install @mediaflare/renderer
```

## Core Components

### Renderer
Handles HTML rendering with SEO metadata support.

### CSS Utilities
UnoCSS integration for atomic CSS generation.

## Basic Usage

```typescript
import { Renderer } from '@mediaflare/renderer';

const renderer = new Renderer('My Site', {
  siteName: 'News Site',
  siteUrl: 'https://example.com',
  defaultTitle: 'Welcome',
  defaultDescription: 'News and updates'
});

// Render HTML with component
const html = renderer.render(
  component,
  {
    title: 'Page Title',
    description: 'Page description'
  }
);

// Render error page
const errorPage = renderer.error('Not found', 404);
```

## Renderer Configuration

```typescript
interface SEOConfig {
  siteName?: string;
  siteUrl?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultImage?: string;
  twitterHandle?: string;
  facebookAppId?: string;
  language?: string;
  themeColor?: string;
  author?: string;
}
```

## Methods

### renderer.render(component, meta?)
Renders a component with optional SEO metadata.

### renderer.error(message, statusCode)
Renders an error page.

### renderer.generateHTML(content, meta?)
Generates complete HTML document with meta tags.

## CSS Features

The package includes UnoCSS integration for atomic CSS:

- Automatic CSS generation from class names
- Minimal CSS output
- Support for Tailwind-like utilities

## Meta Tag Generation

Automatically generates:
- Basic meta tags (title, description, keywords)
- Open Graph tags for social media
- Twitter Card tags
- Canonical URLs
- Structured data support

## Exports

- `Renderer` - Main renderer class
- CSS utilities from UnoCSS
- `JSX` type from Hono

## Upcoming Features

### Enhanced Rendering
- **Streaming HTML** - Progressive HTML streaming
- **Partial Hydration** - Selective client-side hydration
- **Island Architecture** - Interactive islands in static content
- **RSC Support** - React Server Components compatibility

### Advanced SEO
- **Structured Data** - JSON-LD schema generation
- **Social Cards** - Auto-generated social media cards
- **Meta Tag Templates** - Reusable meta templates
- **Multi-language SEO** - i18n SEO support
- **Rich Snippets** - Enhanced search results

### CSS Enhancements
- **CSS Modules** - Scoped CSS support
- **Critical CSS** - Inline critical styles
- **CSS Variables** - Dynamic theming
- **PostCSS Plugins** - Extended CSS processing
- **Style Composition** - Composable styles

### Performance
- **HTML Minification** - Optimize HTML output
- **Resource Hints** - Preload, prefetch, preconnect
- **Inline Assets** - Inline critical resources
- **Lazy Loading** - Native lazy loading support
- **Image Optimization** - Automatic image optimization

### Developer Features
- **Component Library** - Pre-built UI components
- **Layout System** - Flexible layout components
- **Error Boundaries** - Graceful error handling
- **Debug Mode** - Development debugging tools
- **Hot Reload** - Live component updates

## License

MIT