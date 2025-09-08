/// <reference types="@cloudflare/workers-types" />

import { Context } from 'hono';

export interface ContentTypeDefinition {
  fields: Record<string, any>;
  admin?: {
    list?: {
      columns: string[];
    };
    form?: {
      sections?: Array<{
        title: string;
        fields: string[];
      }>;
    };
  };
}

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
  content?: any;
  user?: any;
  params?: Record<string, string>;
  query?: Record<string, string>;
}

export type RouteHandler = (c: MediaFlareContext) => Response | Promise<Response>;

export interface MediaFlareConfig {
  site?: {
    name?: string;
    domain?: string;
    description?: string;
  };
  content?: Record<string, ContentTypeDefinition>;
  admin?: {
    enabled?: boolean;
    path?: string;
    auth?: {
      users?: Array<{
        username: string;
        password: string;
        role?: string;
      }>;
      secret?: string;
    };
  };
  seo?: {
    siteName?: string;
    siteUrl?: string;
    defaultTitle?: string;
    defaultDescription?: string;
    defaultImage?: string;
    twitterHandle?: string;
    facebookAppId?: string;
    language?: string;
    themeColor?: string;
    author?: string;
  };
  health?: {
    enabled?: boolean;
    path?: string;
    checks?: string[];
  };
  rateLimit?: {
    enabled?: boolean;
    requests?: number;
    window?: number;
    global?: {
      requests?: number;
      window?: number;
    };
    api?: {
      requests?: number;
      window?: number;
    };
  };
  cors?: {
    origin?: string | string[] | ((origin: string) => boolean);
    methods?: string[];
    headers?: string[];
    allowedHeaders?: string[];
    credentials?: boolean;
    maxAge?: number;
  };
  audit?: {
    enabled?: boolean;
    storage?: 'kv' | 'd1';
    retention?: number;
  };
  scheduler?: {
    enabled?: boolean;
    timezone?: string;
  };
  cache?: {
    enabled?: boolean;
    ttl?: number;
    [key: string]: any;
  };
}