import { Route, RequestContext, RouteHandler, MediaFlareContext } from './types';

export class Router {
  private routes: Route[] = [];
  private basePattern = new URLPattern({ pathname: '/:path*' });

  add(method: string, path: string, handler: RouteHandler) {
    this.routes.push({ method, path, handler });
  }

  get(path: string, handler: RouteHandler) {
    this.add('GET', path, handler);
  }

  post(path: string, handler: RouteHandler) {
    this.add('POST', path, handler);
  }

  put(path: string, handler: RouteHandler) {
    this.add('PUT', path, handler);
  }

  delete(path: string, handler: RouteHandler) {
    this.add('DELETE', path, handler);
  }

  async handle(request: Request, ctx: Omit<RequestContext, 'request' | 'params' | 'query'>): Promise<Response | null> {
    const url = new URL(request.url);
    const method = request.method;

    for (const route of this.routes) {
      if (route.method !== method && route.method !== 'ALL') continue;

      const pattern = new URLPattern({ pathname: route.path });
      const match = pattern.exec(url);

      if (match) {
        const params = match.pathname.groups || {};
        const query = new URLSearchParams(url.search);
        
        // The handler expects MediaFlareContext, but we have a RequestContext
        // We need to pass the actual Hono context (ctx) which should be MediaFlareContext
        // Add our custom properties to it
        const mediaFlareContext = ctx as MediaFlareContext;
        mediaFlareContext.params = params as Record<string, string>;
        // Convert URLSearchParams to plain object
        const queryObj: Record<string, string> = {};
        query.forEach((value, key) => {
          queryObj[key] = value;
        });
        mediaFlareContext.query = queryObj;
        mediaFlareContext.content = (ctx as any).Content || {};

        try {
          const response = await route.handler(mediaFlareContext);
          return response;
        } catch (error) {
          console.error('Route handler error:', error);
          return new Response('Internal Server Error', { status: 500 });
        }
      }
    }

    return null;
  }

  match(request: Request): Route | null {
    const url = new URL(request.url);
    const method = request.method;

    for (const route of this.routes) {
      if (route.method !== method && route.method !== 'ALL') continue;

      const pattern = new URLPattern({ pathname: route.path });
      const match = pattern.exec(url);

      if (match) {
        return route;
      }
    }

    return null;
  }
}