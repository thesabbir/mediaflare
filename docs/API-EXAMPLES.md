# MediaFlare Unified API with ACL

## Simple Token-Based Permissions

Every API request uses a token that defines CRUD permissions:

```javascript
// Token structure
{
  id: "my-token",
  create: true,   // Can create content
  read: true,     // Can read content  
  update: true,   // Can update content
  delete: false   // Cannot delete content
}
```

## Default Tokens

- **`admin`** - Full CRUD access (create, read, update, delete)
- **`public`** - Read-only access (no token needed defaults to this)

## API Usage

### 1. Read (Query) Operations

```bash
# Public read (no token needed)
GET /api?q=*[_type == "article"][0..10]

# With token for private content
GET /api?q=*[_type == "article"]&token=admin

# POST with token in header
POST /api
Authorization: Bearer admin
{
  "query": "*[_type == 'article'][0..10]"
}
```

### 2. Create Operations

```bash
POST /api
Authorization: Bearer admin
{
  "create": {
    "type": "article",
    "data": {
      "title": "New Article",
      "slug": "new-article",
      "content": "Article content..."
    }
  }
}
```

### 3. Update Operations

```bash
POST /api
Authorization: Bearer admin
{
  "update": {
    "type": "article",
    "id": "article-123",
    "data": {
      "title": "Updated Title"
    }
  }
}
```

### 4. Delete Operations

```bash
POST /api
Authorization: Bearer admin
{
  "delete": {
    "type": "article",
    "id": "article-123"
  }
}
```

## Creating Custom Tokens

```bash
POST /api/tokens
Authorization: Bearer admin
{
  "id": "editor-token",
  "create": true,
  "read": true,
  "update": true,
  "delete": false
}
```

## In Your App Code

```typescript
const app = new MediaFlare({
  content: {
    article: { /* ... */ }
  }
});

// Add custom tokens
app.addToken({
  id: 'writer',
  create: true,
  read: true,
  update: true,
  delete: false
});

app.addToken({
  id: 'viewer',
  create: false,
  read: true,
  update: false,
  delete: false
});
```

## Client Usage Examples

### JavaScript/TypeScript

```typescript
// Read articles (public)
const response = await fetch('/api?q=*[_type == "article"]');
const { data } = await response.json();

// Create article (needs token)
const response = await fetch('/api', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer admin',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    create: {
      type: 'article',
      data: { title: 'New Article', ... }
    }
  })
});

// Update with token in URL
const response = await fetch('/api?token=admin', {
  method: 'POST',
  body: JSON.stringify({
    update: {
      type: 'article',
      id: '123',
      data: { title: 'Updated' }
    }
  })
});
```

### curl Examples

```bash
# Public read
curl "http://localhost:8787/api?q=*[_type==\"article\"][0..5]"

# Create with admin token
curl -X POST http://localhost:8787/api \
  -H "Authorization: Bearer admin" \
  -H "Content-Type: application/json" \
  -d '{
    "create": {
      "type": "article",
      "data": {
        "title": "Test Article",
        "slug": "test"
      }
    }
  }'

# Update
curl -X POST "http://localhost:8787/api?token=admin" \
  -H "Content-Type: application/json" \
  -d '{
    "update": {
      "type": "article",
      "id": "123",
      "data": {"title": "Updated Title"}
    }
  }'
```

## Permission Errors

If a token lacks permission, you'll get:

```json
{
  "error": "Unauthorized: Token lacks create permission"
}
```

## Summary

- **One endpoint**: `/api` handles everything
- **Simple tokens**: Just CRUD booleans
- **Admin token**: Has all permissions
- **Public access**: Read-only by default
- **Flexible auth**: Bearer token, query param, or cookie