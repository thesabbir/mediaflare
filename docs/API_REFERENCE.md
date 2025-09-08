# MediaFlare API Reference

## Table of Contents

1. [Content API](#content-api)
2. [Query Language (MQL)](#query-language-mql)
3. [Field Types](#field-types)
4. [REST Endpoints](#rest-endpoints)
5. [Admin API](#admin-api)
6. [System APIs](#system-apis)
7. [Authentication](#authentication)
8. [Error Handling](#error-handling)

---

## Content API

The Content API provides programmatic access to all content types defined in your MediaFlare application.

### Accessing Content

```typescript
// In page loaders or API handlers
const { content } = context;

// Access specific content type
const articles = await content.article.find();
```

### Basic Operations

#### Find Documents

```typescript
// Find all documents
const articles = await content.article.find();

// Find with conditions
const published = await content.article.find({
  published: true,
  published_at: { $lte: new Date() }
});

// Find with options
const recent = await content.article.find()
  .sort({ published_at: -1 })
  .limit(10)
  .skip(0);
```

#### Find One Document

```typescript
// Find by ID
const article = await content.article.findById('article-id');

// Find by conditions
const featured = await content.article.findOne({ 
  featured: true 
});
```

#### Create Document

```typescript
const newArticle = await content.article.create({
  title: 'Breaking News',
  slug: 'breaking-news',
  content: '# Article content...',
  author: 'author-id',
  published: true,
  published_at: new Date()
});
```

#### Update Document

```typescript
// Update by ID
const updated = await content.article.updateById('article-id', {
  title: 'Updated Title',
  updated_at: new Date()
});

// Update many
const result = await content.article.updateMany(
  { category: 'tech' },
  { $set: { featured: true } }
);
```

#### Delete Document

```typescript
// Delete by ID
await content.article.deleteById('article-id');

// Delete many
const result = await content.article.deleteMany({
  published_at: { $lt: new Date('2020-01-01') }
});
```

### Aggregation

```typescript
// Complex aggregation pipeline
const stats = await content.article.aggregate([
  // Match stage
  { $match: { 
    published: true,
    category: { $in: ['tech', 'science'] }
  }},
  
  // Group stage
  { $group: {
    _id: '$author',
    totalArticles: { $sum: 1 },
    avgViews: { $avg: '$views' },
    categories: { $addToSet: '$category' }
  }},
  
  // Sort stage
  { $sort: { totalArticles: -1 } },
  
  // Limit stage
  { $limit: 10 },
  
  // Lookup stage (join)
  { $lookup: {
    from: 'authors',
    localField: '_id',
    foreignField: 'id',
    as: 'authorDetails'
  }},
  
  // Project stage
  { $project: {
    authorName: { $arrayElemAt: ['$authorDetails.name', 0] },
    totalArticles: 1,
    avgViews: { $round: ['$avgViews', 0] },
    categories: 1
  }}
]);
```

---

## Query Language (MQL)

MediaFlare Query Language is MongoDB-compatible, powered by the Mingo library.

### Comparison Operators

| Operator | Description | Example |
|----------|-------------|---------|
| `$eq` | Equals | `{ status: { $eq: 'published' } }` |
| `$ne` | Not equals | `{ status: { $ne: 'draft' } }` |
| `$gt` | Greater than | `{ views: { $gt: 1000 } }` |
| `$gte` | Greater than or equal | `{ price: { $gte: 99.99 } }` |
| `$lt` | Less than | `{ stock: { $lt: 10 } }` |
| `$lte` | Less than or equal | `{ created_at: { $lte: new Date() } }` |
| `$in` | In array | `{ category: { $in: ['tech', 'science'] } }` |
| `$nin` | Not in array | `{ status: { $nin: ['deleted', 'archived'] } }` |

### Logical Operators

```typescript
// AND (implicit)
{ published: true, featured: true }

// OR
{ $or: [
  { category: 'tech' },
  { tags: { $in: ['technology'] } }
]}

// NOT
{ $not: { status: 'draft' } }

// NOR
{ $nor: [
  { archived: true },
  { deleted: true }
]}
```

### Element Operators

```typescript
// Exists
{ featured_image: { $exists: true } }

// Type checking
{ price: { $type: 'number' } }
```

### Array Operators

```typescript
// Array contains value
{ tags: 'javascript' }

// Array contains all values
{ tags: { $all: ['javascript', 'typescript'] } }

// Array size
{ images: { $size: 3 } }

// Element match
{ comments: { $elemMatch: { 
  approved: true,
  rating: { $gte: 4 }
}}}
```

### Text Search

```typescript
// Text search (requires text index)
{ $text: { $search: 'breaking news' } }

// Regex search
{ title: { $regex: /^Breaking/, $options: 'i' } }
```

### Update Operators

```typescript
// Set fields
{ $set: { status: 'published', updated_at: new Date() } }

// Unset fields
{ $unset: { temporary_field: '' } }

// Increment
{ $inc: { views: 1, likes: 5 } }

// Push to array
{ $push: { tags: 'new-tag' } }

// Pull from array
{ $pull: { tags: 'old-tag' } }

// Add to set (unique)
{ $addToSet: { categories: 'tech' } }
```

---

## Field Types

### Text Fields

```typescript
// Basic text
field.text()
  .required()
  .min(1)
  .max(200)
  .pattern(/^[A-Z]/)
  .build()

// Email
field.email()
  .required()
  .unique()
  .build()

// URL
field.url()
  .required()
  .build()

// Slug
field.slug('title')  // Auto-generate from title field
  .unique()
  .build()
```

### Rich Content

```typescript
// Markdown
field.markdown()
  .required()
  .rows(20)
  .build()

// JSON
field.json()
  .schema({
    type: 'object',
    properties: {
      key: { type: 'string' }
    }
  })
  .build()
```

### Media

```typescript
// Image
field.image()
  .required()
  .maxSize(5 * 1024 * 1024)  // 5MB
  .dimensions({ 
    minWidth: 800,
    minHeight: 600 
  })
  .build()
```

### Structured Data

```typescript
// Select/Enum
field.select(['draft', 'published', 'archived'])
  .required()
  .default('draft')
  .build()

// Tags
field.tags()
  .min(1)
  .max(10)
  .build()

// Relation
field.relation('author')
  .required()
  .build()

// Relations (many)
field.relations('categories')
  .min(1)
  .max(5)
  .build()
```

### Date & Time

```typescript
// DateTime
field.datetime()
  .required()
  .default(() => new Date())
  .build()

// Date only
field.date()
  .min(new Date('2020-01-01'))
  .max(new Date('2030-12-31'))
  .build()
```

### Boolean & Numbers

```typescript
// Boolean
field.boolean()
  .default(false)
  .build()

// Number
field.number()
  .required()
  .min(0)
  .max(100)
  .integer()
  .build()
```

---

## REST Endpoints

### Unified API Endpoint

All content operations go through `/api` with token authentication:

```typescript
// Headers required
{
  'Authorization': 'Bearer YOUR_API_TOKEN',
  'Content-Type': 'application/json'
}
```

#### Query Documents

```http
POST /api
{
  "operation": "query",
  "collection": "articles",
  "pipeline": [
    { "$match": { "published": true } },
    { "$sort": { "published_at": -1 } },
    { "$limit": 10 }
  ]
}
```

#### Find Documents

```http
POST /api
{
  "operation": "find",
  "collection": "articles",
  "filter": { "category": "tech" },
  "options": {
    "sort": { "created_at": -1 },
    "limit": 20,
    "skip": 0
  }
}
```

#### Create Document

```http
POST /api
{
  "operation": "insert",
  "collection": "articles",
  "document": {
    "title": "New Article",
    "content": "Article content...",
    "author": "author-id"
  }
}
```

#### Update Document

```http
POST /api
{
  "operation": "update",
  "collection": "articles",
  "filter": { "id": "article-id" },
  "update": {
    "$set": { "title": "Updated Title" }
  }
}
```

#### Delete Document

```http
POST /api
{
  "operation": "delete",
  "collection": "articles",
  "filter": { "id": "article-id" }
}
```

---

## Admin API

### Authentication

```http
POST /admin/api/auth/login
{
  "email": "admin@example.com",
  "password": "secure-password"
}

Response:
{
  "token": "jwt-token",
  "user": { ... }
}
```

### Content Management

```http
GET /admin/api/content/:type
GET /admin/api/content/:type/:id
POST /admin/api/content/:type
PUT /admin/api/content/:type/:id
DELETE /admin/api/content/:type/:id
```

### Media Upload

```http
POST /admin/api/media/upload
Content-Type: multipart/form-data

Response:
{
  "url": "https://cdn.example.com/image.jpg",
  "metadata": { ... }
}
```

### Settings

```http
GET /admin/api/settings
PUT /admin/api/settings
{
  "site": {
    "name": "Updated Site Name"
  }
}
```

---

## System APIs

### Health Checks

#### Basic Health

```http
GET /health

Response: 200 OK
"OK"
```

#### Detailed Health

```http
GET /health/detailed

Response:
{
  "status": "healthy",
  "checks": {
    "database": { "status": "up", "latency": 2 },
    "kv": { "status": "up", "latency": 1 },
    "r2": { "status": "up", "latency": 5 }
  },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

#### Liveness Check

```http
GET /health/liveness
Response: 200 OK
```

#### Readiness Check

```http
GET /health/readiness

Response:
{
  "ready": true,
  "components": {
    "database": true,
    "cache": true,
    "storage": true
  }
}
```

### SEO Endpoints

#### Sitemap

```http
GET /sitemap.xml

Response: XML sitemap
```

#### Robots.txt

```http
GET /robots.txt

Response:
User-agent: *
Allow: /
Sitemap: https://example.com/sitemap.xml
```

### Scheduling API

#### Create Schedule

```http
POST /api/schedule
{
  "name": "publish-article",
  "cron": "0 9 * * *",
  "action": {
    "type": "publish",
    "collection": "articles",
    "filter": { "scheduled_for": { "$lte": "$$NOW" } }
  }
}
```

#### List Schedules

```http
GET /api/schedule

Response:
{
  "schedules": [...]
}
```

### Audit API

#### Get Audit Events

```http
GET /api/audit/events?limit=100&offset=0

Response:
{
  "events": [...],
  "total": 1250
}
```

#### Audit Statistics

```http
GET /api/audit/stats?period=7d

Response:
{
  "totalEvents": 850,
  "byType": { ... },
  "byUser": { ... }
}
```

---

## Authentication

### API Token Authentication

```typescript
// Generate token
const token = await app.auth.generateToken({
  name: 'API Client',
  permissions: ['read', 'write'],
  expiresIn: '30d'
});

// Use token in requests
fetch('/api', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### Permission Levels

| Level | Description | Capabilities |
|-------|-------------|--------------|
| `admin` | Full access | All operations |
| `editor` | Content management | CRUD on content |
| `writer` | Create content | Create and update own content |
| `reader` | Read only | View published content |

### Custom Permissions

```typescript
// Define custom permissions
app.auth.defineRole('moderator', {
  content: ['read', 'update'],
  comments: ['read', 'update', 'delete'],
  users: ['read']
});
```

---

## Error Handling

### Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "field": "email",
      "reason": "Invalid email format"
    }
  },
  "requestId": "req_123abc",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid input data |
| `UNAUTHORIZED` | 401 | Missing or invalid authentication |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource conflict (duplicate) |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |

### Rate Limiting

```http
Response Headers:
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

### Retry Strategy

```typescript
// Exponential backoff
const retry = async (fn, retries = 3) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(r => setTimeout(r, 2 ** i * 1000));
    }
  }
};
```

---

## SDK Usage

### JavaScript/TypeScript

```typescript
import { MediaFlareClient } from '@mediaflare/client';

const client = new MediaFlareClient({
  endpoint: 'https://api.example.com',
  token: 'your-api-token'
});

// Query content
const articles = await client.content.article.find({
  published: true
});

// Create content
const article = await client.content.article.create({
  title: 'New Article',
  content: '...'
});
```

### REST Client Examples

#### cURL

```bash
curl -X POST https://api.example.com/api \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "find",
    "collection": "articles",
    "filter": {"published": true}
  }'
```

#### JavaScript Fetch

```javascript
const response = await fetch('https://api.example.com/api', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    operation: 'find',
    collection: 'articles',
    filter: { published: true }
  })
});

const data = await response.json();
```

---

## WebSocket API (Coming Soon)

Real-time updates using Durable Objects:

```typescript
// Subscribe to changes
const ws = new WebSocket('wss://api.example.com/subscribe');

ws.send(JSON.stringify({
  subscribe: ['articles', 'comments'],
  filter: { category: 'tech' }
}));

ws.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log('Content updated:', update);
};
```

---

## GraphQL API (Coming Soon)

```graphql
query GetArticles($category: String!, $limit: Int) {
  articles(
    where: { category: $category, published: true }
    orderBy: { published_at: DESC }
    limit: $limit
  ) {
    id
    title
    slug
    excerpt
    author {
      name
      avatar
    }
    published_at
  }
}

mutation CreateArticle($input: ArticleInput!) {
  createArticle(input: $input) {
    id
    slug
  }
}
```