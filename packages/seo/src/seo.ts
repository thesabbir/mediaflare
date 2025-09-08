export interface SEOConfig {
  siteName: string;
  siteUrl: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultImage?: string;
  twitterHandle?: string;
  facebookAppId?: string;
  language?: string;
  themeColor?: string;
  author?: string;
}

export interface OpenGraphData {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'profile' | 'video' | 'audio' | 'book';
  siteName?: string;
  locale?: string;
  // Article-specific
  articleAuthor?: string;
  articlePublishedTime?: string;
  articleModifiedTime?: string;
  articleSection?: string;
  articleTags?: string[];
  // Profile-specific  
  profileFirstName?: string;
  profileLastName?: string;
  profileUsername?: string;
}

export interface TwitterCardData {
  card?: 'summary' | 'summary_large_image' | 'app' | 'player';
  site?: string;
  creator?: string;
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
}

export interface SEOMetadata {
  title: string;
  description: string;
  keywords?: string[];
  author?: string;
  robots?: string;
  canonical?: string;
  language?: string;
  openGraph: OpenGraphData;
  twitter: TwitterCardData;
  structuredData?: any[];
  alternates?: {
    language: string;
    url: string;
  }[];
}

export class SEOGenerator {
  private config: SEOConfig;
  
  constructor(config: SEOConfig) {
    this.config = config;
  }
  
  generate(data: Partial<SEOMetadata> = {}): SEOMetadata {
    const url = data.canonical || this.config.siteUrl;
    const title = data.title || this.config.defaultTitle;
    const description = data.description || this.config.defaultDescription;
    const image = data.openGraph?.image || this.config.defaultImage;
    
    return {
      title: this.formatTitle(title),
      description,
      keywords: data.keywords,
      author: data.author || this.config.author,
      robots: data.robots || 'index,follow',
      canonical: url,
      language: data.language || this.config.language || 'en',
      
      openGraph: {
        title,
        description,
        image,
        url,
        type: data.openGraph?.type || 'website',
        siteName: this.config.siteName,
        locale: data.openGraph?.locale || this.config.language || 'en_US',
        ...data.openGraph
      },
      
      twitter: {
        card: data.twitter?.card || (image ? 'summary_large_image' : 'summary'),
        site: data.twitter?.site || this.config.twitterHandle,
        creator: data.twitter?.creator,
        title,
        description,
        image,
        imageAlt: data.twitter?.imageAlt,
        ...data.twitter
      },
      
      structuredData: data.structuredData || [],
      alternates: data.alternates
    };
  }
  
  private formatTitle(title: string): string {
    if (title === this.config.defaultTitle) {
      return title;
    }
    
    return `${title} | ${this.config.siteName}`;
  }
  
  generateHTML(metadata: SEOMetadata): string {
    const tags: string[] = [];
    
    // Basic meta tags
    tags.push(`<title>${this.escapeHtml(metadata.title)}</title>`);
    tags.push(`<meta name="description" content="${this.escapeHtml(metadata.description)}">`);
    
    if (metadata.keywords && metadata.keywords.length > 0) {
      tags.push(`<meta name="keywords" content="${this.escapeHtml(metadata.keywords.join(', '))}">`);
    }
    
    if (metadata.author) {
      tags.push(`<meta name="author" content="${this.escapeHtml(metadata.author)}">`);
    }
    
    if (metadata.robots) {
      tags.push(`<meta name="robots" content="${metadata.robots}">`);
    }
    
    if (metadata.canonical) {
      tags.push(`<link rel="canonical" href="${this.escapeHtml(metadata.canonical)}">`);
    }
    
    if (metadata.language) {
      tags.push(`<html lang="${metadata.language}">`);
    }
    
    // Open Graph tags
    const og = metadata.openGraph;
    if (og.title) tags.push(`<meta property="og:title" content="${this.escapeHtml(og.title)}">`);
    if (og.description) tags.push(`<meta property="og:description" content="${this.escapeHtml(og.description)}">`);
    if (og.image) tags.push(`<meta property="og:image" content="${this.escapeHtml(og.image)}">`);
    if (og.url) tags.push(`<meta property="og:url" content="${this.escapeHtml(og.url)}">`);
    if (og.type) tags.push(`<meta property="og:type" content="${og.type}">`);
    if (og.siteName) tags.push(`<meta property="og:site_name" content="${this.escapeHtml(og.siteName)}">`);
    if (og.locale) tags.push(`<meta property="og:locale" content="${og.locale}">`);
    
    // Article-specific Open Graph
    if (og.articleAuthor) tags.push(`<meta property="article:author" content="${this.escapeHtml(og.articleAuthor)}">`);
    if (og.articlePublishedTime) tags.push(`<meta property="article:published_time" content="${og.articlePublishedTime}">`);
    if (og.articleModifiedTime) tags.push(`<meta property="article:modified_time" content="${og.articleModifiedTime}">`);
    if (og.articleSection) tags.push(`<meta property="article:section" content="${this.escapeHtml(og.articleSection)}">`);
    if (og.articleTags) {
      og.articleTags.forEach(tag => {
        tags.push(`<meta property="article:tag" content="${this.escapeHtml(tag)}">`);
      });
    }
    
    // Twitter Card tags
    const twitter = metadata.twitter;
    if (twitter.card) tags.push(`<meta name="twitter:card" content="${twitter.card}">`);
    if (twitter.site) tags.push(`<meta name="twitter:site" content="${this.escapeHtml(twitter.site)}">`);
    if (twitter.creator) tags.push(`<meta name="twitter:creator" content="${this.escapeHtml(twitter.creator)}">`);
    if (twitter.title) tags.push(`<meta name="twitter:title" content="${this.escapeHtml(twitter.title)}">`);
    if (twitter.description) tags.push(`<meta name="twitter:description" content="${this.escapeHtml(twitter.description)}">`);
    if (twitter.image) tags.push(`<meta name="twitter:image" content="${this.escapeHtml(twitter.image)}">`);
    if (twitter.imageAlt) tags.push(`<meta name="twitter:image:alt" content="${this.escapeHtml(twitter.imageAlt)}">`);
    
    // Additional meta tags
    if (this.config.themeColor) {
      tags.push(`<meta name="theme-color" content="${this.config.themeColor}">`);
    }
    
    tags.push(`<meta name="viewport" content="width=device-width, initial-scale=1">`);
    
    // Structured data
    if (metadata.structuredData && metadata.structuredData.length > 0) {
      metadata.structuredData.forEach(data => {
        tags.push(`<script type="application/ld+json">${JSON.stringify(data)}</script>`);
      });
    }
    
    // Alternate language links
    if (metadata.alternates && metadata.alternates.length > 0) {
      metadata.alternates.forEach(alt => {
        tags.push(`<link rel="alternate" hreflang="${alt.language}" href="${this.escapeHtml(alt.url)}">`);
      });
    }
    
    return tags.join('\n    ');
  }
  
