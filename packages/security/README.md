# @mediaflare/security

> Security utilities for MediaFlare applications

## Overview

This package provides authentication, CORS handling, and rate limiting for MediaFlare applications.

## Installation

```bash
npm install @mediaflare/security
```

## Core Components

### Auth
Token-based authentication with permission management.

### CORS
Cross-Origin Resource Sharing configuration and middleware.

### RateLimiter
Request rate limiting using Cloudflare KV storage.

## Basic Usage

```typescript
import { Auth, CORS, RateLimiter } from '@mediaflare/security';

// Authentication
const auth = new Auth();
auth.addToken({
  id: 'token_123',
  permissions: ['read', 'create']
});

// CORS setup
const cors = new CORS({
  origins: ['https://example.com'],
  methods: ['GET', 'POST'],
  credentials: true
});

// Rate limiting
const rateLimiter = new RateLimiter({
  requests: 100,
  window: '1m'
});
```

## Authentication

### Token Management

```typescript
// Add token
auth.addToken({ id: 'token', permissions: ['read'] });

// Get token from request
const token = auth.getToken(request);

// Check permissions
const canRead = auth.can(token, 'read');

// Validate token
const isValid = auth.validate(token);
```

### Supported Token Formats
- `Authorization: Bearer <token>`
- `X-API-Key: <token>`

## CORS Configuration

```typescript
interface CORSOptions {
  origins?: string[] | ((origin: string) => boolean);
  methods?: string[];
  headers?: string[];
  credentials?: boolean;
  maxAge?: number;
}
```

### CORS Middleware

```typescript
const corsMiddleware = cors.middleware();

// Handle preflight
if (request.method === 'OPTIONS') {
  return cors.handlePreflight(request);
}
```

## Rate Limiting

```typescript
interface RateLimitConfig {
  requests: number;      // Max requests
  window: string;       // Time window (e.g., '1m', '1h')
  keyGenerator?: (req: Request) => string;
}
```

### Using Rate Limiter

```typescript
// Create middleware
const middleware = await rateLimiter.middleware(env);

// Apply to routes
router.use(middleware);

// Check limit
const info = await rateLimiter.check(key, env);
```

### Response Headers

Rate limit info is added to responses:
- `X-RateLimit-Limit` - Request limit
- `X-RateLimit-Remaining` - Remaining requests
- `X-RateLimit-Reset` - Reset timestamp

## Exports

- `Auth` - Authentication class
- `CORS` - CORS handler class
- `cors` - CORS singleton
- `RateLimiter` - Rate limiting class
- `CORSOptions` - CORS configuration type
- `RateLimitConfig` - Rate limit configuration type
- `RateLimitInfo` - Rate limit information type

## Upcoming Features

### OAuth Integration
- **Provider Support** - GitHub, Google, Facebook, Twitter
- **OAuth 2.0 Flow** - Complete OAuth implementation
- **JWT Tokens** - JSON Web Token support
- **Refresh Tokens** - Token refresh mechanism
- **Social Login** - One-click social authentication

### Enhanced Security
- **Two-Factor Authentication** - TOTP/SMS 2FA
- **API Key Management** - Generate and manage API keys
- **IP Whitelisting** - Restrict access by IP
- **Session Management** - Advanced session control
- **Password Policies** - Configurable password requirements

### Security Headers
- **CSP** - Content Security Policy management
- **HSTS** - HTTP Strict Transport Security
- **X-Frame-Options** - Clickjacking protection
- **X-Content-Type-Options** - MIME type sniffing protection
- **Referrer-Policy** - Referrer information control

### Advanced CORS
- **Dynamic Origins** - Runtime origin validation
- **Credentials Handling** - Secure credential sharing
- **Preflight Caching** - Optimize preflight requests
- **Custom Headers** - Flexible header configuration

### Rate Limiting Enhancements
- **Sliding Window** - More accurate rate limiting
- **Distributed Rate Limiting** - Multi-instance support
- **Custom Storage** - Pluggable storage backends
- **Rate Limit Strategies** - Different limiting algorithms
- **User-based Limits** - Per-user rate limits

### Monitoring & Compliance
- **Security Audit Logs** - Detailed security events
- **Threat Detection** - Anomaly detection
- **GDPR Compliance** - Data protection features
- **Security Reports** - Regular security summaries
- **Vulnerability Scanning** - Automated security checks

## License

MIT