import { ContentConfig, ContentTypeDefinition, ContentTypeAPI, ListOptions, MediaFlareEnv } from './types';
import { FieldDefinition } from './schema';

export class ContentManager {
  private config: ContentConfig = {};
  private env: MediaFlareEnv;
  private cache: Map<string, any> = new Map();

  constructor(env: MediaFlareEnv) {
    this.env = env;
  }

  define(config: ContentConfig) {
    this.config = config;
    return this;
  }

  getAPI() {
    const api: any = {};
    
    for (const [contentType, definition] of Object.entries(this.config)) {
      api[contentType] = new ContentTypeManager(
        contentType,
        definition,
        this.env
      );
    }

    return api;
  }

  async migrate() {
    if (!this.env.DB) return;

    for (const [contentType, definition] of Object.entries(this.config)) {
      const tableName = contentType.toLowerCase();
      const fields = Object.entries(definition.fields);
      
      const columns = [
        'id TEXT PRIMARY KEY',
        'created_at DATETIME DEFAULT CURRENT_TIMESTAMP',
        'updated_at DATETIME DEFAULT CURRENT_TIMESTAMP',
        ...fields.map(([name, field]) => this.fieldToSQL(name, field))
      ];

      const createTableSQL = `CREATE TABLE IF NOT EXISTS ${tableName} (${columns.join(', ')})`;

      try {
        await this.env.DB.exec(createTableSQL);
        
        // Create indexes for indexed fields
        for (const [name, field] of fields) {
          if (field.indexed) {
            const indexSQL = `CREATE INDEX IF NOT EXISTS idx_${tableName}_${name} ON ${tableName}(${name})`;
            await this.env.DB.exec(indexSQL);
          }
        }
      } catch (error) {
        console.error(`Failed to create table ${tableName}:`, error);
      }
    }
  }

  private fieldToSQL(name: string, field: FieldDefinition): string {
    const sqlType = field.sqlType;
    const constraints = [];
    
    // Check if field is required
    const isRequired = field.validation.some(v => v.type === 'required');
    if (isRequired) constraints.push('NOT NULL');
    
    if (field.unique) constraints.push('UNIQUE');
    
    // Handle default values
    if (field.defaultValue !== undefined) {
      if (typeof field.defaultValue === 'function') {
        // For functions like Date.now, use SQL defaults
        if (field.type === 'datetime') {
          constraints.push('DEFAULT CURRENT_TIMESTAMP');
        }
      } else {
        const defaultValue = typeof field.defaultValue === 'string' 
          ? `'${field.defaultValue}'` 
          : field.defaultValue;
        constraints.push(`DEFAULT ${defaultValue}`);
      }
    }

    return `${name} ${sqlType} ${constraints.join(' ')}`.trim();
  }
}

class ContentTypeManager<T = any> implements ContentTypeAPI<T> {
  constructor(
    private contentType: string,
    private definition: ContentTypeDefinition,
    private env: MediaFlareEnv
  ) {}

  private get tableName() {
    return this.contentType.toLowerCase();
  }

  async get(id: string): Promise<T | null> {
    if (!this.env.DB) return null;

    // Check KV cache first
    if (this.env.KV) {
      const cached = await this.env.KV.get(`content:${this.tableName}:${id}`, 'json');
      if (cached) return cached as T;
    }

    const result = await this.env.DB.prepare(
      `SELECT * FROM ${this.tableName} WHERE id = ?`
    ).bind(id).first();

    if (result && this.env.KV) {
      // Cache for 5 minutes
      await this.env.KV.put(
        `content:${this.tableName}:${id}`,
        JSON.stringify(result),
        { expirationTtl: 300 }
      );
    }

    return result as T;
  }

  async list(options: ListOptions = {}): Promise<T[]> {
    if (!this.env.DB) return [];

    const {
      limit = 10,
      offset = 0,
      orderBy = 'created_at',
      order = 'desc',
      where = {}
    } = options;

    let query = `SELECT * FROM ${this.tableName}`;
    const bindings: any[] = [];

    // Add WHERE clauses
    const whereConditions = Object.entries(where).map(([key, value]) => {
      bindings.push(value);
      return `${key} = ?`;
    });

    if (whereConditions.length > 0) {
      query += ` WHERE ${whereConditions.join(' AND ')}`;
    }

    query += ` ORDER BY ${orderBy} ${order.toUpperCase()}`;
    query += ` LIMIT ? OFFSET ?`;
    bindings.push(limit, offset);

    const results = await this.env.DB.prepare(query)
      .bind(...bindings)
      .all();

    return results.results as T[];
  }

  async create(data: Partial<T>): Promise<T> {
    if (!this.env.DB) throw new Error('Database not configured');

    const id = crypto.randomUUID();
    const processedData: any = { ...data };
    
    // Apply field transformations and auto-generation
    for (const [name, field] of Object.entries(this.definition.fields)) {
      // Auto-generate slug from another field
      if (field.from && !processedData[name]) {
        const sourceValue = processedData[field.from];
        if (sourceValue && field.type === 'slug') {
          processedData[name] = sourceValue.toString()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        }
      }
      
      // Apply transforms
      if (field.transform && processedData[name] !== undefined) {
        processedData[name] = field.transform(processedData[name]);
      }
      
      // Apply defaults
      if (processedData[name] === undefined && field.defaultValue !== undefined) {
        processedData[name] = typeof field.defaultValue === 'function' 
          ? field.defaultValue() 
          : field.defaultValue;
      }
      
      // Handle special types
      if (field.type === 'tags' || field.type === 'json') {
        if (processedData[name] !== undefined) {
          processedData[name] = JSON.stringify(processedData[name]);
        }
      }
    }
    
    const fields = ['id', ...Object.keys(processedData)];
    const values = [id, ...Object.values(processedData)];
    const placeholders = fields.map(() => '?').join(', ');

    await this.env.DB.prepare(
      `INSERT INTO ${this.tableName} (${fields.join(', ')}) VALUES (${placeholders})`
    ).bind(...values).run();

    // Invalidate cache
    if (this.env.KV) {
      await this.env.KV.delete(`content:list:${this.tableName}`);
    }

    return this.get(id) as Promise<T>;
  }

