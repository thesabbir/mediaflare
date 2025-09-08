// Development tools for MediaFlare
import { generateCSS, generateCSSForClasses } from './css';

export interface DevConfig {
  hmr?: boolean;
  cssWatch?: boolean;
  port?: number;
}

export class DevTools {
  private config: DevConfig;

  constructor(config: DevConfig = {}) {
    this.config = {
      hmr: true,
      cssWatch: true,
      port: 3000,
      ...config
    };
  }

  /**
   * Generate CSS for development with all common classes pre-loaded
   */
  async generateDevCSS(): Promise<string> {
    // Pre-generate common CSS classes for better development experience
    const devClasses = [
      // Layout
      'flex', 'grid', 'block', 'inline', 'inline-block', 'hidden',
      'container', 'mx-auto', 'w-full', 'h-full',
      
      // Spacing
      'p-0', 'p-1', 'p-2', 'p-3', 'p-4', 'p-5', 'p-6', 'p-8',
      'm-0', 'm-1', 'm-2', 'm-3', 'm-4', 'm-5', 'm-6', 'm-8',
      'px-4', 'py-2', 'py-4', 'py-8', 'mb-2', 'mb-4', 'mb-6', 'mb-8',
      'mt-4', 'mt-8', 'mr-2', 'ml-4',
      
      // Colors
      'text-white', 'text-black', 'text-gray-50', 'text-gray-100', 'text-gray-200',
      'text-gray-300', 'text-gray-400', 'text-gray-500', 'text-gray-600',
      'text-gray-700', 'text-gray-800', 'text-gray-900',
      'bg-white', 'bg-black', 'bg-gray-50', 'bg-gray-100', 'bg-gray-200',
      'bg-gray-300', 'bg-gray-400', 'bg-gray-500', 'bg-gray-600',
      'bg-gray-700', 'bg-gray-800', 'bg-gray-900',
      'bg-primary-50', 'bg-primary-500', 'bg-primary-600', 'bg-primary-700',
      'text-primary-600', 'text-primary-700',
      
      // Typography
      'text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl',
      'font-normal', 'font-medium', 'font-semibold', 'font-bold',
      'text-left', 'text-center', 'text-right',
      'capitalize', 'uppercase', 'lowercase',
      
      // Borders
      'border', 'border-0', 'border-2', 'border-t', 'border-b', 'border-l', 'border-r',
      'border-gray-200', 'border-gray-300', 'border-gray-400',
      'rounded', 'rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-full',
      
      // Flexbox & Grid
      'flex-1', 'flex-col', 'flex-row', 'flex-wrap',
      'items-center', 'items-start', 'items-end', 'items-stretch',
      'justify-center', 'justify-start', 'justify-end', 'justify-between', 'justify-around',
      'gap-1', 'gap-2', 'gap-3', 'gap-4', 'gap-6', 'gap-8',
      'grid-cols-1', 'grid-cols-2', 'grid-cols-3', 'grid-cols-4', 'grid-cols-12',
      'sm:grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-4',
      
      // Responsive
      'sm:block', 'md:block', 'lg:block',
      'sm:text-sm', 'md:text-base', 'lg:text-lg',
      'sm:p-4', 'md:p-6', 'lg:p-8',
      
      // Effects
      'shadow', 'shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-xl',
      'hover:shadow-lg', 'hover:bg-gray-100', 'hover:text-primary-600',
      'transition', 'duration-150', 'duration-300',
      
      // Positioning
      'relative', 'absolute', 'fixed', 'static', 'sticky',
      'top-0', 'bottom-0', 'left-0', 'right-0',
      'z-10', 'z-20', 'z-50',
      
      // Sizing
      'w-4', 'w-6', 'w-8', 'w-12', 'w-16', 'w-20', 'w-24', 'w-32',
      'h-4', 'h-6', 'h-8', 'h-12', 'h-16', 'h-20', 'h-24', 'h-32',
      'max-w-xs', 'max-w-sm', 'max-w-md', 'max-w-lg', 'max-w-xl',
      'max-w-2xl', 'max-w-4xl', 'max-w-7xl',
      
      // Overflow
      'overflow-hidden', 'overflow-auto', 'overflow-x-auto', 'overflow-y-auto',
      
      // Cursor
      'cursor-pointer', 'cursor-default', 'cursor-not-allowed',
    ];

    // Generate CSS for dev classes
    const css = await generateCSSForClasses(devClasses, { minify: false });
    return css;
  }

