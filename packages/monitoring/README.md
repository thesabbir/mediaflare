# @mediaflare/monitoring

> Monitoring and observability utilities for MediaFlare

## Overview

This package provides health monitoring, audit logging, error handling, and content scheduling capabilities.

## Installation

```bash
npm install @mediaflare/monitoring
```

## Core Components

### HealthMonitor
System health checks and readiness probes.

### AuditLogger
Activity tracking and compliance logging.

### ErrorHandler
Global error handling and reporting.

### ContentScheduler
Scheduled content publishing and management.

## Basic Usage

```typescript
import { 
  HealthMonitor, 
  AuditLogger, 
  ErrorHandler,
  ContentScheduler 
} from '@mediaflare/monitoring';

// Health monitoring
const health = new HealthMonitor();
const status = await health.checkAll(env);

// Audit logging
const audit = new AuditLogger(env, { retentionDays: 90 });
await audit.log('user_action', { userId: '123' });

// Error handling
const errorHandler = new ErrorHandler({ 
  isDevelopment: true 
});
setGlobalErrorHandler(errorHandler);

// Content scheduling
const scheduler = new ContentScheduler(env, Content);
await scheduler.schedulePublish('article', 'id123', date);
```

## Health Monitoring

### Available Checks

```typescript
// Check all components
const health = await monitor.checkAll(env);

// Individual checks
await monitor.checkDatabase(env.DB);
await monitor.checkCache(env.CACHE);
await monitor.checkStorage(env.MEDIA);

// Kubernetes probes
monitor.liveness();        // Is service alive?
monitor.readiness(env);    // Can handle requests?
```

### Health Response

```typescript
interface SystemHealth {
  healthy: boolean;
  timestamp: string;
  checks: HealthCheck[];
  summary?: {
    total: number;
    healthy: number;
    unhealthy: number;
  };
}
```

## Audit Logging

### Log Events

```typescript
// User actions
await audit.logUser('login', userId, metadata);
await audit.logUser('logout', userId);

// Content actions  
await audit.logContent('create', 'article', id, userId);
await audit.logContent('update', 'article', id, userId);

// System events
await audit.logSystem('config_change', data);

// Security events
await audit.logSecurity('failed_login', { ip, username });
```

### Query Audit Logs

```typescript
// Get events
const events = await audit.getEvents({
  limit: 100,
  userId: 'user123',
  action: 'login',
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-12-31')
});

// Get statistics
const stats = await audit.getStats(30); // Last 30 days

// Cleanup old logs
await audit.cleanup();
```

## Error Handling

### Global Error Handler

```typescript
const handler = new ErrorHandler({
  isDevelopment: true,
  enableStackTraces: true,
  logErrors: true
});

setGlobalErrorHandler(handler);
```

### Custom Error Classes

```typescript
class MediaFlareError extends Error {
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}
```

### Error Context

```typescript
handler.handle(error, {
  request,
  env,
  timestamp: new Date().toISOString(),
  userId: 'user123'
});
```

## Content Scheduling

### Schedule Operations

```typescript
// Schedule publish
await scheduler.schedulePublish(
  'article', 
  'article123', 
  new Date('2024-12-25')
);

// Schedule unpublish
await scheduler.scheduleUnpublish(
  'article',
  'article123',
  new Date('2025-01-01')
);

// Schedule update
await scheduler.scheduleUpdate(
  'article',
  'article123',
  date,
  { featured: true }
);
```

### Manage Jobs

```typescript
// Get all jobs
const jobs = await scheduler.getAllJobs();

// Get jobs for content
const contentJobs = await scheduler.getJobsForContent(
  'article', 
  'article123'
);

// Cancel job
await scheduler.cancel(jobId);

// Process pending (called by cron)
await scheduler.processPendingJobs();
```

### Helper Functions

```typescript
// Check if content is published
const published = isContentPublished(content);

// Filter published content
const publishedItems = filterPublishedContent(items);
```

## Exports

- `HealthMonitor` - Health check manager
- `AuditLogger` - Audit logging system
- `ErrorHandler` - Error handling utilities
- `ContentScheduler` - Content scheduling
- `MediaFlareError` - Base error class
- `setGlobalErrorHandler` - Set global handler
- `getGlobalErrorHandler` - Get global handler
- `asyncHandler` - Async error wrapper
- `isContentPublished` - Check publish status
- `filterPublishedContent` - Filter published items

## Types

- `HealthCheck` - Health check result
- `HealthStatus` - Health status enum
- `SystemHealth` - System health report
- `AuditEvent` - Audit log event
- `AuditConfig` - Audit configuration
- `ErrorContext` - Error context data
- `ErrorResponse` - Error response format
- `ScheduleJob` - Scheduled job
- `SchedulerConfig` - Scheduler configuration

## Upcoming Features

### Performance Monitoring
- **Request Metrics** - Response time tracking
- **Resource Monitoring** - CPU, memory, bandwidth usage
- **Database Metrics** - Query performance tracking
- **Cache Hit Rates** - Cache effectiveness metrics
- **Custom Metrics** - Application-specific metrics

### Advanced Health Checks
- **Dependency Checks** - External service monitoring
- **Custom Health Probes** - User-defined health checks
- **Health History** - Historical health data
- **Health Dashboards** - Visual health status
- **Auto-recovery** - Automatic recovery actions

### Enhanced Audit Logging
- **Compliance Reports** - GDPR, HIPAA, SOC2 reports
- **Data Retention Policies** - Configurable retention
- **Audit Trail Export** - Export for external analysis
- **Real-time Alerts** - Instant security notifications
- **Forensic Analysis** - Detailed investigation tools

### Alerting System
- **Alert Rules** - Configurable alert conditions
- **Multiple Channels** - Email, Slack, PagerDuty, webhooks
- **Alert Aggregation** - Group related alerts
- **Alert Escalation** - Tiered alert handling
- **Alert History** - Track alert patterns

### Advanced Scheduling
- **Recurring Jobs** - Cron-like scheduling
- **Job Dependencies** - Chain related jobs
- **Job Queues** - Priority-based execution
- **Distributed Scheduling** - Multi-instance coordination
- **Schedule Visualization** - Calendar view of schedules

### Observability
- **Distributed Tracing** - Request flow tracking
- **Log Aggregation** - Centralized logging
- **Error Tracking** - Detailed error analysis
- **Performance Profiling** - Code-level performance data
- **Custom Dashboards** - Build monitoring dashboards

### Integration
- **APM Integration** - New Relic, DataDog, AppDynamics
- **Log Services** - LogRocket, Sentry, Rollbar
- **Metrics Platforms** - Prometheus, Grafana
- **Incident Management** - PagerDuty, Opsgenie
- **Analytics** - Google Analytics, Mixpanel

## License

MIT