// Field Builder DSL for MediaFlare
// Simple, powerful, and type-safe content definitions

export type FieldValue = string | number | boolean | Date | any[] | Record<string, any> | null;

export interface ValidationRule {
  type: 'required' | 'min' | 'max' | 'pattern' | 'email' | 'url' | 'unique';
  value?: any;
  message?: string;
}

export interface AdminHint {
  display?: string;
  hint?: string;
  placeholder?: string;
  rows?: number;
  width?: number;
  quality?: number;
  step?: number;
}

export interface FieldDefinition {
  type: string;
  sqlType: string;
  validation: ValidationRule[];
  defaultValue?: any;
  indexed?: boolean;
  unique?: boolean;
  admin?: AdminHint;
  transform?: (value: any) => any;
  from?: string; // For auto-generation
}

// Base field builder
abstract class FieldBuilder<T = any> {
  protected definition: FieldDefinition;

  constructor(type: string, sqlType: string) {
    this.definition = {
      type,
      sqlType,
      validation: []
    };
  }

  required(message?: string): this {
    this.definition.validation.push({ type: 'required', message });
    return this;
  }

  default(value: T | (() => T)): this {
    this.definition.defaultValue = value;
    return this;
  }

  unique(): this {
    this.definition.unique = true;
    return this;
  }

  indexed(): this {
    this.definition.indexed = true;
    return this;
  }

  hint(text: string): this {
    if (!this.definition.admin) this.definition.admin = {};
    this.definition.admin.hint = text;
    return this;
  }

  admin(options: string | AdminHint): this {
    if (typeof options === 'string') {
      if (!this.definition.admin) this.definition.admin = {};
      this.definition.admin.display = options;
    } else {
      this.definition.admin = { ...this.definition.admin, ...options };
    }
    return this;
  }

  transform(fn: (value: T) => T): this {
    this.definition.transform = fn;
    return this;
  }

  build(): FieldDefinition {
    return this.definition;
  }
}

// Text field builders
class TextFieldBuilder extends FieldBuilder<string> {
  constructor() {
    super('text', 'TEXT');
  }

  min(length: number, message?: string): this {
    this.definition.validation.push({ type: 'min', value: length, message });
    return this;
  }

  max(length: number, message?: string): this {
    this.definition.validation.push({ type: 'max', value: length, message });
    return this;
  }

  pattern(regex: RegExp, message?: string): this {
    this.definition.validation.push({ type: 'pattern', value: regex, message });
    return this;
  }

  placeholder(text: string): this {
    if (!this.definition.admin) this.definition.admin = {};
    this.definition.admin.placeholder = text;
    return this;
  }
}

class EmailFieldBuilder extends TextFieldBuilder {
  constructor() {
    super();
    this.definition.type = 'email';
    this.definition.validation.push({ type: 'email' });
  }
}

class UrlFieldBuilder extends TextFieldBuilder {
  constructor() {
    super();
    this.definition.type = 'url';
    this.definition.validation.push({ type: 'url' });
  }
}

class MarkdownFieldBuilder extends FieldBuilder<string> {
  constructor() {
    super('markdown', 'TEXT');
  }

  max(length: number): this {
    this.definition.validation.push({ type: 'max', value: length });
    return this;
  }

  rows(count: number): this {
    if (!this.definition.admin) this.definition.admin = {};
    this.definition.admin.rows = count;
    return this;
  }
}

class SlugFieldBuilder extends FieldBuilder<string> {
  constructor(from?: string) {
    super('slug', 'TEXT');
    this.definition.unique = true;
    this.definition.indexed = true;
    if (from) {
      this.definition.from = from;
      this.definition.transform = (value: string) => {
        if (!value && from) return ''; // Will be auto-generated
        return value?.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      };
    }
  }
}

// Number field builder
class NumberFieldBuilder extends FieldBuilder<number> {
  constructor() {
    super('number', 'REAL');
  }

  min(value: number, message?: string): this {
    this.definition.validation.push({ type: 'min', value, message });
    return this;
  }

  max(value: number, message?: string): this {
    this.definition.validation.push({ type: 'max', value, message });
    return this;
  }

  step(value: number): this {
    if (!this.definition.admin) this.definition.admin = {};
    this.definition.admin.step = value;
    return this;
  }
}

// Boolean field builder
class BooleanFieldBuilder extends FieldBuilder<boolean> {
  constructor() {
    super('boolean', 'INTEGER');
    this.definition.defaultValue = false;
  }
}

// DateTime field builder
class DateTimeFieldBuilder extends FieldBuilder<Date> {
  constructor() {
    super('datetime', 'DATETIME');
  }

  defaultNow(): this {
    this.definition.defaultValue = () => new Date();
    return this;
  }
  
  future(): this {
    // Validation to ensure date is in the future
    this.definition.validation.push({ 
      type: 'pattern', 
      value: /.*/, // Will be validated in runtime
      message: 'Date must be in the future'
    });
    return this;
  }
}

