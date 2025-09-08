import { Router, FileRouter, PageModule } from '@mediaflare/router';
import { ContentManager, MQL, mql } from '@mediaflare/content';
import { Auth, CORS, CORSOptions, RateLimiter, RateLimitConfig } from '@mediaflare/security';
import { Renderer } from '@mediaflare/renderer';
import { MediaFlareConfig, MediaFlareEnv, MediaFlareContext, RouteHandler } from './types';
import { HealthMonitor, ErrorHandler, setGlobalErrorHandler, ContentScheduler, AuditLogger, AuditConfig } from '@mediaflare/monitoring';
import { ConfigManager } from './config';

export class MediaFlare {
  private router: Router;
  private contentManager: ContentManager;
  private mql: MQL;
  private auth: Auth;
  private adminRouteSetup?: (router: Router) => void;
  private renderer: Renderer;
  private fileRouter: FileRouter;
  private config: MediaFlareConfig;
  private cors?: CORS;
  private health: HealthMonitor;
  private configManager?: ConfigManager;
  private rateLimiter?: RateLimiter;
  private apiRateLimiter?: RateLimiter;
  private errorHandler: ErrorHandler;
  private scheduler?: ContentScheduler;
  private auditLogger?: AuditLogger;

  constructor(config: MediaFlareConfig = {}) {
    this.config = config;
    this.router = new Router();
    this.contentManager = new ContentManager({} as MediaFlareEnv);
    
    // Set up renderer with SEO configuration
    const seoConfig = config.seo ? {
      siteName: config.seo.siteName || config.site?.name || 'MediaFlare Site',
      siteUrl: config.seo.siteUrl || config.site?.domain || 'https://example.com',
      defaultTitle: config.seo.defaultTitle || config.site?.name || 'MediaFlare Site',
      defaultDescription: config.seo.defaultDescription || config.site?.description || 'Built with MediaFlare',
      defaultImage: config.seo.defaultImage,
      twitterHandle: config.seo.twitterHandle,
      facebookAppId: config.seo.facebookAppId,
      language: config.seo.language || 'en',
      themeColor: config.seo.themeColor,
      author: config.seo.author
    } : undefined;
    
    this.renderer = new Renderer(config.site?.name, seoConfig);
    this.fileRouter = new FileRouter(this.renderer, this);
    this.mql = new MQL(this.contentManager, {} as MediaFlareEnv);
    this.auth = new Auth();
    this.health = new HealthMonitor();
    
    // Set up error handling
    this.errorHandler = new ErrorHandler({
      isDevelopment: config.site?.name?.includes('dev') || false,
      enableStackTraces: true,
      logErrors: true
    });
    setGlobalErrorHandler(this.errorHandler);
    
    // Set up CORS if configured
    if (config.cors) {
      this.cors = new CORS(config.cors);
    }
    
    // Admin UI will be set up via plugin if needed
    
    // Set up the unified API
    this.setupAPI();
  }

