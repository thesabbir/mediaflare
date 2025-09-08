import { MediaFlareEnv } from './types';

export interface RateLimitConfig {
  windowMs: number;  // Time window in milliseconds
  max: number;       // Maximum requests per window
  keyGenerator?: (request: Request) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  message?: string;
  statusCode?: number;
  headers?: boolean;
  standardHeaders?: boolean; // Enable standard rate limit headers
  legacyHeaders?: boolean;   // Enable X-RateLimit-* headers
}

export interface RateLimitInfo {
  limit: number;
  used: number;
  remaining: number;
  reset: Date;
  retryAfter?: number;
}

export interface RateLimitEntry {
  count: number;
  resetTime: number;
}

export class RateLimiter {
  private config: Required<RateLimitConfig>;
  
  constructor(config: RateLimitConfig) {
    this.config = {
      windowMs: config.windowMs,
      max: config.max,
      keyGenerator: config.keyGenerator || this.defaultKeyGenerator,
      skipSuccessfulRequests: config.skipSuccessfulRequests || false,
      skipFailedRequests: config.skipFailedRequests || false,
      message: config.message || 'Too many requests, please try again later.',
      statusCode: config.statusCode || 429,
      headers: config.headers !== false,
      standardHeaders: config.standardHeaders !== false,
      legacyHeaders: config.legacyHeaders || false
    };
  }

  private defaultKeyGenerator(request: Request): string {
    const url = new URL(request.url);
    const forwarded = request.headers.get('cf-connecting-ip') || 
                     request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip');
    
    // Use Cloudflare's connecting IP if available, otherwise fallback to origin
    if (forwarded) {
      return forwarded.split(',')[0].trim();
    }
    
    // In development/testing, use a combination of user-agent and referer
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const referer = request.headers.get('referer') || url.origin;
    return `${userAgent}-${referer}`.substring(0, 100);
  }

  async middleware(env: MediaFlareEnv) {
    return async (request: Request, next: () => Promise<Response>): Promise<Response> => {
      const key = this.config.keyGenerator(request);
      const rateLimitKey = `ratelimit:${key}`;
      
      // Get current rate limit info
      const info = await this.getRateLimitInfo(env, rateLimitKey);
      
      // Check if limit exceeded
      if (info.remaining <= 0 && info.used >= info.limit) {
        return this.createLimitExceededResponse(info);
      }

      // Process the request
      let response: Response;
      try {
        response = await next();
        
        // Increment counter only if not skipping successful requests
        if (!this.config.skipSuccessfulRequests || response.status >= 400) {
          await this.increment(env, rateLimitKey, info.reset);
          info.used++;
          info.remaining = Math.max(0, info.limit - info.used);
        }
      } catch (error) {
        // Increment counter only if not skipping failed requests
        if (!this.config.skipFailedRequests) {
          await this.increment(env, rateLimitKey, info.reset);
          info.used++;
          info.remaining = Math.max(0, info.limit - info.used);
        }
        throw error;
      }

      // Add rate limit headers
      if (this.config.headers) {
        response = this.addRateLimitHeaders(response, info);
      }

      return response;
    };
  }

  private async getRateLimitInfo(env: MediaFlareEnv, key: string): Promise<RateLimitInfo> {
    if (!env.KV) {
      // If no KV store available, return default info (no limiting)
      return {
        limit: this.config.max,
        used: 0,
        remaining: this.config.max,
        reset: new Date(Date.now() + this.config.windowMs)
      };
    }

    const now = Date.now();
    const resetTime = now + this.config.windowMs;
    
    try {
      const stored = await env.KV.get(key, 'json') as RateLimitEntry | null;
      
      if (!stored || stored.resetTime <= now) {
        // No entry or expired entry
        return {
          limit: this.config.max,
          used: 0,
          remaining: this.config.max,
          reset: new Date(resetTime)
        };
      }
      
      return {
        limit: this.config.max,
        used: stored.count,
        remaining: Math.max(0, this.config.max - stored.count),
        reset: new Date(stored.resetTime),
        retryAfter: stored.resetTime > now ? Math.ceil((stored.resetTime - now) / 1000) : undefined
      };
    } catch (error) {
      console.error('Rate limiter KV error:', error);
      // On error, allow the request (fail open)
      return {
        limit: this.config.max,
        used: 0,
        remaining: this.config.max,
        reset: new Date(resetTime)
      };
    }
  }

