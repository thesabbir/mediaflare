/// <reference types="@cloudflare/workers-types" />

import { Context } from 'hono';

export interface MediaFlareEnv {
  D1?: D1Database;
  KV?: KVNamespace;
  MEDIA?: R2Bucket;
  SERVICE?: Fetcher;
  DB?: D1Database; // Alias for D1
  ENVIRONMENT?: string;
  [key: string]: any; // Allow additional env vars
}

export interface MediaFlareContext extends Context {
  env: MediaFlareEnv;
  request: Request;
  content?: any; // Content API
  user?: any; // Authenticated user
  params?: Record<string, string>;
  query?: Record<string, string>;
  [key: string]: any; // Allow additional properties
}

export type RouteHandler = (c: MediaFlareContext) => Response | Promise<Response>;

export interface Route {
  path: string;
  handler: RouteHandler;
  method?: string; // Also allow single method
  methods?: string[];
}

export interface RequestContext {
  request: Request;
  env: MediaFlareEnv;
  params?: Record<string, string>;
}

export interface MediaFlareConfig {
  site?: {
    name?: string;
    domain?: string;
    description?: string;
  };
  content?: Record<string, any>;
  admin?: {
    enabled?: boolean;
    path?: string;
  };
  seo?: any;
  health?: any;
  rateLimit?: any;
  cors?: any;
  audit?: any;
  scheduler?: any;
}