  // Generate structured data for articles
  generateArticleStructuredData(article: {
    title: string;
    description: string;
    author: string;
    publishedAt: string;
    modifiedAt?: string;
    image?: string;
    url: string;
    wordCount?: number;
    category?: string;
  }): any {
    return {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": article.title,
      "description": article.description,
      "image": article.image ? [article.image] : undefined,
      "datePublished": article.publishedAt,
      "dateModified": article.modifiedAt || article.publishedAt,
      "author": {
        "@type": "Person",
        "name": article.author
      },
      "publisher": {
        "@type": "Organization",
        "name": this.config.siteName,
        "logo": {
          "@type": "ImageObject",
          "url": this.config.defaultImage
        }
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": article.url
      },
      "wordCount": article.wordCount,
      "genre": article.category,
      "url": article.url
    };
  }
  
  // Generate structured data for organization
  generateOrganizationStructuredData(): any {
    return {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": this.config.siteName,
      "url": this.config.siteUrl,
      "logo": this.config.defaultImage,
      "description": this.config.defaultDescription,
      "sameAs": [
        // Add social media profiles here if available
      ]
    };
  }
  
  // Generate structured data for website
  generateWebsiteStructuredData(): any {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": this.config.siteName,
      "url": this.config.siteUrl,
      "description": this.config.defaultDescription,
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": `${this.config.siteUrl}/search?q={search_term_string}`
        },
        "query-input": "required name=search_term_string"
      }
    };
  }
  
  // Generate breadcrumb structured data
  generateBreadcrumbStructuredData(breadcrumbs: { name: string; url: string }[]): any {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "name": crumb.name,
        "item": crumb.url
      }))
    };
  }
  
  private escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }
  
  // Generate sitemap entry
  generateSitemapEntry(url: string, lastModified?: string, changeFreq?: string, priority?: number): string {
    let entry = `  <url>\n    <loc>${this.escapeHtml(url)}</loc>\n`;
    
    if (lastModified) {
      entry += `    <lastmod>${lastModified}</lastmod>\n`;
    }
    
    if (changeFreq) {
      entry += `    <changefreq>${changeFreq}</changefreq>\n`;
    }
    
    if (priority !== undefined) {
      entry += `    <priority>${priority}</priority>\n`;
    }
    
    entry += `  </url>`;
    
    return entry;
  }
  
  // Generate robots.txt content
  generateRobotsTxt(config: {
    allowAll?: boolean;
    disallowPaths?: string[];
    sitemapUrl?: string;
    crawlDelay?: number;
  } = {}): string {
    let robotsTxt = 'User-agent: *\n';
    
    if (config.allowAll) {
      robotsTxt += 'Allow: /\n';
    }
    
    if (config.disallowPaths && config.disallowPaths.length > 0) {
      config.disallowPaths.forEach(path => {
        robotsTxt += `Disallow: ${path}\n`;
      });
    }
    
    if (config.crawlDelay) {
      robotsTxt += `Crawl-delay: ${config.crawlDelay}\n`;
    }
    
    if (config.sitemapUrl) {
      robotsTxt += `\nSitemap: ${config.sitemapUrl}`;
    }
    
    return robotsTxt;
  }
}

// Helper functions for common SEO tasks
export function extractMetaFromContent(content: string): {
  title?: string;
  description?: string;
  keywords?: string[];
  readingTime?: number;
} {
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : undefined;
  
  // Extract first paragraph as description
  const paragraphs = content.split('\n\n').filter(p => p.trim() && !p.startsWith('#'));
  const description = paragraphs[0]?.replace(/[#*_`]/g, '').trim().substring(0, 160);
  
  // Estimate reading time (average 200 words per minute)
  const wordCount = content.split(/\s+/).length;
  const readingTime = Math.ceil(wordCount / 200);
  
  return {
    title,
    description,
    readingTime
  };
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}