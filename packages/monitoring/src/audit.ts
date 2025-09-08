import { MediaFlareEnv } from './types';

export interface AuditEvent {
  id: string;
  timestamp: Date;
  userId?: string;
  userAgent?: string;
  ip?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, any>;
  success: boolean;
  error?: string;
  duration?: number; // milliseconds
}

export interface AuditConfig {
  enabled?: boolean;
  logLevels?: ('create' | 'read' | 'update' | 'delete' | 'auth' | 'admin' | 'system')[];
  retentionDays?: number;
  batchSize?: number;
  flushInterval?: number; // milliseconds
}

export class AuditLogger {
  private config: AuditConfig;
  private env: MediaFlareEnv;
  private eventBuffer: AuditEvent[] = [];
  private lastFlush: number = Date.now();
  
  constructor(env: MediaFlareEnv, config: AuditConfig = {}) {
    this.env = env;
    this.config = {
      enabled: config.enabled !== false,
      logLevels: config.logLevels || ['create', 'update', 'delete', 'auth', 'admin'],
      retentionDays: config.retentionDays || 90,
      batchSize: config.batchSize || 100,
      flushInterval: config.flushInterval || 60000 // 1 minute
    };
  }
  
  // Log an audit event
  async log(event: Omit<AuditEvent, 'id' | 'timestamp'>): Promise<void> {
    if (!this.config.enabled) {
      return;
    }
    
    const action = this.extractAction(event.action);
    if (this.config.logLevels && !this.config.logLevels.includes(action as any)) {
      return;
    }
    
    const auditEvent: AuditEvent = {
      id: this.generateEventId(),
      timestamp: new Date(),
      ...event
    };
    
    // Add to buffer
    this.eventBuffer.push(auditEvent);
    
    // Flush if buffer is full or enough time has passed
    const now = Date.now();
    if (this.eventBuffer.length >= this.config.batchSize! ||
        (now - this.lastFlush) >= this.config.flushInterval!) {
      await this.flush();
    }
  }
  
  // Log content operation
  async logContentOperation(
    action: 'create' | 'read' | 'update' | 'delete',
    contentType: string,
    contentId: string,
    userId?: string,
    metadata?: {
      userAgent?: string;
      ip?: string;
      details?: Record<string, any>;
      success?: boolean;
      error?: string;
      duration?: number;
    }
  ): Promise<void> {
    await this.log({
      action: `content.${action}`,
      resource: contentType,
      resourceId: contentId,
      userId,
      userAgent: metadata?.userAgent,
      ip: metadata?.ip,
      details: metadata?.details,
      success: metadata?.success !== false,
      error: metadata?.error,
      duration: metadata?.duration
    });
  }
  
  // Log authentication event
  async logAuth(
    action: 'login' | 'logout' | 'token_created' | 'token_revoked' | 'failed_login',
    userId?: string,
    metadata?: {
      userAgent?: string;
      ip?: string;
      details?: Record<string, any>;
      success?: boolean;
      error?: string;
    }
  ): Promise<void> {
    await this.log({
      action: `auth.${action}`,
      resource: 'authentication',
      resourceId: userId,
      userId,
      userAgent: metadata?.userAgent,
      ip: metadata?.ip,
      details: metadata?.details,
      success: metadata?.success !== false,
      error: metadata?.error
    });
  }
  
  // Log admin action
  async logAdmin(
    action: string,
    resource: string,
    resourceId?: string,
    userId?: string,
    metadata?: {
      userAgent?: string;
      ip?: string;
      details?: Record<string, any>;
      success?: boolean;
      error?: string;
      duration?: number;
    }
  ): Promise<void> {
    await this.log({
      action: `admin.${action}`,
      resource,
      resourceId,
      userId,
      userAgent: metadata?.userAgent,
      ip: metadata?.ip,
      details: metadata?.details,
      success: metadata?.success !== false,
      error: metadata?.error,
      duration: metadata?.duration
    });
  }
  
