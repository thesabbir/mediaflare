import { MediaFlareEnv, MediaFlareConfig } from './types';

export interface EnvConfig {
  // Environment variables
  NODE_ENV?: string;
  ENVIRONMENT?: string;
  LOG_LEVEL?: 'debug' | 'info' | 'warn' | 'error';
  
  // Feature flags
  ENABLE_ANALYTICS?: boolean;
  ENABLE_CACHING?: boolean;
  ENABLE_ADMIN?: boolean;
  ENABLE_DEBUG?: boolean;
  
  // Performance settings
  CACHE_TTL?: number;
  REQUEST_TIMEOUT?: number;
  MAX_BODY_SIZE?: number;
  
  // Security settings
  ALLOWED_ORIGINS?: string;
  API_RATE_LIMIT?: number;
  JWT_SECRET?: string;
  
  // External services
  WEBHOOK_URL?: string;
  ANALYTICS_ID?: string;
  SENTRY_DSN?: string;
  
  // Custom settings
  [key: string]: any;
}

export class ConfigManager {
  private env: MediaFlareEnv;
  private config: MediaFlareConfig;
  private envConfig: EnvConfig;
  
  constructor(env: MediaFlareEnv, config: MediaFlareConfig = {}) {
    this.env = env;
    this.config = config;
    this.envConfig = this.loadEnvConfig();
  }
  
  private loadEnvConfig(): EnvConfig {
    // Load environment variables from the Cloudflare Worker environment
    const envConfig: EnvConfig = {};
    
    // Standard environment variables
    envConfig.NODE_ENV = this.getEnvVar('NODE_ENV', 'production');
    envConfig.ENVIRONMENT = this.getEnvVar('ENVIRONMENT', 'production');
    envConfig.LOG_LEVEL = this.getEnvVar('LOG_LEVEL', 'info') as any;
    
    // Feature flags
    envConfig.ENABLE_ANALYTICS = this.getBooleanEnv('ENABLE_ANALYTICS', true);
    envConfig.ENABLE_CACHING = this.getBooleanEnv('ENABLE_CACHING', true);
    envConfig.ENABLE_ADMIN = this.getBooleanEnv('ENABLE_ADMIN', true);
    envConfig.ENABLE_DEBUG = this.getBooleanEnv('ENABLE_DEBUG', envConfig.NODE_ENV === 'development');
    
    // Performance settings
    envConfig.CACHE_TTL = this.getNumberEnv('CACHE_TTL', 3600); // 1 hour
    envConfig.REQUEST_TIMEOUT = this.getNumberEnv('REQUEST_TIMEOUT', 30000); // 30 seconds
    envConfig.MAX_BODY_SIZE = this.getNumberEnv('MAX_BODY_SIZE', 1024 * 1024); // 1MB
    
    // Security settings
    envConfig.ALLOWED_ORIGINS = this.getEnvVar('ALLOWED_ORIGINS');
    envConfig.API_RATE_LIMIT = this.getNumberEnv('API_RATE_LIMIT', 100);
    envConfig.JWT_SECRET = this.getEnvVar('JWT_SECRET');
    
    // External services
    envConfig.WEBHOOK_URL = this.getEnvVar('WEBHOOK_URL');
    envConfig.ANALYTICS_ID = this.getEnvVar('ANALYTICS_ID');
    envConfig.SENTRY_DSN = this.getEnvVar('SENTRY_DSN');
    
    return envConfig;
  }
  
  private getEnvVar(key: string, defaultValue?: string): string | undefined {
    // Try to get from the Cloudflare Worker environment
    const value = (this.env as any)[key] || defaultValue;
    return value;
  }
  
  private getBooleanEnv(key: string, defaultValue: boolean = false): boolean {
    const value = this.getEnvVar(key);
    if (value === undefined) return defaultValue;
    return value.toLowerCase() === 'true' || value === '1';
  }
  
  private getNumberEnv(key: string, defaultValue: number = 0): number {
    const value = this.getEnvVar(key);
    if (value === undefined) return defaultValue;
    const num = parseInt(value, 10);
    return isNaN(num) ? defaultValue : num;
  }
  
  // Get configuration value with fallback hierarchy:
  // 1. Environment variable
  // 2. Config object
  // 3. Default value
  get<T = any>(key: string, defaultValue?: T): T {
    // Check environment config first
    if (this.envConfig.hasOwnProperty(key)) {
      return this.envConfig[key] as T;
    }
    
    // Check nested config object
    const configValue = this.getNestedValue(this.config, key);
    if (configValue !== undefined) {
      return configValue as T;
    }
    
    return defaultValue as T;
  }
  