  async update(id: string, data: Partial<T>): Promise<T> {
    if (!this.env.DB) throw new Error('Database not configured');

    const fields = Object.keys(data);
    const values = Object.values(data);
    const setClause = fields.map(f => `${f} = ?`).join(', ');

    await this.env.DB.prepare(
      `UPDATE ${this.tableName} SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).bind(...values, id).run();

    // Invalidate cache
    if (this.env.KV) {
      await this.env.KV.delete(`content:${this.tableName}:${id}`);
      await this.env.KV.delete(`content:list:${this.tableName}`);
    }

    return this.get(id) as Promise<T>;
  }

  async delete(id: string): Promise<boolean> {
    if (!this.env.DB) throw new Error('Database not configured');

    const result = await this.env.DB.prepare(
      `DELETE FROM ${this.tableName} WHERE id = ?`
    ).bind(id).run();

    // Invalidate cache
    if (this.env.KV) {
      await this.env.KV.delete(`content:${this.tableName}:${id}`);
      await this.env.KV.delete(`content:list:${this.tableName}`);
    }
    
    return result.meta.changes > 0;
  }

  async recent(limit: number = 10): Promise<T[]> {
    return this.list({
      limit,
      orderBy: 'created_at',
      order: 'desc'
    });
  }

  async search(query: string): Promise<T[]> {
    if (!this.env.DB) return [];

    // Simple text search across text and markdown fields
    const textFields = Object.entries(this.definition.fields)
      .filter(([_, field]) => {
        return field.type === 'text' || field.type === 'markdown';
      })
      .map(([name]) => name);

    if (textFields.length === 0) return [];

    const whereClause = textFields
      .map(field => `${field} LIKE ?`)
      .join(' OR ');

    const searchPattern = `%${query}%`;
    const bindings = textFields.map(() => searchPattern);

    const results = await this.env.DB.prepare(
      `SELECT * FROM ${this.tableName} WHERE ${whereClause} ORDER BY created_at DESC LIMIT 20`
    ).bind(...bindings).all();

    return results.results as T[];
  }

  // Query builder methods (simplified implementations)
  where(field: keyof T, operator: any, value: any): any {
    // Return a simple query builder mock
    return {
      exec: () => this.list({ where: { [field as string]: value } }),
      first: () => this.list({ where: { [field as string]: value }, limit: 1 }).then(r => r[0] || null),
      count: () => Promise.resolve(0), // Simplified
      exists: () => this.list({ where: { [field as string]: value }, limit: 1 }).then(r => r.length > 0)
    };
  }

  orderBy(field: keyof T, direction: 'asc' | 'desc' = 'asc'): any {
    return {
      exec: () => this.list({ orderBy: field as string, order: direction }),
      first: () => this.list({ orderBy: field as string, order: direction, limit: 1 }).then(r => r[0] || null),
      count: () => Promise.resolve(0),
      exists: () => this.list({ limit: 1 }).then(r => r.length > 0)
    };
  }

  limit(count: number): any {
    return {
      exec: () => this.list({ limit: count }),
      first: () => this.list({ limit: 1 }).then(r => r[0] || null),
      count: () => Promise.resolve(count),
      exists: () => this.list({ limit: 1 }).then(r => r.length > 0)
    };
  }

  offset(count: number): any {
    return {
      exec: () => this.list({ offset: count }),
      first: () => this.list({ offset: count, limit: 1 }).then(r => r[0] || null),
      count: () => Promise.resolve(0),
      exists: () => this.list({ limit: 1 }).then(r => r.length > 0)
    };
  }

  // Specialized methods
  async featured(): Promise<T[]> {
    return this.list({ where: { featured: true } });
  }

  async published(): Promise<T[]> {
    return this.list({ where: { status: 'published' } });
  }

  async count(options?: any): Promise<number> {
    if (!this.env.DB) return 0;
    const result = await this.env.DB.prepare(
      `SELECT COUNT(*) as count FROM ${this.tableName}`
    ).first();
    return result?.count as number || 0;
  }

  async exists(id: string): Promise<boolean> {
    const item = await this.get(id);
    return item !== null;
  }

  async findBy(field: keyof T, value: any): Promise<T | null> {
    if (!this.env.DB) return null;
    const result = await this.env.DB.prepare(
      `SELECT * FROM ${this.tableName} WHERE ${field as string} = ? LIMIT 1`
    ).bind(value).first();
    return result as T || null;
  }

  async findManyBy(field: keyof T, value: any): Promise<T[]> {
    if (!this.env.DB) return [];
    const results = await this.env.DB.prepare(
      `SELECT * FROM ${this.tableName} WHERE ${field as string} = ?`
    ).bind(value).all();
    return results.results as T[];
  }

  // Implement ContentTypeAPI interface methods
  async find(query?: any): Promise<T[]> {
    return this.list({ where: query });
  }

  async findOne(query: any): Promise<T | null> {
    const results = await this.list({ where: query, limit: 1 });
    return results[0] || null;
  }

  async aggregate(pipeline: any[]): Promise<any[]> {
    // For now, just return empty array - full aggregation would need more implementation
    console.warn('Aggregate not fully implemented yet');
    return [];
  }
}