  private async increment(env: MediaFlareEnv, key: string, resetTime: Date): Promise<void> {
    if (!env.KV) return;

    const now = Date.now();
    const resetTimestamp = resetTime.getTime();
    
    try {
      const stored = await env.KV.get(key, 'json') as RateLimitEntry | null;
      
      let newCount = 1;
      let newResetTime = resetTimestamp;
      
      if (stored && stored.resetTime > now) {
        newCount = stored.count + 1;
        newResetTime = stored.resetTime;
      }
      
      const entry: RateLimitEntry = {
        count: newCount,
        resetTime: newResetTime
      };
      
      // Store with TTL slightly longer than the window to handle clock skew
      const ttl = Math.ceil((newResetTime - now) / 1000) + 60;
      await env.KV.put(key, JSON.stringify(entry), { expirationTtl: ttl });
    } catch (error) {
      console.error('Rate limiter increment error:', error);
      // Fail silently to not block requests
    }
  }

  private createLimitExceededResponse(info: RateLimitInfo): Response {
    const headers = new Headers();
    headers.set('Content-Type', 'application/json');
    
    if (this.config.headers) {
      this.setRateLimitHeaders(headers, info);
    }

    if (info.retryAfter) {
      headers.set('Retry-After', info.retryAfter.toString());
    }

    const body = {
      error: 'Rate limit exceeded',
      message: this.config.message,
      limit: info.limit,
      remaining: info.remaining,
      reset: info.reset.toISOString(),
      retryAfter: info.retryAfter
    };

    return new Response(JSON.stringify(body), {
      status: this.config.statusCode,
      headers
    });
  }

  private addRateLimitHeaders(response: Response, info: RateLimitInfo): Response {
    const headers = new Headers(response.headers);
    this.setRateLimitHeaders(headers, info);

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }

  private setRateLimitHeaders(headers: Headers, info: RateLimitInfo): void {
    if (this.config.standardHeaders) {
      headers.set('RateLimit-Limit', info.limit.toString());
      headers.set('RateLimit-Remaining', info.remaining.toString());
      headers.set('RateLimit-Reset', Math.ceil(info.reset.getTime() / 1000).toString());
    }

    if (this.config.legacyHeaders) {
      headers.set('X-RateLimit-Limit', info.limit.toString());
      headers.set('X-RateLimit-Remaining', info.remaining.toString());
      headers.set('X-RateLimit-Reset', Math.ceil(info.reset.getTime() / 1000).toString());
    }
  }

  // Static factory methods for common configurations
  static perMinute(max: number, config: Partial<RateLimitConfig> = {}): RateLimiter {
    return new RateLimiter({
      windowMs: 60 * 1000, // 1 minute
      max,
      ...config
    });
  }

  static perHour(max: number, config: Partial<RateLimitConfig> = {}): RateLimiter {
    return new RateLimiter({
      windowMs: 60 * 60 * 1000, // 1 hour
      max,
      ...config
    });
  }

  static perDay(max: number, config: Partial<RateLimitConfig> = {}): RateLimiter {
    return new RateLimiter({
      windowMs: 24 * 60 * 60 * 1000, // 24 hours
      max,
      ...config
    });
  }

  // Create API-specific rate limiter
  static forAPI(config: Partial<RateLimitConfig> = {}): RateLimiter {
    return new RateLimiter({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100,
      message: 'API rate limit exceeded. Please try again in a few minutes.',
      keyGenerator: (request) => {
        // Use API key if available, otherwise fall back to IP
        const apiKey = request.headers.get('x-api-key') || 
                      request.headers.get('authorization');
        
        if (apiKey) {
          return `api:${apiKey}`;
        }
        
        return RateLimiter.prototype.defaultKeyGenerator(request);
      },
      ...config
    });
  }

  // Create upload-specific rate limiter
  static forUploads(config: Partial<RateLimitConfig> = {}): RateLimiter {
    return new RateLimiter({
      windowMs: 60 * 60 * 1000, // 1 hour
      max: 10,
      message: 'Upload rate limit exceeded. Please try again later.',
      ...config
    });
  }
}