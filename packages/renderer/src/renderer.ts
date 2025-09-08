import { generateCSS } from './css';
import { SEOGenerator, SEOMetadata, SEOConfig } from '@mediaflare/seo';

export interface TemplateOptions {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  siteName?: string;
  css?: string;
  inlineCSS?: boolean;
  seo?: Partial<SEOMetadata>;
}

export class Renderer {
  private siteName: string;
  private seoGenerator?: SEOGenerator;

  constructor(siteName: string = 'MediaFlare Site', seoConfig?: SEOConfig) {
    this.siteName = siteName;
    
    if (seoConfig) {
      this.seoGenerator = new SEOGenerator(seoConfig);
    }
  }
  
  setSEOConfig(config: SEOConfig) {
    this.seoGenerator = new SEOGenerator(config);
  }
  
  private generateHtmlHead(options: TemplateOptions): string {
    // Generate SEO metadata if generator is available
    if (this.seoGenerator) {
      const seoData: Partial<SEOMetadata> = {
        title: options.title,
        description: options.description,
        canonical: options.url,
        openGraph: {
          title: options.title,
          description: options.description,
          image: options.image,
          url: options.url,
        },
        twitter: {
          title: options.title,
          description: options.description,
          image: options.image,
        },
        ...options.seo
      };
      
      const metadata = this.seoGenerator.generate(seoData);
      const seoTags = this.seoGenerator.generateHTML(metadata);
      
      return `<!DOCTYPE html>
<html lang="${metadata.language || 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${seoTags}
  
  ${options.css ? `<style>${options.css}</style>` : ''}
</head>
<body>`;
    }
    
    // Fallback to simple head generation
    return htmlHead(options, this.siteName);
  }
  
  private getBaseCSS(): string {
    return '';
  }

  html(strings: TemplateStringsArray, ...values: any[]): string {
    return strings.reduce((result, str, i) => {
      const value = values[i] !== undefined ? values[i] : '';
      return result + str + value;
    }, '');
  }

  async streamJSX(
    element: any,
    options: TemplateOptions = {}
  ): Promise<Response> {
    // Convert JSX to HTML string
    const content = String(element);
    
    // Generate CSS for the content if not provided
    if (!options.css && options.inlineCSS !== false) {
      try {
        options.css = await generateCSS(content, { minify: true });
      } catch (error) {
        console.warn('Failed to generate CSS:', error);
        options.css = '';
      }
    }
    
    // Return a regular HTML response with the JSX content and generated CSS
    return this.page(content, options);
  }

  page(content: string, options: TemplateOptions = {}): Response {
    const html = `
      ${this.generateHtmlHead(options)}
      ${content}
      ${htmlFoot()}
    `;

    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=300',
        'X-Content-Type-Options': 'nosniff',
      }
    });
  }

  json(data: any, status: number = 200): Response {
    return new Response(JSON.stringify(data), {
      status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60, s-maxage=300',
      }
    });
  }

  error(message: string, status: number = 500): Response {
    const html = `
      ${htmlHead({ title: 'Error' }, this.siteName)}
      <main>
        <h1>Error ${status}</h1>
        <p>${message}</p>
      </main>
      ${htmlFoot()}
    `;

    return new Response(html, {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
      }
    });
  }
}

function htmlHead(options: TemplateOptions, siteName: string): string {
  const title = options.title ? `${options.title} | ${siteName}` : siteName;
  const description = options.description || 'Built with MediaFlare';
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${description}">
  
  <!-- Open Graph -->
  <meta property="og:title" content="${options.title || siteName}">
  <meta property="og:description" content="${description}">
  ${options.image ? `<meta property="og:image" content="${options.image}">` : ''}
  ${options.url ? `<meta property="og:url" content="${options.url}">` : ''}
  <meta property="og:site_name" content="${siteName}">
  
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${options.title || siteName}">
  <meta name="twitter:description" content="${description}">
  ${options.image ? `<meta name="twitter:image" content="${options.image}">` : ''}
  
  ${options.css ? `<style>${options.css}</style>` : ''}
</head>
<body>`;
}

function htmlFoot(): string {
  return `
</body>
</html>`;
}