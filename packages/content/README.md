# @mediaflare/content

> Content management system for MediaFlare

## Overview

This package provides content management functionality including field schemas, validation, and MongoDB-style queries for Cloudflare D1 database.

## Installation

```bash
npm install @mediaflare/content
```

## Core Components

### ContentManager
Manages content types and database operations.

### Field Builder (field)
Type-safe field definition system with built-in validation.

### MQL (MongoDB Query Language)
Query engine that translates MongoDB-style queries to SQL for D1.

### Validator & Sanitizer
Input validation and sanitization utilities.

## Basic Usage

```typescript
import { ContentManager, field, mql } from '@mediaflare/content';

// Define content schema
const content = {
  article: {
    fields: {
      title: field.text().required().max(200).build(),
      slug: field.slug('title').build(),
      content: field.markdown().required().build(),
      published: field.boolean().default(false).build()
    }
  }
};

// Initialize manager
const manager = new ContentManager(env);
manager.define(content);

// Query content using MQL
const articles = await mql.execute(
  { _type: 'article', published: true },
  { sort: { created_at: -1 }, limit: 10 }
);
```

## Field Types

Available field builders:
- `field.text()` - String fields
- `field.number()` - Numeric fields  
- `field.boolean()` - Boolean fields
- `field.datetime()` - Date/time fields
- `field.json()` - JSON data
- `field.markdown()` - Markdown content
- `field.slug()` - URL slugs
- `field.relation()` - Content relationships
- `field.array()` - Array fields
- `field.select()` - Enumeration fields
- `field.image()` - Image metadata

## Field Modifiers

- `.required()` - Make field required
- `.unique()` - Enforce uniqueness
- `.default(value)` - Set default value
- `.min(n)` / `.max(n)` - Set min/max constraints
- `.pattern(regex)` - Regex validation
- `.validate(fn)` - Custom validator
- `.build()` - Finalize field definition

## MQL Query Support

The MQL class provides MongoDB-style query capabilities:

### Comparison Operators
- `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`

### Logical Operators  
- `$and`, `$or`, `$not`, `$nor`

### Element Operators
- `$exists`, `$type`

### Query Options
- `sort` - Sort results
- `limit` - Limit results
- `skip` - Skip results  
- `projection` - Select fields

## Exports

- `ContentManager` - Main content management class
- `MQL` - Query engine class
- `mql` - Query engine singleton
- `field` - Field builder factory
- `Validator` - Validation utilities
- `Sanitizer` - Sanitization utilities
- `ValidationErrors` - Validation error class

## Types

- `FieldDefinition` - Field definition type
- `InferFieldType` - Infer TypeScript type from field
- `InferContentType` - Infer TypeScript type from content schema
- `ValidationError` - Validation error type

## Upcoming Features

### Advanced Query Capabilities
- **Aggregation Pipelines** - Full MongoDB-style aggregation support
  - `$group`, `$match`, `$project`, `$lookup`, `$unwind`
  - `$sum`, `$avg`, `$min`, `$max`, `$count`
- **Array Operators** - `$all`, `$elemMatch`, `$size`
- **Text Search** - Full-text search capabilities
- **Geospatial Queries** - Location-based queries

### Enhanced Field Types
- **Rich Text Editor** - WYSIWYG editing
- **File Upload** - Direct file attachment fields
- **Multi-select** - Multiple selection fields
- **Color Picker** - Color selection field
- **Rating Field** - Star rating field
- **Location Field** - Geographic coordinates

### Performance Optimizations
- **Query Caching** - Intelligent query result caching
- **Batch Operations** - Bulk insert/update/delete
- **Lazy Loading** - On-demand field loading
- **Virtual Fields** - Computed fields

### Data Features
- **Migrations** - Versioned schema migrations
- **Seeding** - Database seeding utilities
- **Import/Export** - CSV, JSON, XML support
- **Backup/Restore** - Automated backups
- **Data Validation** - Advanced validation rules
- **Hooks** - Pre/post operation hooks

## License

MIT