# Content Types Guide

This guide covers how to define, validate, and work with content types in MediaFlare.

## Table of Contents

- [Understanding Content Types](#understanding-content-types)
- [Field Types](#field-types)
- [Field Validation](#field-validation)
- [Relationships](#relationships)
- [Querying Content](#querying-content)
- [Content API](#content-api)
- [Best Practices](#best-practices)

## Understanding Content Types

Content types define the structure of your data. Each content type consists of fields with specific types and validation rules.

```typescript
import { MediaFlare, field } from '@mediaflare/core';

const app = new MediaFlare({
  content: {
    // Content type name
    article: {
      // Field definitions
      fields: {
        title: field.text().required().build(),
        content: field.markdown().build()
      }
    }
  }
});
```

## Field Types

### Text Field

Basic string field for short text:

```typescript
title: field.text()
  .required()           // Make required
  .min(5)              // Minimum length
  .max(200)            // Maximum length
  .pattern(/^[A-Z]/)   // Regex pattern
  .unique()            // Must be unique
  .build()
```

### Markdown Field

Rich text content with Markdown support:

```typescript
content: field.markdown()
  .required()
  .min(100)      // Minimum length
  .max(10000)    // Maximum length
  .build()
```

### Number Field

Numeric values:

```typescript
price: field.number()
  .required()
  .min(0)        // Minimum value
  .max(1000000)  // Maximum value
  .integer()     // Must be integer
  .build()

rating: field.number()
  .min(1)
  .max(5)
  .default(3)
  .build()
```

### Boolean Field

True/false values:

```typescript
published: field.boolean()
  .default(false)
  .build()

featured: field.boolean()
  .required()
  .build()
```

### DateTime Field

Date and time values:

```typescript
publishedAt: field.datetime()
  .default(() => new Date())
  .build()

eventDate: field.datetime()
  .required()
  .validate((date) => {
    if (date < new Date()) {
      throw new Error('Event date must be in the future');
    }
  })
  .build()
```

### Select Field

Choose from predefined options:

```typescript
category: field.select(['news', 'tech', 'sports', 'entertainment'])
  .required()
  .default('news')
  .build()

status: field.select(['draft', 'review', 'published', 'archived'])
  .default('draft')
  .build()
```

### Slug Field

URL-friendly strings, often auto-generated:

```typescript
// Auto-generate from another field
slug: field.slug('title')
  .unique()
  .build()

// Manual slug
permalink: field.slug()
  .required()
  .unique()
  .pattern(/^[a-z0-9-]+$/)
  .build()
```

### JSON Field

Flexible JSON data:

```typescript
metadata: field.json()
  .default({})
  .build()

settings: field.json()
  .required()
  .validate((data) => {
    if (!data.theme) {
      throw new Error('Theme is required in settings');
    }
  })
  .build()
```

### Array Field

Lists of values:

```typescript
// Array of strings
tags: field.array(field.text())
  .min(1)         // At least 1 tag
  .max(10)        // Maximum 10 tags
  .build()

// Array of numbers
scores: field.array(field.number())
  .build()

// Array with validation
categories: field.array(
  field.select(['news', 'tech', 'sports'])
)
  .required()
  .min(1)
  .build()
```

### Image Field

Image metadata (URL and additional info):

```typescript
featuredImage: field.image()
  .required()
  .build()

// The image field stores:
// {
//   url: string,
//   alt?: string,
//   width?: number,
//   height?: number,
//   caption?: string
// }
```

### Relation Field

Reference to another content type:

```typescript
author: field.relation('author')
  .required()
  .build()

relatedArticles: field.array(
  field.relation('article')
)
  .max(5)
  .build()
```

## Field Validation

### Built-in Validators

All fields support these validators:

```typescript
field.text()
  .required()              // Field must have a value
  .unique()               // Value must be unique
  .default('value')       // Default if not provided
  .build()
```

### Custom Validation

Add custom validation logic:

```typescript
email: field.text()
  .required()
  .validate((value) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      throw new Error('Invalid email address');
    }
  })
  .build()

age: field.number()
  .validate((value) => {
    if (value < 18) {
      throw new Error('Must be 18 or older');
    }
    if (value > 120) {
      throw new Error('Invalid age');
    }
  })
  .build()
```

### Async Validation

For validations that need database access:

```typescript
username: field.text()
  .required()
  .validate(async (value, { Content }) => {
    const existing = await Content.user.findOne({ username: value });
    if (existing) {
      throw new Error('Username already taken');
    }
  })
  .build()
```

### Cross-field Validation

Validate based on other fields:

```typescript
endDate: field.datetime()
  .required()
  .validate((value, { data }) => {
    if (value <= data.startDate) {
      throw new Error('End date must be after start date');
    }
  })
  .build()
```

## Relationships

### One-to-One

```typescript
// User has one profile
const content = {
  user: {
    fields: {
      name: field.text().required().build(),
      email: field.text().required().unique().build()
    }
  },
  profile: {
    fields: {
      user: field.relation('user').required().unique().build(),
      bio: field.markdown().build(),
      avatar: field.image().build()
    }
  }
};
```

### One-to-Many

```typescript
// Author has many articles
const content = {
  author: {
    fields: {
      name: field.text().required().build(),
      email: field.text().required().unique().build()
    }
  },
  article: {
    fields: {
      title: field.text().required().build(),
      author: field.relation('author').required().build()
    }
  }
};

// Query author's articles
const articles = await Content.article.find({ 
  author: authorId 
});
```

### Many-to-Many

```typescript
// Articles have many tags, tags have many articles
const content = {
  article: {
    fields: {
      title: field.text().required().build(),
      tags: field.array(field.relation('tag')).build()
    }
  },
  tag: {
    fields: {
      name: field.text().required().unique().build(),
      slug: field.slug('name').build()
    }
  }
};

// Query articles with specific tag
const taggedArticles = await Content.article.find({
  tags: { $in: [tagId] }
});
```

## Querying Content

### Basic Queries

```typescript
// Find all
const allArticles = await Content.article.find();

// Find with conditions
const published = await Content.article.find({ 
  published: true 
});

// Find one
const article = await Content.article.findOne({ 
  slug: 'my-article' 
});

// Find by ID
const article = await Content.article.findById(id);
```

### Advanced Queries

```typescript
// Complex conditions
const articles = await Content.article.find({
  $and: [
    { published: true },
    { category: 'tech' },
    { 
      $or: [
        { featured: true },
        { views: { $gte: 1000 } }
      ]
    }
  ]
});

// Date ranges
const recent = await Content.article.find({
  publishedAt: {
    $gte: new Date('2024-01-01'),
    $lte: new Date()
  }
});

// Text search (if field indexed)
const results = await Content.article.find({
  $text: { $search: 'breaking news' }
});
```

### Query Options

```typescript
const articles = await Content.article
  .find({ published: true })
  .sort({ publishedAt: -1 })      // Sort descending
  .limit(10)                       // Limit results
  .skip(20)                        // Pagination
  .select(['title', 'slug']);     // Select fields
```

### Counting

```typescript
// Count all
const total = await Content.article.count();

// Count with conditions
const publishedCount = await Content.article.count({ 
  published: true 
});
```

## Content API

### Create

```typescript
const article = await Content.article.create({
  title: 'Breaking News',
  content: 'Article content here...',
  author: authorId,
  published: true
});
```

### Update

```typescript
// Update by ID
await Content.article.update(id, {
  title: 'Updated Title',
  updated_at: new Date()
});

// Update many
await Content.article.updateMany(
  { category: 'old-category' },
  { category: 'new-category' }
);
```

### Delete

```typescript
// Delete by ID
await Content.article.delete(id);

// Delete many
await Content.article.deleteMany({ 
  status: 'archived' 
});
```

### Transactions

For operations that need to be atomic:

```typescript
await Content.transaction(async (tx) => {
  // Create article
  const article = await tx.article.create({
    title: 'New Article',
    author: authorId
  });
  
  // Update author's article count
  await tx.author.update(authorId, {
    articleCount: { $inc: 1 }
  });
  
  // If any operation fails, all are rolled back
});
```

## Best Practices

### 1. Field Naming Conventions

Use consistent naming:

```typescript
const content = {
  article: {
    fields: {
      // Use camelCase for field names
      publishedAt: field.datetime().build(),
      viewCount: field.number().build(),
      featuredImage: field.image().build(),
      
      // Not: published_at, view-count, featured_image
    }
  }
};
```

### 2. Required vs Optional

Be explicit about required fields:

```typescript
// Required fields for data integrity
title: field.text().required().build(),
author: field.relation('author').required().build(),

// Optional fields with defaults
published: field.boolean().default(false).build(),
tags: field.array(field.text()).default([]).build()
```

### 3. Validation Messages

Provide clear error messages:

```typescript
email: field.text()
  .required()
  .validate((value) => {
    if (!value.includes('@')) {
      throw new Error('Please enter a valid email address');
    }
  })
  .build()
```

### 4. Index Strategy

Consider which fields need indexing:

```typescript
// Fields commonly used in queries should be indexed
slug: field.slug('title').unique().indexed().build(),
publishedAt: field.datetime().indexed().build(),
category: field.select(['...']).indexed().build()
```

### 5. Data Consistency

Use transactions for related updates:

```typescript
// When creating an article with a new author
await Content.transaction(async (tx) => {
  const author = await tx.author.create({
    name: 'New Author'
  });
  
  await tx.article.create({
    title: 'Article Title',
    author: author.id
  });
});
```

### 6. Performance Optimization

```typescript
// Select only needed fields
const titles = await Content.article
  .find({ published: true })
  .select(['title', 'slug']);

// Use pagination for large datasets
const page = 1;
const pageSize = 20;
const articles = await Content.article
  .find()
  .skip((page - 1) * pageSize)
  .limit(pageSize);

// Cache frequently accessed data
const cached = await cache.get('featured-articles');
if (!cached) {
  const articles = await Content.article.find({ featured: true });
  await cache.set('featured-articles', articles, { ttl: 300 });
}
```

## Migration Strategy

When changing content types:

```typescript
// Old schema
article: {
  fields: {
    author: field.text().build() // Was text
  }
}

// New schema with migration
article: {
  fields: {
    author: field.relation('author').build(), // Now relation
    authorLegacy: field.text().build() // Keep old data
  }
}

// Run migration script
await Content.article.updateMany(
  { authorLegacy: { $exists: false } },
  { $rename: { author: 'authorLegacy' } }
);

// Then populate new author relations
const articles = await Content.article.find({ 
  author: { $exists: false } 
});

for (const article of articles) {
  const author = await Content.author.findOne({ 
    name: article.authorLegacy 
  });
  if (author) {
    await Content.article.update(article.id, { 
      author: author.id 
    });
  }
}
```

## Upcoming Features

- Advanced aggregation pipelines
- Full-text search with relevance scoring
- Geospatial queries
- Computed/virtual fields
- Field-level permissions
- Audit trails for all changes
- Versioning and rollback
- Import/export utilities

## Next Steps

- [API Reference](./API_REFERENCE.md) - Complete API documentation
- [Admin Panel](./ADMIN_PANEL.md) - Managing content via UI
- [Deployment](./DEPLOYMENT.md) - Deploy to production