  private getNestedValue(obj: any, path: string): any {
    const keys = path.split('.');
    let current = obj;
    
    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return undefined;
      }
    }
    
    return current;
  }
  
  // Environment-specific getters
  isDevelopment(): boolean {
    return this.get('NODE_ENV') === 'development' || this.get('ENVIRONMENT') === 'development';
  }
  
  isProduction(): boolean {
    return this.get('NODE_ENV') === 'production' || this.get('ENVIRONMENT') === 'production';
  }
  
  isTest(): boolean {
    return this.get('NODE_ENV') === 'test' || this.get('ENVIRONMENT') === 'test';
  }
  
  // Feature flag helpers
  isFeatureEnabled(feature: string): boolean {
    const key = `ENABLE_${feature.toUpperCase()}`;
    return this.get<boolean>(key, false);
  }
  
  // Get site configuration
  getSite(): NonNullable<MediaFlareConfig['site']> {
    return {
      name: this.get('site.name', 'MediaFlare Site'),
      domain: this.get('site.domain'),
      description: this.get('site.description', 'A MediaFlare site')
    };
  }
  
  // Get cache configuration
  getCache(): NonNullable<MediaFlareConfig['cache']> {
    return {
      default: this.get('cache.default', this.get('CACHE_TTL', 3600)),
      static: this.get('cache.static', this.get('CACHE_TTL', 86400))
    };
  }
  
  // Get CORS configuration
  getCORS(): NonNullable<MediaFlareConfig['cors']> {
    const allowedOrigins = this.get<string>('ALLOWED_ORIGINS');
    const origin = allowedOrigins ? allowedOrigins.split(',').map(o => o.trim()) : '*';
    
    return {
      origin,
      methods: this.get('cors.methods', ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']),
      allowedHeaders: this.get('cors.allowedHeaders', ['Content-Type', 'Authorization']),
      credentials: this.get('cors.credentials', false),
      maxAge: this.get('cors.maxAge', 86400)
    };
  }
  
  // Get rate limiting configuration
  getRateLimit(): any {
    const globalLimit = this.get('API_RATE_LIMIT', 100);
    
    // Return objects compatible with RateLimitConfig from @mediaflare/security
    return {
      enabled: this.get('rateLimit.enabled', true),
      requests: globalLimit,
      window: 15 * 60 * 1000,
      global: this.get('rateLimit.global', {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: globalLimit,
        message: 'Too many requests, please try again later.'
      }),
      api: this.get('rateLimit.api', {
        windowMs: 15 * 60 * 1000, // 15 minutes  
        max: globalLimit,
        message: 'API rate limit exceeded. Please try again in a few minutes.'
      }),
      uploads: this.get('rateLimit.uploads', {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 10,
        message: 'Upload rate limit exceeded. Please try again later.'
      })
    };
  }
  
  // Validation
  validate(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // Validate required environment variables in production
    if (this.isProduction()) {
      const required = ['JWT_SECRET'];
      for (const key of required) {
        if (!this.get(key)) {
          errors.push(`Missing required environment variable: ${key}`);
        }
      }
    }
    
    // Validate numeric values
    const numericFields = ['CACHE_TTL', 'REQUEST_TIMEOUT', 'MAX_BODY_SIZE', 'API_RATE_LIMIT'];
    for (const field of numericFields) {
      const value = this.get(field);
      if (value !== undefined && (isNaN(value) || value < 0)) {
        errors.push(`Invalid numeric value for ${field}: ${value}`);
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
  
  // Debug information
  debug(): Record<string, any> {
    if (!this.isDevelopment()) {
      return { message: 'Debug info only available in development' };
    }
    
    return {
      environment: {
        NODE_ENV: this.get('NODE_ENV'),
        ENVIRONMENT: this.get('ENVIRONMENT'),
        isDevelopment: this.isDevelopment(),
        isProduction: this.isProduction()
      },
      features: {
        analytics: this.isFeatureEnabled('analytics'),
        caching: this.isFeatureEnabled('caching'),
        admin: this.isFeatureEnabled('admin'),
        debug: this.isFeatureEnabled('debug')
      },
      config: {
        site: this.getSite(),
        cache: this.getCache(),
        cors: this.getCORS()
      },
      validation: this.validate()
    };
  }
}

// Helper function to create config manager
export function createConfig(env: MediaFlareEnv, config?: MediaFlareConfig): ConfigManager {
  return new ConfigManager(env, config);
}

// Configuration validation decorator
export function validateConfig(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value;
  
  descriptor.value = function(this: any, ...args: any[]) {
    if (this.configManager) {
      const validation = this.configManager.validate();
      if (!validation.valid) {
        throw new Error(`Configuration validation failed: ${validation.errors.join(', ')}`);
      }
    }
    return originalMethod.apply(this, args);
  };
  
  return descriptor;
}