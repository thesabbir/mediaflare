// UnoCSS Integration for MediaFlare
// Generates CSS on-demand for edge runtime

import { createGenerator, type UserConfig } from '@unocss/core';
import presetUno from '@unocss/preset-uno';
import presetWind from '@unocss/preset-wind';

export interface CSSOptions {
  cache?: boolean;
  minify?: boolean;
}

// UnoCSS configuration
const unoConfig: UserConfig = {
  presets: [
    // @ts-ignore - preset types may not match exactly
    presetUno(),
    // @ts-ignore - preset types may not match exactly
    presetWind(),
  ],
  theme: {
    colors: {
      primary: {
        50: '#f0f9ff',
        500: '#3b82f6',
        600: '#2563eb',
        700: '#1d4ed8',
        900: '#1e3a8a',
      },
      accent: {
        50: '#f0fdfa',
        500: '#14b8a6',
        600: '#0d9488',
        700: '#0f766e',
        900: '#134e4a',
      }
    },
  },
  shortcuts: {
    // MediaFlare specific shortcuts
    'btn': 'inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm transition-colors duration-150',
    'btn-primary': 'btn text-white bg-primary-600 hover:bg-primary-700',
    'btn-secondary': 'btn text-gray-700 bg-white border-gray-300 hover:bg-gray-50',
    'btn-danger': 'btn text-white bg-red-600 hover:bg-red-700',
    
    'card': 'bg-white rounded-lg shadow-md overflow-hidden',
    'card-header': 'px-6 py-4 border-b border-gray-200',
    'card-body': 'px-6 py-4',
    'card-footer': 'px-6 py-4 border-t border-gray-200 bg-gray-50',
    
    'form-group': 'mb-6',
    'form-label': 'block text-sm font-medium text-gray-700 mb-2',
    'form-control': 'block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm',
    
    'container': 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
  },
};

export class CSSGenerator {
  private generator: any = null;
  private cssCache: Map<string, string> = new Map();
  private initialized: boolean = false;

  constructor() {
    // Generator will be initialized on first use
  }

  private async init() {
    if (this.initialized) return;
    
    try {
      // Create the UnoCSS generator (it returns a Promise)
      this.generator = await createGenerator(unoConfig);
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize UnoCSS:', error);
      this.initialized = true; // Mark as initialized even on error to prevent repeated attempts
    }
  }

  /**
   * Hash content for caching
   */
  private hashContent(content: string): string {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  /**
   * Extract CSS classes from HTML/JSX content
   */
  private extractClasses(content: string): Set<string> {
    const classRegex = /class(?:Name)?=["']([^"']*)["']/g;
    const classes = new Set<string>();
    
    let match;
    while ((match = classRegex.exec(content)) !== null) {
      const classStr = match[1];
      // Split by whitespace and add each class
      classStr.split(/\s+/).filter(Boolean).forEach(cls => classes.add(cls));
    }
    
    return classes;
  }

  /**
   * Generate CSS for given content
   */
  async generateCSS(content: string, options: CSSOptions = {}): Promise<string> {
    // Ensure generator is initialized
    await this.init();
    
    if (!this.generator) {
      console.warn('UnoCSS generator not available');
      return '';
    }
    
    const cacheKey = options.cache !== false ? this.hashContent(content) : null;
    
    // Check cache first
    if (cacheKey && this.cssCache.has(cacheKey)) {
      return this.cssCache.get(cacheKey)!;
    }

    try {
      // Extract classes from content
      const classes = this.extractClasses(content);
      
      if (classes.size === 0) {
        return '';
      }

      // Generate CSS using UnoCSS
      // Join classes into a string as UnoCSS expects
      const classString = Array.from(classes).join(' ');
      const result = await this.generator.generate(classString);
      
      let css = result.css || '';

      // Minify CSS if requested
      if (options.minify !== false && css) {
        css = this.minifyCSS(css);
      }

      // Cache result if enabled
      if (cacheKey && css) {
        this.cssCache.set(cacheKey, css);
      }

      return css;
    } catch (error) {
      console.error('Failed to generate CSS:', error);
      return '';
    }
  }

  /**
   * Generate CSS for specific classes
   */
  async generateCSSForClasses(classes: string[], options: CSSOptions = {}): Promise<string> {
    await this.init();
    
    if (!this.generator) {
      return '';
    }

    try {
      const classString = classes.join(' ');
      const result = await this.generator.generate(classString);
      let css = result.css || '';

      if (options.minify !== false && css) {
        css = this.minifyCSS(css);
      }

      return css;
    } catch (error) {
      console.error('Failed to generate CSS for classes:', error);
      return '';
    }
  }

  /**
   * Minify CSS
   */
  private minifyCSS(css: string): string {
    return css
      .replace(/\/\*[\s\S]*?\*\//g, '') // Remove comments
      .replace(/\s+/g, ' ') // Collapse whitespace
      .replace(/\s*([{}:;,])\s*/g, '$1') // Remove whitespace around special chars
      .trim();
  }

  /**
   * Add custom CSS
   */
  addCustomCSS(css: string): string {
    return this.minifyCSS(css);
  }
}

// Export singleton instance
const cssGenerator = new CSSGenerator();

export async function generateCSS(content: string, options: CSSOptions = {}): Promise<string> {
  return cssGenerator.generateCSS(content, options);
}

export async function generateCSSForClasses(classes: string[], options: CSSOptions = {}): Promise<string> {
  return cssGenerator.generateCSSForClasses(classes, options);
}

export function addCustomCSS(css: string): string {
  return cssGenerator.addCustomCSS(css);
}