import { Router } from './router';
import { RouteHandler, MediaFlareContext, MediaFlareEnv } from './types';
import { Renderer } from '@mediaflare/renderer';

// Component props for JSX components
export interface ComponentProps {
  app?: any;
  env: MediaFlareEnv;
  content?: any;
  user?: any;
  params?: Record<string, string>;
  query?: Record<string, string>;
  loaderData?: any;
  children?: any;
}

export interface PageModule {
  default?: (props: ComponentProps) => any; // JSX components receive props, not Context
  GET?: RouteHandler;
  POST?: RouteHandler;
  PUT?: RouteHandler;
  DELETE?: RouteHandler;
  loader?: (context: MediaFlareContext) => Promise<any>; // Loaders receive full context
  meta?: (data?: any) => { title?: string; description?: string };
}

export interface FileRoute {
  path: string;
  module: PageModule;
  layout?: PageModule;
}

export interface FileRouterOptions {
  pagesDir?: string;
  layouts?: Map<string, PageModule>;
}

export class FileRouter {
  private routes: Map<string, FileRoute> = new Map();
  private layouts: Map<string, PageModule> = new Map();
  private renderer: Renderer;
  private app: any; // Reference to MediaFlare instance

  constructor(renderer: Renderer, app: any, options?: FileRouterOptions) {
    this.renderer = renderer;
    this.app = app;
    if (options?.layouts) {
      this.layouts = options.layouts;
    }
  }

  /**
   * Register a page module for a given file path
   * Converts file paths to route patterns:
   * - pages/index.tsx -> /
   * - pages/about.tsx -> /about
   * - pages/blog/index.tsx -> /blog
   * - pages/blog/[slug].tsx -> /blog/:slug
   * - pages/api/articles.ts -> /api/articles
   * - pages/admin/[[...path]].tsx -> /admin/* (catch-all)
   */
  registerPage(filePath: string, module: PageModule) {
    const route = this.filePathToRoute(filePath);
    
    // Find the nearest layout
    const layout = this.findLayout(filePath);
    
    this.routes.set(route, {
      path: route,
      module,
      layout
    });
  }

  /**
   * Register a layout module
   * Layouts apply to all pages in the same directory and subdirectories
   */
  registerLayout(filePath: string, module: PageModule) {
    const dir = this.getDirectory(filePath);
    this.layouts.set(dir, module);
  }

  /**
   * Convert file path to route pattern
   */
  private filePathToRoute(filePath: string): string {
    // Remove pages/ prefix and file extension
    let route = filePath
      .replace(/^pages\//, '')
      .replace(/\.(tsx?|jsx?)$/, '');

    // Handle index files
    route = route.replace(/\/index$|^index$/, '') || '/';

    // Convert [...param] to * (catch-all)
    route = route.replace(/\[\.\.\.(.*?)\]/g, '*');

    // Convert [[...param]] to * (optional catch-all)
    route = route.replace(/\[\[\.\.\.(.*?)\]\]/g, '*');

    // Convert [param] to :param
    route = route.replace(/\[(.*?)\]/g, ':$1');

    // Ensure route starts with /
    if (!route.startsWith('/')) {
      route = '/' + route;
    }

    return route;
  }

  /**
   * Find the nearest layout for a file path
   */
  private findLayout(filePath: string): PageModule | undefined {
    const segments = filePath.split('/');
    segments.pop(); // Remove the file name

    // Check from current directory up to root
    while (segments.length > 0) {
      const dir = segments.join('/');
      const layout = this.layouts.get(dir);
      if (layout) {
        return layout;
      }
      segments.pop();
    }

    // Check root layout
    return this.layouts.get('');
  }

  /**
   * Get directory from file path
   */
  private getDirectory(filePath: string): string {
    const segments = filePath.split('/');
    
    // Remove the file name
    if (segments[segments.length - 1].includes('.')) {
      segments.pop();
    }
    
    // Remove pages/ prefix
    if (segments[0] === 'pages') {
      segments.shift();
    }
    
    return segments.join('/');
  }

  /**
   * Apply routes to a Router instance
   */
  applyToRouter(router: Router) {
    for (const [route, fileRoute] of this.routes) {
      const { module, layout } = fileRoute;

      // Register HTTP method handlers
      if (module.GET) {
        router.get(route, this.createHandler(module.GET, module, layout));
      }
      if (module.POST) {
        router.post(route, this.createHandler(module.POST, module, layout));
      }
      if (module.PUT) {
        router.put(route, this.createHandler(module.PUT, module, layout));
      }
      if (module.DELETE) {
        router.delete(route, this.createHandler(module.DELETE, module, layout));
      }

      // Register default handler (for pages with JSX components)
      if (module.default) {
        router.get(route, this.createPageHandler(module, layout));
      }
    }
  }

  /**
   * Create a handler that wraps the module handler
   */
  private createHandler(
    handler: RouteHandler,
    module: PageModule,
    layout?: PageModule
  ): RouteHandler {
    return async (context: MediaFlareContext) => {
      // Add app reference to context
      context.app = this.app;
      
      // Run loader if available
      let loaderData;
      if (module.loader) {
        loaderData = await module.loader(context);
      }

      // Add loader data to context
      context.loaderData = loaderData;

      return handler(context);
    };
  }

  /**
   * Create a page handler for JSX components
   */
  private createPageHandler(
    module: PageModule,
    layout?: PageModule
  ): RouteHandler {
    return async (context: MediaFlareContext) => {
      // Add app reference to context
      context.app = this.app;
      
      // Run loader if available
      let loaderData;
      if (module.loader) {
        loaderData = await module.loader(context);
      }

      // Get meta data
      const meta = module.meta ? module.meta(loaderData) : {};

      // Create props object for components (they expect plain objects, not Hono Context)
      const componentProps = {
        app: this.app,
        env: context.env,
        content: context.content,
        user: context.user,
        params: context.params,
        query: context.query,
        loaderData
      };

      // Render the page component
      const Page = module.default!;
      const pageContent = await Page(componentProps);

      // Apply layout if available
      let content = pageContent;
      if (layout?.default) {
        const Layout = layout.default;
        content = await Layout({
          ...componentProps,
          children: pageContent
        });
      }

      // Render with streaming
      return this.renderer.streamJSX(content, meta);
    };
  }

  /**
   * Get all registered routes (for debugging/inspection)
   */
  getRoutes(): Map<string, FileRoute> {
    return new Map(this.routes);
  }
}

/**
 * Helper function to import all pages from a directory
 * This would be used at build time to generate the route manifest
 */
export function collectPages(
  pages: Record<string, PageModule>
): Map<string, PageModule> {
  const pageModules = new Map<string, PageModule>();
  
  for (const [path, module] of Object.entries(pages)) {
    pageModules.set(path, module);
  }
  
  return pageModules;
}