  // Log system event
  async logSystem(
    action: string,
    details?: Record<string, any>,
    success: boolean = true,
    error?: string
  ): Promise<void> {
    await this.log({
      action: `system.${action}`,
      resource: 'system',
      details,
      success,
      error
    });
  }
  
  // Flush events to storage
  async flush(): Promise<void> {
    if (this.eventBuffer.length === 0) {
      return;
    }
    
    const events = [...this.eventBuffer];
    this.eventBuffer = [];
    this.lastFlush = Date.now();
    
    try {
      await this.persistEvents(events);
    } catch (error) {
      console.error('Failed to persist audit events:', error);
      // Re-add events to buffer for retry
      this.eventBuffer.unshift(...events);
    }
  }
  
  // Get audit events (for admin interface)
  async getEvents(options: {
    limit?: number;
    offset?: number;
    userId?: string;
    action?: string;
    resource?: string;
    startDate?: Date;
    endDate?: Date;
    success?: boolean;
  } = {}): Promise<AuditEvent[]> {
    if (!this.env.KV) {
      return [];
    }
    
    try {
      // Get events from KV store
      const list = await this.env.KV.list({ 
        prefix: 'audit:event:', 
        limit: options.limit || 1000 
      });
      
      const events: AuditEvent[] = [];
      
      for (const key of list.keys) {
        const eventData = await this.env.KV.get(key.name, 'json') as AuditEvent | null;
        if (eventData) {
          const event = {
            ...eventData,
            timestamp: new Date(eventData.timestamp)
          };
          
          // Apply filters
          if (options.userId && event.userId !== options.userId) continue;
          if (options.action && !event.action.includes(options.action)) continue;
          if (options.resource && event.resource !== options.resource) continue;
          if (options.success !== undefined && event.success !== options.success) continue;
          if (options.startDate && event.timestamp < options.startDate) continue;
          if (options.endDate && event.timestamp > options.endDate) continue;
          
          events.push(event);
        }
      }
      
      // Sort by timestamp (newest first)
      events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      
      // Apply offset and limit
      const offset = options.offset || 0;
      const limit = options.limit || 100;
      
      return events.slice(offset, offset + limit);
    } catch (error) {
      console.error('Error retrieving audit events:', error);
      return [];
    }
  }
  