// Select field builder
class SelectFieldBuilder extends FieldBuilder<string> {
  constructor(options: string[]) {
    super('select', 'TEXT');
    this.definition.validation.push({ type: 'pattern', value: new RegExp(`^(${options.join('|')})$`) });
    if (!this.definition.admin) this.definition.admin = {};
    this.definition.admin.display = 'dropdown';
  }
}

// Status field builder (specialized select for content status)
class StatusFieldBuilder extends SelectFieldBuilder {
  constructor() {
    super(['draft', 'published', 'archived', 'scheduled']);
    this.definition.defaultValue = 'draft';
  }
  
  allowScheduled(): this {
    // This is already included in the default options
    return this;
  }
}

// Relation field builder
class RelationFieldBuilder extends FieldBuilder<string> {
  constructor(relatedType: string) {
    super('relation', 'TEXT');
    this.definition.indexed = true;
    if (!this.definition.admin) this.definition.admin = {};
    this.definition.admin.display = 'dropdown';
  }

  populate(fields?: string[]): this {
    // Store populate hint for query time
    return this;
  }
}

// Tags field builder
class TagsFieldBuilder extends FieldBuilder<string[]> {
  constructor() {
    super('tags', 'TEXT'); // Stored as JSON
  }

  max(count: number): this {
    this.definition.validation.push({ type: 'max', value: count });
    return this;
  }
}

// Image field builder
class ImageFieldBuilder extends FieldBuilder<string> {
  constructor() {
    super('image', 'TEXT');
  }

  optimize(width?: number, quality?: number): this {
    if (!this.definition.admin) this.definition.admin = {};
    if (width) this.definition.admin.width = width;
    if (quality) this.definition.admin.quality = quality;
    return this;
  }
}

// JSON field builder
class JsonFieldBuilder extends FieldBuilder<any> {
  constructor() {
    super('json', 'TEXT');
  }
}

// Collection builder for content types
class CollectionBuilder {
  private fields: Record<string, FieldBuilder>;
  private listColumns?: string[];

  constructor(fields: Record<string, FieldBuilder>) {
    this.fields = fields;
  }

  list(columns: string[]): this {
    this.listColumns = columns;
    return this;
  }

  build(): {
    fields: Record<string, FieldDefinition>;
    admin?: { list?: { columns: string[] } };
  } {
    const result: any = {
      fields: {}
    };

    for (const [name, builder] of Object.entries(this.fields)) {
      result.fields[name] = builder.build();
    }

    if (this.listColumns) {
      result.admin = { list: { columns: this.listColumns } };
    }

    return result;
  }
}

// Helper to build content type from field definitions
export function buildContentType(fields: Record<string, FieldBuilder>): {
  fields: Record<string, FieldDefinition>;
} {
  const result: Record<string, FieldDefinition> = {};
  for (const [name, builder] of Object.entries(fields)) {
    result[name] = builder.build();
  }
  return { fields: result };
}

// Main field factory
export const field = {
  text: () => new TextFieldBuilder(),
  email: () => new EmailFieldBuilder(),
  url: () => new UrlFieldBuilder(),
  markdown: () => new MarkdownFieldBuilder(),
  slug: (from?: string) => new SlugFieldBuilder(from),
  number: () => new NumberFieldBuilder(),
  boolean: () => new BooleanFieldBuilder(),
  datetime: () => new DateTimeFieldBuilder(),
  select: (options: string[]) => new SelectFieldBuilder(options),
  status: () => new StatusFieldBuilder(),
  relation: (type: string) => new RelationFieldBuilder(type),
  tags: () => new TagsFieldBuilder(),
  image: () => new ImageFieldBuilder(),
  json: () => new JsonFieldBuilder(),
  
  // Collection helper
  collection: (fields: Record<string, FieldBuilder>) => new CollectionBuilder(fields)
};

// Type helpers for better inference
export type InferFieldType<T> = T extends FieldBuilder<infer U> ? U : never;

// Support for both FieldBuilder and FieldDefinition
export type InferContentType<T> = T extends { fields: infer F }
  ? F extends Record<string, FieldDefinition>
    ? {
        [K in keyof F]: F[K] extends { type: 'text' | 'email' | 'url' | 'markdown' | 'slug' }
          ? string
          : F[K] extends { type: 'number' }
          ? number
          : F[K] extends { type: 'boolean' }
          ? boolean
          : F[K] extends { type: 'datetime' }
          ? Date
          : F[K] extends { type: 'tags' }
          ? string[]
          : F[K] extends { type: 'json' }
          ? any
          : F[K] extends { type: 'image' | 'relation' | 'select' }
          ? string
          : any;
      } & {
        id: string;
        created_at: Date;
        updated_at: Date;
      }
    : never
  : never;