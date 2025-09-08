// MQL - MediaFlare Query Language
// MongoDB-compatible query language powered by Mingo

import { Query, Aggregator } from 'mingo';
import { ContentManager } from './content';
import { MediaFlareEnv } from './types';

export interface MQLQuery {
  // MongoDB-style query
  filter?: Record<string, any>;
  projection?: Record<string, any>;
  sort?: Record<string, number>;
  limit?: number;
  skip?: number;
  // Or aggregation pipeline
  pipeline?: any[];
}

export interface MQLResult {
  data: any;
  meta?: {
    count?: number;
    time?: number;
    total?: number;
  };
}

export class MQL {
  private contentManager: ContentManager;
  private env: MediaFlareEnv;

  constructor(contentManager: ContentManager, env: MediaFlareEnv) {
    this.contentManager = contentManager;
    this.env = env;
  }

  /**
   * Execute a MongoDB-style query or aggregation pipeline
   * 
   * @example
   * // Simple query
   * mql.execute({ _type: "article", featured: true })
   * 
   * // With options
   * mql.execute(
   *   { _type: "article" },
   *   { 
   *     projection: { title: 1, author: 1 },
   *     sort: { published_at: -1 },
   *     limit: 10
   *   }
   * )
   * 
   * // Aggregation pipeline
   * mql.execute([
   *   { $match: { _type: "article" } },
   *   { $sort: { published_at: -1 } },
   *   { $limit: 10 }
   * ])
   */
  async execute(
    query: Record<string, any> | any[],
    options: any = {}
  ): Promise<MQLResult> {
    const startTime = Date.now();
    
    try {
      let result: any;
      
      if (Array.isArray(query)) {
        // Aggregation pipeline
        result = await this.aggregate(query);
      } else {
        // MongoDB-style query object
        result = await this.find(query, options);
      }
      
      return {
        data: result,
        meta: {
          count: Array.isArray(result) ? result.length : 1,
          time: Date.now() - startTime
        }
      };
    } catch (error: any) {
      throw new Error(`MQL Error: ${error.message}`);
    }
  }

  /**
   * Find documents matching a MongoDB-style query
   */
  async find(
    filter: Record<string, any> = {},
    options: {
      projection?: Record<string, any>;
      sort?: Record<string, number>;
      limit?: number;
      skip?: number;
    } = {}
  ): Promise<any[]> {
    // Get all data from content manager
    const allData = await this.getAllData();
    
    // Apply MongoDB query using mingo
    const query = new Query(filter);
    
    // Find matching documents
    let results = query.find(allData).all();
    
    // Apply sort
    if (options.sort) {
      results = results.sort((a: any, b: any) => {
        for (const [field, order] of Object.entries(options.sort!)) {
          const aVal = a[field];
          const bVal = b[field];
          const comp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
          const result = order === -1 ? -comp : comp;
          if (result !== 0) return result;
        }
        return 0;
      });
    }
    
    // Apply skip
    if (options.skip) {
      results = results.slice(options.skip);
    }
    
    // Apply limit
    if (options.limit) {
      results = results.slice(0, options.limit);
    }
    
    // Apply projection manually if specified
    if (options.projection) {
      results = results.map((doc: any) => {
        const projected: any = {};
        for (const [field, include] of Object.entries(options.projection!)) {
          if (include) {
            projected[field] = doc[field];
          }
        }
        return projected;
      });
    }
    
    return results;
  }

  /**
   * Execute an aggregation pipeline
   */
  async aggregate(pipeline: any[]): Promise<any[]> {
    // Get all data from content manager
    const allData = await this.getAllData();
    
    // Run aggregation pipeline using mingo
    const aggregator = new Aggregator(pipeline);
    return aggregator.run(allData);
  }

  /**
   * Find a single document
   */
  async findOne(
    filter: Record<string, any>,
    options: { projection?: Record<string, any> } = {}
  ): Promise<any> {
    const results = await this.find(filter, { ...options, limit: 1 });
    return results[0] || null;
  }

  /**
   * Count documents matching a query
   */
  async count(filter: Record<string, any> = {}): Promise<number> {
    const allData = await this.getAllData();
    const query = new Query(filter);
    return query.find(allData).count();
  }

  /**
   * Get distinct values for a field
   */
  async distinct(field: string, filter: Record<string, any> = {}): Promise<any[]> {
    const results = await this.find(filter, {
      projection: { [field]: 1 }
    });
    
    const values = new Set(results.map(r => r[field]).filter(v => v !== undefined));
    return Array.from(values);
  }

  /**
   * Get all data from content manager with _type field added
   */
  private async getAllData(): Promise<any[]> {
    const api = this.contentManager.getAPI();
    const allData: any[] = [];
    
    for (const [contentType, typeApi] of Object.entries(api)) {
      const items = await (typeApi as any).list({ limit: 10000 });
      // Add _type field to each item for filtering
      allData.push(...items.map((item: any) => ({
        ...item,
        _type: contentType
      })));
    }
    
    return allData;
  }

}

// Export MongoDB-style query builder helpers
export const mql = {
  // Query builders for common patterns
  all: (type: string) => ({ _type: type }),
  
  byId: (type: string, id: string) => ({ _type: type, id: id }),
  
  bySlug: (type: string, slug: string) => ({ _type: type, slug: slug }),
  
  featured: (type: string) => ({ _type: type, featured: true }),
  
  recent: (type: string, limit: number = 10) => ({
    filter: { _type: type },
    sort: { published_at: -1 },
    limit
  }),
  
  byCategory: (type: string, category: string) => ({
    _type: type,
    category: category
  }),
  
  // MongoDB operators for convenience
  operators: {
    gt: (value: any) => ({ $gt: value }),
    gte: (value: any) => ({ $gte: value }),
    lt: (value: any) => ({ $lt: value }),
    lte: (value: any) => ({ $lte: value }),
    ne: (value: any) => ({ $ne: value }),
    in: (values: any[]) => ({ $in: values }),
    nin: (values: any[]) => ({ $nin: values }),
    exists: (exists: boolean = true) => ({ $exists: exists }),
    regex: (pattern: string, flags?: string) => ({ $regex: pattern, $options: flags }),
    
    // Logical operators
    and: (...conditions: any[]) => ({ $and: conditions }),
    or: (...conditions: any[]) => ({ $or: conditions }),
    not: (condition: any) => ({ $not: condition }),
  },
  
  // Aggregation pipeline stages
  pipeline: {
    match: (filter: any) => ({ $match: filter }),
    project: (fields: any) => ({ $project: fields }),
    sort: (fields: any) => ({ $sort: fields }),
    limit: (n: number) => ({ $limit: n }),
    skip: (n: number) => ({ $skip: n }),
    group: (spec: any) => ({ $group: spec }),
    unwind: (path: string) => ({ $unwind: path }),
    lookup: (spec: any) => ({ $lookup: spec }),
    count: (field: string = 'count') => ({ $count: field }),
  }
};