  private setupAPI() {
    // Single unified API endpoint with ACL
    this.router.post('/api', async (ctx: MediaFlareContext) => {
      const { request } = ctx;
      const token = this.auth.getToken(request);
      const body = await request.json() as any;
      
      // Check operation type
      const operation = this.getOperationType(body);
      
      // Check permission
      if (!this.auth.can(token, operation)) {
        return new Response(JSON.stringify({ 
          error: `Unauthorized: Token lacks ${operation} permission` 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      try {
        // Handle different operations
        switch (operation) {
          case 'read':
            // Execute MongoDB-style query
            const result = await this.mql.execute(
              body.query, 
              body.options || {}
            );
            return new Response(JSON.stringify(result), {
              headers: { 
                'Content-Type': 'application/json',
                'Cache-Control': operation === 'read' ? 'public, max-age=60' : 'no-cache'
              }
            });

          case 'create':
            // Create new content
            const createResult = await this.handleCreate(body);
            return new Response(JSON.stringify(createResult), {
              status: 201,
              headers: { 'Content-Type': 'application/json' }
            });

          case 'update':
            // Update existing content
            const updateResult = await this.handleUpdate(body);
            return new Response(JSON.stringify(updateResult), {
              headers: { 'Content-Type': 'application/json' }
            });

          case 'delete':
            // Delete content
            const deleteResult = await this.handleDelete(body);
            return new Response(JSON.stringify(deleteResult), {
              headers: { 'Content-Type': 'application/json' }
            });

          default:
            throw new Error('Unknown operation');
        }
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });


    // Token management endpoint (admin only)
    this.router.post('/api/tokens', async (ctx: MediaFlareContext) => {
      const { request } = ctx;
      const token = this.auth.getToken(request);
      
      // Only admin can create tokens
      if (token !== 'admin') {
        return new Response(JSON.stringify({ 
          error: 'Only admin can manage tokens' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const body = await request.json() as any;
      this.auth.addToken(body);
      
      return new Response(JSON.stringify({ 
        message: 'Token created',
        token: body.id 
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
    });

    // Health check endpoints
    this.router.get('/health', async (ctx: MediaFlareContext) => {
      const health = await this.health.checkAll(ctx.env);
      return this.health.createResponse(health, false);
    });

    this.router.get('/health/detailed', async (ctx: MediaFlareContext) => {
      const health = await this.health.checkAll(ctx.env);
      return this.health.createResponse(health, true);
    });

    this.router.get('/health/liveness', async (ctx: MediaFlareContext) => {
      return this.health.liveness();
    });

    this.router.get('/health/readiness', async (ctx: MediaFlareContext) => {
      return this.health.readiness(ctx.env);
    });

    // Status endpoint
    this.router.get('/status', async (ctx: MediaFlareContext) => {
      return new Response(JSON.stringify({
        service: 'MediaFlare',
        version: '0.1.0',
        environment: ctx.env.ENVIRONMENT || 'unknown',
        timestamp: new Date().toISOString(),
        uptime: Date.now()
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    // Configuration debug endpoint (development only)
    this.router.get('/config/debug', async (ctx: MediaFlareContext) => {
      const configManager = new ConfigManager(ctx.env, this.config);
      if (!configManager.isDevelopment()) {
        return new Response(JSON.stringify({ 
          error: 'Debug endpoint only available in development' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      return new Response(JSON.stringify(configManager.debug(), null, 2), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    // SEO endpoints
    this.router.get('/sitemap.xml', async (ctx: MediaFlareContext) => {
      // Generate basic sitemap
      const configManager = new ConfigManager(ctx.env, this.config);
      const siteUrl = configManager.get('seo.siteUrl') || configManager.get('site.domain') || 'https://example.com';
      
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
      
      return new Response(sitemap, {
        headers: { 
          'Content-Type': 'application/xml',
          'Cache-Control': 'public, max-age=3600'
        }
      });
    });

    this.router.get('/robots.txt', async (ctx: MediaFlareContext) => {
      const configManager = new ConfigManager(ctx.env, this.config);
      const siteUrl = configManager.get('seo.siteUrl') || configManager.get('site.domain') || 'https://example.com';
      
      const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml`;
      
      return new Response(robotsTxt, {
        headers: { 
          'Content-Type': 'text/plain',
          'Cache-Control': 'public, max-age=86400'
        }
      });
    });

    // Scheduler endpoints
    this.router.post('/api/schedule', async (ctx: MediaFlareContext) => {
      const { request } = ctx;
      const token = this.auth.getToken(request);
      
      if (!this.auth.can(token, 'create')) {
        return new Response(JSON.stringify({ 
          error: 'Unauthorized: Token lacks create permission' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      if (!this.scheduler) {
        const Content = this.contentManager.getAPI();
        this.scheduler = new ContentScheduler(ctx.env, Content as any);
      }

      try {
        const body = await request.json() as any;
        const { action, contentType, contentId, scheduledFor, data } = body;
        
        let jobId: string;
        const scheduleDate = new Date(scheduledFor);
        
        switch (action) {
          case 'publish':
            jobId = await this.scheduler.schedulePublish(contentType, contentId, scheduleDate);
            break;
          case 'unpublish':
            jobId = await this.scheduler.scheduleUnpublish(contentType, contentId, scheduleDate);
            break;
          case 'delete':
            jobId = await this.scheduler.scheduleDelete(contentType, contentId, scheduleDate);
            break;
          case 'update':
            jobId = await this.scheduler.scheduleUpdate(contentType, contentId, scheduleDate, data);
            break;
          default:
            throw new Error(`Unknown action: ${action}`);
        }
        
        return new Response(JSON.stringify({ 
          success: true,
          jobId,
          scheduledFor: scheduleDate.toISOString()
        }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });

    this.router.get('/api/schedule', async (ctx: MediaFlareContext) => {
      const token = this.auth.getToken(ctx.request);
      
      if (!this.auth.can(token, 'read')) {
        return new Response(JSON.stringify({ 
          error: 'Unauthorized' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      if (!this.scheduler) {
        const Content = this.contentManager.getAPI();
        this.scheduler = new ContentScheduler(ctx.env, Content as any);
      }

      try {
        const jobs = await this.scheduler.getAllJobs();
        return new Response(JSON.stringify(jobs), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });

    this.router.delete('/api/schedule/:jobId', async (ctx: MediaFlareContext) => {
      const token = this.auth.getToken(ctx.request);
      
      if (!this.auth.can(token, 'delete')) {
        return new Response(JSON.stringify({ 
          error: 'Unauthorized' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      if (!this.scheduler) {
        const Content = this.contentManager.getAPI();
        this.scheduler = new ContentScheduler(ctx.env, Content as any);
      }

      try {
        const jobId = ctx.params?.jobId as string;
        const success = await this.scheduler.cancel(jobId);
        
        return new Response(JSON.stringify({ 
          success,
          message: success ? 'Job canceled' : 'Job not found or cannot be canceled'
        }), {
          status: success ? 200 : 404,
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });

    // Cron endpoint for processing scheduled jobs
    this.router.post('/api/cron/scheduler', async (ctx: MediaFlareContext) => {
      // This should be called by a cron service like Cloudflare Cron Triggers
      if (!this.scheduler) {
        const Content = this.contentManager.getAPI();
        this.scheduler = new ContentScheduler(ctx.env, Content as any);
      }

      try {
        await this.scheduler.processPendingJobs();
        return new Response(JSON.stringify({ 
          success: true,
          timestamp: new Date().toISOString()
        }), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message,
          timestamp: new Date().toISOString()
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });

    // Audit logging endpoints
    this.router.get('/api/audit/events', async (ctx: MediaFlareContext) => {
      const token = this.auth.getToken(ctx.request);
      
      if (!this.auth.can(token, 'read') || token !== 'admin') {
        return new Response(JSON.stringify({ 
          error: 'Admin access required' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      if (!this.auditLogger) {
        this.auditLogger = new AuditLogger(ctx.env, this.config.audit || {});
      }

      try {
        const url = new URL(ctx.request.url);
        const params = url.searchParams;
        
        const options = {
          limit: parseInt(params.get('limit') || '100'),
          offset: parseInt(params.get('offset') || '0'),
          userId: params.get('userId') || undefined,
          action: params.get('action') || undefined,
          resource: params.get('resource') || undefined,
          success: params.get('success') ? params.get('success') === 'true' : undefined,
          startDate: params.get('startDate') ? new Date(params.get('startDate')!) : undefined,
          endDate: params.get('endDate') ? new Date(params.get('endDate')!) : undefined
        };
        
        const events = await this.auditLogger.getEvents(options);
        return new Response(JSON.stringify(events), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });

    this.router.get('/api/audit/stats', async (ctx: MediaFlareContext) => {
      const token = this.auth.getToken(ctx.request);
      
      if (!this.auth.can(token, 'read') || token !== 'admin') {
        return new Response(JSON.stringify({ 
          error: 'Admin access required' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      if (!this.auditLogger) {
        this.auditLogger = new AuditLogger(ctx.env, this.config.audit || {});
      }

      try {
        const url = new URL(ctx.request.url);
        const days = parseInt(url.searchParams.get('days') || '30');
        
        const stats = await this.auditLogger.getStats(days);
        return new Response(JSON.stringify(stats), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });

    this.router.post('/api/audit/cleanup', async (ctx: MediaFlareContext) => {
      const token = this.auth.getToken(ctx.request);
      
      if (token !== 'admin') {
        return new Response(JSON.stringify({ 
          error: 'Admin access required' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      if (!this.auditLogger) {
        this.auditLogger = new AuditLogger(ctx.env, this.config.audit || {});
      }

      try {
        const cleaned = await this.auditLogger.cleanup();
        return new Response(JSON.stringify({ 
          success: true,
          cleaned
        }), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error: any) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    });
  }

  private getOperationType(body: any): 'create' | 'read' | 'update' | 'delete' {
    // Determine operation from request body
    if (body.query) return 'read';
    if (body.create) return 'create';
    if (body.update) return 'update';
    if (body.delete) return 'delete';
    return 'read'; // Default to read
  }

  private async handleCreate(body: any): Promise<any> {
    const { type, data } = body.create;
    const api = this.contentManager.getAPI();
    
    if (!api[type]) {
      throw new Error(`Content type "${type}" not found`);
    }

    const result = await api[type].create(data);
    return { data: result };
  }

  private async handleUpdate(body: any): Promise<any> {
    const { type, id, data } = body.update;
    const api = this.contentManager.getAPI();
    
    if (!api[type]) {
      throw new Error(`Content type "${type}" not found`);
    }

    const result = await api[type].update(id, data);
    return { data: result };
  }

  private async handleDelete(body: any): Promise<any> {
    const { type, id } = body.delete;
    const api = this.contentManager.getAPI();
    
    if (!api[type]) {
      throw new Error(`Content type "${type}" not found`);
    }

    await api[type].delete(id);
    return { success: true };
  }

  // Add custom tokens
  addToken(token: any) {
    this.auth.addToken(token);
    return this;
  }

  // Public methods for custom routes
  page(path: string, handler: RouteHandler) {
    this.router.get(path, handler);
    return this;
  }

  /**
   * Register pages from file-based routing
   * @param pages - Map of file paths to page modules
   * @example
   * app.pages({
   *   'pages/index.tsx': indexModule,
   *   'pages/about.tsx': aboutModule,
   *   'pages/blog/[slug].tsx': blogPostModule
   * })
   */
  pages(pages: Record<string, PageModule>) {
    // Register layouts first
    for (const [path, module] of Object.entries(pages)) {
      if (path.includes('_layout')) {
        this.fileRouter.registerLayout(path, module);
      }
    }

    // Then register pages
    for (const [path, module] of Object.entries(pages)) {
      if (!path.includes('_layout')) {
        this.fileRouter.registerPage(path, module);
      }
    }

    // Apply all routes to the router
    this.fileRouter.applyToRouter(this.router);
    return this;
  }

  /**
   * Register a single page module
   */
  registerPage(filePath: string, module: PageModule) {
    this.fileRouter.registerPage(filePath, module);
    this.fileRouter.applyToRouter(this.router);
    return this;
  }

  /**
   * Register a layout module
   */
  registerLayout(filePath: string, module: PageModule) {
    this.fileRouter.registerLayout(filePath, module);
    return this;
  }

  /**
   * Execute a MongoDB-style query
   * @example
   * // Simple query
   * app.query({ _type: "article", featured: true })
   * 
   * // With options
   * app.query({ _type: "article" }, { sort: { published_at: -1 }, limit: 10 })
   * 
   * // Aggregation pipeline
   * app.query([
   *   { $match: { _type: "article" } },
   *   { $group: { _id: "$category", count: { $sum: 1 } } }
   * ])
   */
  async query(
    filter: Record<string, any> | any[],
    options?: { 
      projection?: Record<string, any>;
      sort?: Record<string, number>;
      limit?: number;
      skip?: number;
    }
  ): Promise<any> {
    return this.mql.execute(filter, options || {});
  }
  
  /**
   * Execute an aggregation pipeline
   */
  async aggregate(pipeline: any[]): Promise<any> {
    return this.mql.execute(pipeline);
  }

  get render() {
    return this.renderer;
  }

  // Getter methods for plugin integration
  getContentTypes() {
    return this.config.content || {};
  }

  getMQL() {
    return this.mql;
  }

  getAuth() {
    return this.auth;
  }

  getRouter() {
    return this.router;
  }

  // Plugin registration method
  registerPlugin(plugin: any) {
    // If plugin has a generateRoutes method, call it with our router
    if (plugin && typeof plugin.generateRoutes === 'function') {
      plugin.generateRoutes(this.router);
    }
  }

  async fetch(request: Request, env: MediaFlareEnv, ctx: ExecutionContext): Promise<Response> {
    try {
      // Initialize config manager for this request
      const configManager = new ConfigManager(env, this.config);
      
      // Update error handler with environment info
      this.errorHandler = new ErrorHandler({
        isDevelopment: configManager.isDevelopment(),
        enableStackTraces: configManager.isDevelopment(),
        logErrors: true
      });
      
      // Set up rate limiting
      const rateLimitConfig = this.config.rateLimit || configManager.getRateLimit();
      const url = new URL(request.url);
      
      let rateLimiter: RateLimiter | undefined;
      
      // Choose appropriate rate limiter based on path
      if (url.pathname.startsWith('/api/')) {
        if (!this.apiRateLimiter && rateLimitConfig.api) {
          this.apiRateLimiter = new RateLimiter(rateLimitConfig.api);
        }
        rateLimiter = this.apiRateLimiter;
      } else if (rateLimitConfig.global) {
        if (!this.rateLimiter) {
          this.rateLimiter = new RateLimiter(rateLimitConfig.global);
        }
        rateLimiter = this.rateLimiter;
      }
      
      // Set up CORS if not already configured
      let cors = this.cors;
      if (!cors && (this.config.cors || configManager.get('ALLOWED_ORIGINS'))) {
        const corsConfig = this.config.cors || configManager.getCORS();
        cors = new CORS(corsConfig);
      }
      
      // Apply rate limiting and CORS middleware
      let handler = () => this.handleRequest(request, env, ctx);
      
      // Apply CORS first (outermost)
      if (cors) {
        const corsMiddleware = cors.middleware();
        const originalHandler = handler;
        handler = () => corsMiddleware(request, originalHandler);
      }
      
      // Apply rate limiting (innermost)
      if (rateLimiter) {
        const rateLimitMiddleware = await rateLimiter.middleware(env);
        const originalHandler = handler;
        handler = () => rateLimitMiddleware(request, originalHandler);
      }
      
      return await handler();
    } catch (error) {
      // Global error handling
      const errorContext = {
        request,
        env,
        timestamp: new Date().toISOString(),
        userAgent: request.headers.get('user-agent') || undefined,
        ip: request.headers.get('cf-connecting-ip') || 
             request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
             undefined
      };
      
      return this.errorHandler.handle(error as Error, errorContext);
    }
  }
  
  private async handleRequest(request: Request, env: MediaFlareEnv, ctx: ExecutionContext): Promise<Response> {
    // Initialize configuration manager with environment
    this.configManager = new ConfigManager(env, this.config);
    
    // Initialize audit logger
    if (!this.auditLogger) {
      const auditConfig = this.config.audit || this.configManager.get('audit') || {};
      this.auditLogger = new AuditLogger(env, auditConfig);
    }
    
    // Validate configuration
    const validation = this.configManager.validate();
    if (!validation.valid) {
      console.error('Configuration validation failed:', validation.errors);
      await this.auditLogger.logSystem('config_validation_failed', { errors: validation.errors }, false);
    }
    
    // Update managers with env
    this.contentManager = new ContentManager(env);
    this.mql = new MQL(this.contentManager, env);
    
    if (this.config.content) {
      this.contentManager.define(this.config.content);
    }

    // Auto-migrate
    if (env.DB) {
      try {
        await this.contentManager.migrate();
      } catch (error: any) {
        console.error('Migration error:', error);
      }
    }

    const Content = this.contentManager.getAPI();

    // Handle routes
    const response = await this.router.handle(request, {
      env,
      Content: Content as any
    } as any);

    if (response) {
      return response;
    }

    return this.renderer.error('Not found', 404);
  }

  export() {
    return {
      fetch: this.fetch.bind(this)
    };
  }
}

// Export query helpers
export { mql };