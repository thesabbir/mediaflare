# @mediaflare/seo

> SEO utilities for MediaFlare applications

## Overview

This package provides SEO metadata generation, Open Graph tags, Twitter Cards, and utility functions for content optimization.

## Installation

```bash
npm install @mediaflare/seo
```

## Core Components

### SEOGenerator
Generates meta tags, Open Graph data, and Twitter Card metadata.

### Utility Functions
Helper functions for content processing and slug generation.

## Basic Usage

```typescript
import { SEOGenerator, generateSlug, extractMetaFromContent } from '@mediaflare/seo';

// Initialize generator
const seo = new SEOGenerator({
  siteName: 'My Site',
  siteUrl: 'https://example.com',
  defaultImage: 'https://example.com/og.jpg'
});

// Generate metadata
const meta = seo.generate({
  title: 'Page Title',
  description: 'Page description',
  type: 'article',
  image: 'https://example.com/image.jpg'
});

// Generate slug
const slug = generateSlug('Article Title Here');
// Returns: 'article-title-here'

// Extract meta from content
const extracted = extractMetaFromContent(content);
```

## SEO Configuration

```typescript
interface SEOConfig {
  siteName?: string;
  siteUrl?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultImage?: string;
  twitterHandle?: string;
  twitterSite?: string;
  facebookAppId?: string;
  locale?: string;
  author?: string;
}
```

## SEO Metadata Generation

```typescript
const meta = seo.generate({
  title: 'Article Title',
  description: 'Article description',
  type: 'article',
  url: 'https://example.com/article',
  image: 'https://example.com/image.jpg',
  publishedTime: '2024-01-01T00:00:00Z',
  modifiedTime: '2024-01-02T00:00:00Z',
  author: 'John Doe',
  tags: ['news', 'tech']
});
```

## Open Graph Data

```typescript
interface OpenGraphData {
  title: string;
  description?: string;
  type?: string;
  url?: string;
  image?: string;
  imageAlt?: string;
  locale?: string;
  siteName?: string;
  article?: {
    publishedTime?: string;
    modifiedTime?: string;
    author?: string;
    section?: string;
    tags?: string[];
  };
}
```

## Twitter Card Data

```typescript
interface TwitterCardData {
  card?: 'summary' | 'summary_large_image';
  site?: string;
  creator?: string;
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
}
```

## Utility Functions

### generateSlug(text)
Converts text to URL-friendly slug.

```typescript
generateSlug('Hello World!'); // 'hello-world'
generateSlug('  Multiple   Spaces  '); // 'multiple-spaces'
```

### extractMetaFromContent(content)
Extracts metadata from content (title, description, etc.).

```typescript
const meta = extractMetaFromContent(htmlContent);
// Returns: { title, description, image, ... }
```

## Complete Example

```typescript
import { SEOGenerator } from '@mediaflare/seo';

const seo = new SEOGenerator({
  siteName: 'TechNews',
  siteUrl: 'https://technews.com',
  defaultImage: 'https://technews.com/og-default.jpg',
  twitterHandle: '@technews',
  locale: 'en_US'
});

// For an article page
const articleMeta = seo.generate({
  title: 'Breaking: New Technology Announced',
  description: 'Major tech company announces...',
  type: 'article',
  url: 'https://technews.com/articles/breaking-news',
  image: 'https://technews.com/images/article.jpg',
  publishedTime: new Date().toISOString(),
  author: 'Jane Smith',
  tags: ['technology', 'news', 'innovation']
});

// Returns complete metadata object with:
// - Basic meta tags
// - Open Graph tags
// - Twitter Card tags
// - Canonical URL
// - Structured data
```

## Exports

- `SEOGenerator` - Main SEO generator class
- `generateSlug` - Slug generation function
- `extractMetaFromContent` - Content metadata extraction
- `SEOConfig` - Configuration interface
- `SEOMetadata` - Metadata interface
- `OpenGraphData` - Open Graph data interface
- `TwitterCardData` - Twitter Card data interface

## Upcoming Features

### Sitemap Generation
- **Dynamic Sitemaps** - Auto-generate from content
- **Sitemap Index** - Multiple sitemap support
- **Image Sitemaps** - Include image data
- **Video Sitemaps** - Include video metadata
- **News Sitemaps** - Google News format

### Structured Data
- **Schema.org Support** - Full schema implementation
- **Article Schema** - NewsArticle, BlogPosting
- **Organization Schema** - Company information
- **Product Schema** - E-commerce products
- **Event Schema** - Event listings
- **FAQ Schema** - FAQ pages
- **How-to Schema** - Tutorial content
- **Recipe Schema** - Recipe content
- **Review Schema** - Rating and reviews

### Rich Snippets
- **Breadcrumbs** - Navigation hierarchy
- **Search Box** - Site search in results
- **Ratings** - Star ratings display
- **Price Range** - Product pricing
- **Availability** - Stock status

### Social Media
- **Twitter Player Cards** - Video/audio cards
- **Pinterest Rich Pins** - Enhanced Pinterest sharing
- **LinkedIn Cards** - Professional sharing
- **WhatsApp Preview** - Mobile sharing optimization

### Performance SEO
- **Core Web Vitals** - LCP, FID, CLS tracking
- **Lighthouse Integration** - Automated SEO audits
- **PageSpeed Insights** - Performance monitoring
- **Mobile-First Indexing** - Mobile optimization
- **AMP Support** - Accelerated Mobile Pages

### International SEO
- **Hreflang Tags** - Multi-language support
- **Locale Detection** - Auto-detect user locale
- **Currency/Region** - Localized content
- **Translation Support** - Content translation

### Analytics & Monitoring
- **Search Console Integration** - Google Search Console API
- **Keyword Tracking** - Monitor rankings
- **Backlink Analysis** - Track incoming links
- **Competitor Analysis** - SEO comparison
- **SEO Reports** - Automated reporting

## License

MIT