  // Get audit statistics
  async getStats(days: number = 30): Promise<{
    totalEvents: number;
    successfulEvents: number;
    failedEvents: number;
    actionBreakdown: Record<string, number>;
    resourceBreakdown: Record<string, number>;
    userBreakdown: Record<string, number>;
    dailyActivity: { date: string; count: number }[];
  }> {
    const cutoff = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
    const events = await this.getEvents({ 
      startDate: cutoff,
      limit: 10000 // Get more events for statistics
    });
    
    const stats = {
      totalEvents: events.length,
      successfulEvents: events.filter(e => e.success).length,
      failedEvents: events.filter(e => !e.success).length,
      actionBreakdown: {} as Record<string, number>,
      resourceBreakdown: {} as Record<string, number>,
      userBreakdown: {} as Record<string, number>,
      dailyActivity: [] as { date: string; count: number }[]
    };
    
    // Build breakdowns
    for (const event of events) {
      // Action breakdown
      const action = event.action.split('.')[0];
      stats.actionBreakdown[action] = (stats.actionBreakdown[action] || 0) + 1;
      
      // Resource breakdown
      stats.resourceBreakdown[event.resource] = (stats.resourceBreakdown[event.resource] || 0) + 1;
      
      // User breakdown
      if (event.userId) {
        stats.userBreakdown[event.userId] = (stats.userBreakdown[event.userId] || 0) + 1;
      }
    }
    
    // Daily activity
    const dailyCounts: Record<string, number> = {};
    for (const event of events) {
      const date = event.timestamp.toISOString().split('T')[0];
      dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    }
    
    stats.dailyActivity = Object.entries(dailyCounts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
    
    return stats;
  }
  
  // Clean up old events
  async cleanup(): Promise<number> {
    if (!this.env.KV || !this.config.retentionDays) {
      return 0;
    }
    
    const cutoff = new Date(Date.now() - (this.config.retentionDays * 24 * 60 * 60 * 1000));
    const list = await this.env.KV.list({ prefix: 'audit:event:' });
    
    let cleaned = 0;
    
    for (const key of list.keys) {
      const eventData = await this.env.KV.get(key.name, 'json') as AuditEvent | null;
      if (eventData && new Date(eventData.timestamp) < cutoff) {
        await this.env.KV.delete(key.name);
        cleaned++;
      }
    }
    
    console.log(`Cleaned up ${cleaned} old audit events`);
    return cleaned;
  }
  
  // Persist events to storage
  private async persistEvents(events: AuditEvent[]): Promise<void> {
    if (!this.env.KV) {
      // Fallback to console logging if no KV store
      for (const event of events) {
        console.log('AUDIT:', JSON.stringify(event));
      }
      return;
    }
    
    // Store events in KV with TTL
    const ttlSeconds = this.config.retentionDays! * 24 * 60 * 60;
    
    for (const event of events) {
      await this.env.KV.put(
        `audit:event:${event.id}`,
        JSON.stringify(event),
        { expirationTtl: ttlSeconds }
      );
    }
  }
  
  private extractAction(action: string): string {
    const parts = action.split('.');
    return parts[0] as any;
  }
  
  private generateEventId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // Middleware to automatically log requests
  middleware() {
    return async (
      handler: (request: Request, context: any) => Promise<Response>,
      request: Request,
      context: any
    ): Promise<Response> => {
      const startTime = Date.now();
      const url = new URL(request.url);
      
      let success = true;
      let error: string | undefined;
      
      try {
        const response = await handler(request, context);
        success = response.status < 400;
        
        if (!success) {
          error = `HTTP ${response.status}`;
        }
        
        return response;
      } catch (err) {
        success = false;
        error = err instanceof Error ? err.message : String(err);
        throw err;
      } finally {
        const duration = Date.now() - startTime;
        
        // Extract user info from request
        const userId = this.extractUserId(request);
        const userAgent = request.headers.get('user-agent') || undefined;
        const ip = this.extractIP(request);
        
        // Determine action and resource
        const { action, resource, resourceId } = this.parseRequestAction(request, url);
        
        // Log the event
        await this.log({
          action,
          resource,
          resourceId,
          userId,
          userAgent,
          ip,
          success,
          error,
          duration,
          details: {
            method: request.method,
            path: url.pathname,
            query: url.search,
            status: success ? 'success' : 'error'
          }
        });
      }
    };
  }
  
  private extractUserId(request: Request): string | undefined {
    // Try to extract user ID from Authorization header or other sources
    const auth = request.headers.get('authorization');
    if (auth && auth.startsWith('Bearer ')) {
      // This is a simplified example - in practice you'd decode/verify the token
      return auth.substring(7);
    }
    return undefined;
  }
  
  private extractIP(request: Request): string | undefined {
    return request.headers.get('cf-connecting-ip') ||
           request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
           request.headers.get('x-real-ip') ||
           undefined;
  }
  
  private parseRequestAction(request: Request, url: URL): {
    action: string;
    resource: string;
    resourceId?: string;
  } {
    const method = request.method.toLowerCase();
    const path = url.pathname;
    
    // Parse API paths
    if (path.startsWith('/api/')) {
      const parts = path.split('/').filter(Boolean);
      const resource = parts[1] || 'unknown';
      const resourceId = parts[2] || undefined;
      
      let action = 'unknown';
      switch (method) {
        case 'get':
          action = resourceId ? 'read' : 'list';
          break;
        case 'post':
          action = 'create';
          break;
        case 'put':
        case 'patch':
          action = 'update';
          break;
        case 'delete':
          action = 'delete';
          break;
      }
      
      return { action: `api.${action}`, resource, resourceId };
    }
    
    // Parse admin paths
    if (path.startsWith('/admin/')) {
      return { action: 'admin.access', resource: 'admin' };
    }
    
    // Parse page views
    return { action: 'page.view', resource: 'page', resourceId: path };
  }
}