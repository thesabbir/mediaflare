/// <reference types="@cloudflare/workers-types" />

import { FieldDefinition, InferContentType } from './schema';

export interface ContentTypeDefinition {
  fields: Record<string, FieldDefinition>;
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
}

export interface MediaFlareContext {
  env: MediaFlareEnv;
  content?: any;
  user?: any;
  params?: Record<string, string>;
  query?: Record<string, string>;
}

export type ContentType = Record<string, ContentTypeDefinition>;
export type { InferContentType };

// Additional types needed by content.ts
export interface ContentConfig {
  [key: string]: ContentTypeDefinition;
}

export interface ContentTypeAPI<T = any> {
  find(query?: any): Promise<T[]>;
  findOne(query: any): Promise<T | null>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
  count(query?: any): Promise<number>;
  aggregate(pipeline: any[]): Promise<any[]>;
}

export interface ListOptions {
  limit?: number;
  offset?: number;
  sort?: Record<string, 1 | -1>;
  where?: any;
  orderBy?: string;
  order?: 'asc' | 'desc';
}