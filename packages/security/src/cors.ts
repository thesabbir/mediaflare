export interface CORSOptions {
  origin?: string | string[] | boolean | ((origin: string) => boolean);
  methods?: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  credentials?: boolean;
  maxAge?: number;
  preflightContinue?: boolean;
  optionsSuccessStatus?: number;
}

export class CORS {
  private options: CORSOptions;
  
  constructor(options: CORSOptions = {}) {
    this.options = {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      exposedHeaders: [],
      credentials: false,
      maxAge: 86400, // 24 hours
      preflightContinue: false,
      optionsSuccessStatus: 204,
      ...options
    };
  }
  
  middleware() {
    return async (request: Request, next: () => Promise<Response>): Promise<Response> => {
      const origin = request.headers.get('origin') || '';
      
      // Check if origin is allowed
      const allowedOrigin = this.isOriginAllowed(origin);
      
      // Handle preflight requests
      if (request.method === 'OPTIONS') {
        return this.handlePreflight(request, allowedOrigin);
      }
      
      // Process the actual request
      const response = await next();
      
      // Add CORS headers to response
      return this.addCORSHeaders(response, allowedOrigin, origin);
    };
  }
  
  private isOriginAllowed(origin: string): boolean {
    const { origin: allowedOrigin } = this.options;
    
    if (allowedOrigin === true || allowedOrigin === '*') {
      return true;
    }
    
    if (allowedOrigin === false) {
      return false;
    }
    
    if (typeof allowedOrigin === 'string') {
      return origin === allowedOrigin;
    }
    
    if (Array.isArray(allowedOrigin)) {
      return allowedOrigin.includes(origin);
    }
    
    if (typeof allowedOrigin === 'function') {
      return allowedOrigin(origin);
    }
    
    return false;
  }
  
  private handlePreflight(request: Request, allowedOrigin: boolean): Response {
    const headers = new Headers();
    
    if (allowedOrigin) {
      const origin = request.headers.get('origin') || '';
      
      if (this.options.origin === '*') {
        headers.set('Access-Control-Allow-Origin', '*');
      } else {
        headers.set('Access-Control-Allow-Origin', origin);
      }
      
      if (this.options.credentials) {
        headers.set('Access-Control-Allow-Credentials', 'true');
      }
      
      const requestMethod = request.headers.get('access-control-request-method');
      if (requestMethod && this.options.methods?.includes(requestMethod)) {
        headers.set('Access-Control-Allow-Methods', this.options.methods.join(', '));
      }
      
      const requestHeaders = request.headers.get('access-control-request-headers');
      if (requestHeaders && this.options.allowedHeaders) {
        const headerList = requestHeaders.split(',').map(h => h.trim());
        const allowedHeaderList = headerList.filter(h => 
          this.options.allowedHeaders!.some(allowed => 
            allowed.toLowerCase() === h.toLowerCase()
          )
        );
        
        if (allowedHeaderList.length > 0) {
          headers.set('Access-Control-Allow-Headers', allowedHeaderList.join(', '));
        }
      }
      
      if (this.options.maxAge) {
        headers.set('Access-Control-Max-Age', this.options.maxAge.toString());
      }
    }
    
    return new Response(null, {
      status: this.options.optionsSuccessStatus,
      headers
    });
  }
  
  private addCORSHeaders(response: Response, allowedOrigin: boolean, origin: string): Response {
    if (!allowedOrigin) {
      return response;
    }
    
    const headers = new Headers(response.headers);
    
    if (this.options.origin === '*') {
      headers.set('Access-Control-Allow-Origin', '*');
    } else {
      headers.set('Access-Control-Allow-Origin', origin);
    }
    
    if (this.options.credentials) {
      headers.set('Access-Control-Allow-Credentials', 'true');
    }
    
    if (this.options.exposedHeaders && this.options.exposedHeaders.length > 0) {
      headers.set('Access-Control-Expose-Headers', this.options.exposedHeaders.join(', '));
    }
    
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
  
  // Static method for quick setup
  static create(options?: CORSOptions) {
    return new CORS(options);
  }
  
  // Predefined configurations
  static permissive(): CORS {
    return new CORS({
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['*'],
      credentials: true
    });
  }
  
  static restrictive(allowedOrigins: string[]): CORS {
    return new CORS({
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false
    });
  }
  
  static development(): CORS {
    return new CORS({
      origin: ['http://localhost:3000', 'http://localhost:8787', 'http://127.0.0.1:3000'],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-API-Key'],
      credentials: true
    });
  }
}

// Utility function for simple CORS setup
export function cors(options?: CORSOptions) {
  return CORS.create(options).middleware();
}