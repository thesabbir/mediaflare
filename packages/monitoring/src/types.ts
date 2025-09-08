/// <reference types="@cloudflare/workers-types" />

import { Context } from 'hono';

export interface MediaFlareEnv {
  D1?: D1Database;
  KV?: KVNamespace;
  MEDIA?: R2Bucket;
  SERVICE?: Fetcher;
  DB?: D1Database; // Alias for D1
  BUCKET?: R2Bucket; // Alias for MEDIA
}

export interface MediaFlareContext extends Context {
  env: MediaFlareEnv;
}

export type RouteHandler = (c: MediaFlareContext) => Response | Promise<Response>;

// Content API interface for scheduler
export interface ContentAPI {
  [key: string]: any; // Allow dynamic access
  update(type: string, id: string, data: any): Promise<void>;
  delete(type: string, id: string): Promise<void>;
  find(type: string, query: any): Promise<any[]>;
}