  /**
   * Generate hot reload script for development
   */
  generateHMRScript(): string {
    if (!this.config.hmr) return '';

    return `
      <script>
        // MediaFlare HMR
        let hmrSocket;
        function connectHMR() {
          try {
            hmrSocket = new WebSocket('ws://localhost:${this.config.port}/hmr');
            
            hmrSocket.onopen = () => {
              console.log('[MediaFlare] HMR connected');
            };
            
            hmrSocket.onmessage = (event) => {
              const data = JSON.parse(event.data);
              
              if (data.type === 'reload') {
                console.log('[MediaFlare] Reloading page...');
                window.location.reload();
              }
              
              if (data.type === 'css-update') {
                console.log('[MediaFlare] Updating CSS...');
                updateCSS(data.css);
              }
            };
            
            hmrSocket.onclose = () => {
              console.log('[MediaFlare] HMR disconnected, retrying...');
              setTimeout(connectHMR, 1000);
            };
            
            hmrSocket.onerror = (error) => {
              console.warn('[MediaFlare] HMR error:', error);
            };
          } catch (error) {
            setTimeout(connectHMR, 1000);
          }
        }
        
        function updateCSS(newCSS) {
          let styleEl = document.getElementById('mediaflare-hmr-css');
          if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'mediaflare-hmr-css';
            document.head.appendChild(styleEl);
          }
          styleEl.textContent = newCSS;
        }
        
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', connectHMR);
        } else {
          connectHMR();
        }
      </script>
    `;
  }

  /**
   * CSS class validation for development
   */
  async validateCSS(content: string): Promise<{ valid: string[]; invalid: string[]; }> {
    const classRegex = /class(?:Name)?=["']([^"']*)["']/g;
    const allClasses = new Set<string>();
    
    let match;
    while ((match = classRegex.exec(content)) !== null) {
      const classStr = match[1];
      classStr.split(/\s+/).filter(Boolean).forEach(cls => allClasses.add(cls));
    }

    // Use generateCSSForClasses to validate which classes produce CSS
    const result = await generateCSSForClasses(Array.from(allClasses));
    
    // For simplicity, assume all classes that generate CSS are valid
    // In reality, we'd check which classes UnoCSS actually matched
    const valid = result ? Array.from(allClasses) : [];
    const invalid: string[] = [];
    
    return { valid, invalid };
  }

  /**
   * Performance analysis for CSS generation
   */
  async analyzeCSS(content: string): Promise<{
    classCount: number;
    generatedSize: number;
    generationTime: number;
    suggestions: string[];
  }> {
    const start = Date.now();
    const { generateCSS } = await import('./css');
    
    const css = await generateCSS(content, { minify: true });
    const generationTime = Date.now() - start;
    
    const classRegex = /class(?:Name)?=["']([^"']*)["']/g;
    let classCount = 0;
    let match;
    
    while ((match = classRegex.exec(content)) !== null) {
      classCount += match[1].split(/\s+/).filter(Boolean).length;
    }
    
    const suggestions: string[] = [];
    if (classCount > 100) {
      suggestions.push('Consider using component-based styling to reduce class count');
    }
    if (css.length > 50000) {
      suggestions.push('Generated CSS is large - consider code splitting');
    }
    if (generationTime > 100) {
      suggestions.push('CSS generation is slow - check for complex selectors');
    }
    
    return {
      classCount,
      generatedSize: css.length,
      generationTime,
      suggestions
    };
  }
}

/**
 * Create a dev tools instance with default config
 */
export function createDevTools(config?: DevConfig): DevTools {
  return new DevTools(config);
}

/**
 * Inject development helpers into HTML
 */
export async function injectDevHelpers(html: string, config: DevConfig = {}): Promise<string> {
  const devTools = new DevTools(config);
  
  // Add HMR script before closing body tag
  const hmrScript = devTools.generateHMRScript();
  if (hmrScript) {
    html = html.replace('</body>', `${hmrScript}</body>`);
  }
  
  return html;
}