# @mediaflare/dev

> Development utilities for MediaFlare applications

## Overview

This package provides development tools and utilities for MediaFlare applications. Currently includes development server functionality and debugging utilities.

## Installation

```bash
npm install --save-dev @mediaflare/dev
```

## Note

This package is currently in early development. The implementation includes basic development server functionality.

## Current Exports

The package currently exports development utilities from the main dev module.

## Upcoming Features

### Development Server
- **Hot Module Replacement** - Live code updates without refresh
- **Watch Mode** - Auto-rebuild on file changes
- **HTTPS Support** - Local HTTPS development
- **Custom Middleware** - Add development middleware
- **Proxy Support** - API proxy configuration

### Request Inspector
- **Request Logging** - Log all HTTP requests
- **Response Inspection** - Examine responses
- **Request Replay** - Replay captured requests
- **Performance Timing** - Request duration tracking
- **Headers Analysis** - Inspect request/response headers

### Mock Data Generation
- **Content Mocking** - Generate fake content
- **User Generation** - Create test users
- **API Mocking** - Mock external APIs
- **Custom Generators** - Define custom data generators
- **Faker Integration** - Rich fake data library

### Performance Profiling
- **CPU Profiling** - Identify performance bottlenecks
- **Memory Profiling** - Track memory usage
- **Flame Graphs** - Visualize performance data
- **Bundle Analysis** - Analyze bundle sizes
- **Load Testing** - Stress test endpoints

### Database Tools
- **Database Seeding** - Populate test data
- **Migration Runner** - Run database migrations
- **Schema Visualization** - View database structure
- **Query Inspector** - Analyze SQL queries
- **Data Export/Import** - Backup and restore

### Debugging Tools
- **Error Overlay** - Visual error display
- **Stack Trace Enhancement** - Better error traces
- **Console Enhancements** - Improved console output
- **Debug Mode** - Verbose logging
- **Source Maps** - Enhanced debugging support

### Testing Utilities
- **Test Helpers** - Request/response mocking
- **Test Database** - Isolated test database
- **Fixture Management** - Test data fixtures
- **Coverage Reports** - Code coverage analysis
- **E2E Testing** - End-to-end test support

### Developer Experience
- **Auto-restart** - Restart on crashes
- **Environment Management** - .env file support
- **CLI Tools** - Development commands
- **Documentation Generation** - Auto-generate docs
- **TypeScript REPL** - Interactive TypeScript shell

## License

MIT