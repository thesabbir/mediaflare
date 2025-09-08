import { MediaFlareEnv } from './types';

export interface HealthCheck {
  name: string;
  check: (env: MediaFlareEnv) => Promise<HealthStatus>;
  timeout?: number; // ms
  required?: boolean;
}

export interface HealthStatus {
  status: 'healthy' | 'unhealthy' | 'degraded';
  message?: string;
  details?: Record<string, any>;
  responseTime?: number;
}

export interface SystemHealth {
  overall: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  version?: string;
  uptime?: number;
  checks: Record<string, HealthStatus>;
}

export class HealthMonitor {
  private checks: Map<string, HealthCheck> = new Map();
  private startTime: number = Date.now();

  constructor() {
    // Register default health checks
    this.registerDefaults();
  }

  private registerDefaults() {
    // Database connectivity check
    this.register({
      name: 'database',
      required: true,
      timeout: 5000,
      check: async (env: MediaFlareEnv) => {
        if (!env.DB) {
          return {
            status: 'degraded',
            message: 'Database not configured'
          };
        }

        try {
          const start = Date.now();
          const result = await env.DB.exec('SELECT 1 as health_check');
          const responseTime = Date.now() - start;
          
          return {
            status: 'healthy',
            message: 'Database connection successful',
            responseTime,
            details: {
              connected: true,
              queryTime: responseTime
            }
          };
        } catch (error: any) {
          return {
            status: 'unhealthy',
            message: `Database connection failed: ${error.message}`,
            details: { error: error.message }
          };
        }
      }
    });

    // KV store check
    this.register({
      name: 'kv',
      required: false,
      timeout: 3000,
      check: async (env: MediaFlareEnv) => {
        if (!env.KV) {
          return {
            status: 'degraded',
            message: 'KV store not configured'
          };
        }

        try {
          const start = Date.now();
          const testKey = `health_check_${Date.now()}`;
          const testValue = 'ok';
          
          await env.KV.put(testKey, testValue, { expirationTtl: 60 });
          const retrieved = await env.KV.get(testKey);
          await env.KV.delete(testKey);
          
          const responseTime = Date.now() - start;
          
          if (retrieved === testValue) {
            return {
              status: 'healthy',
              message: 'KV store operational',
              responseTime,
              details: { connected: true, writeRead: true }
            };
          } else {
            return {
              status: 'unhealthy',
              message: 'KV store write/read test failed',
              details: { expected: testValue, received: retrieved }
            };
          }
        } catch (error: any) {
          return {
            status: 'unhealthy',
            message: `KV store error: ${error.message}`,
            details: { error: error.message }
          };
        }
      }
    });

    // R2 storage check
    this.register({
      name: 'storage',
      required: false,
      timeout: 5000,
      check: async (env: MediaFlareEnv) => {
        if (!env.BUCKET) {
          return {
            status: 'degraded',
            message: 'R2 bucket not configured'
          };
        }

        try {
          const start = Date.now();
          const testKey = `health_check_${Date.now()}.txt`;
          const testContent = 'health check';
          
          // Test write
          await env.BUCKET.put(testKey, testContent);
          
          // Test read
          const object = await env.BUCKET.get(testKey);
          const retrieved = await object?.text();
          
          // Cleanup
          await env.BUCKET.delete(testKey);
          
          const responseTime = Date.now() - start;
          
          if (retrieved === testContent) {
            return {
              status: 'healthy',
              message: 'R2 storage operational',
              responseTime,
              details: { connected: true, writeRead: true }
            };
          } else {
            return {
              status: 'unhealthy',
              message: 'R2 storage write/read test failed',
              details: { expected: testContent, received: retrieved }
            };
          }
        } catch (error: any) {
          return {
            status: 'unhealthy',
            message: `R2 storage error: ${error.message}`,
            details: { error: error.message }
          };
        }
      }
    });
  }

  register(check: HealthCheck) {
    this.checks.set(check.name, check);
  }

  unregister(name: string) {
    this.checks.delete(name);
  }

  async checkAll(env: MediaFlareEnv): Promise<SystemHealth> {
    const results: Record<string, HealthStatus> = {};
    const promises: Array<Promise<void>> = [];

    // Execute all health checks concurrently
    for (const [name, check] of this.checks) {
      promises.push(
        this.executeCheck(name, check, env).then(result => {
          results[name] = result;
        })
      );
    }

    await Promise.all(promises);

    // Determine overall health
    const overall = this.determineOverallHealth(results);

    return {
      overall,
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      checks: results
    };
  }

  async checkOne(name: string, env: MediaFlareEnv): Promise<HealthStatus | null> {
    const check = this.checks.get(name);
    if (!check) {
      return null;
    }

    return this.executeCheck(name, check, env);
  }

  private async executeCheck(name: string, check: HealthCheck, env: MediaFlareEnv): Promise<HealthStatus> {
    const timeout = check.timeout || 10000; // Default 10s timeout
    
    try {
      const result = await Promise.race([
        check.check(env),
        new Promise<HealthStatus>((_, reject) => {
          setTimeout(() => reject(new Error('Health check timeout')), timeout);
        })
      ]);

      return result;
    } catch (error: any) {
      return {
        status: 'unhealthy',
        message: `Health check '${name}' failed: ${error.message}`,
        details: { error: error.message, timeout }
      };
    }
  }

  private determineOverallHealth(results: Record<string, HealthStatus>): 'healthy' | 'unhealthy' | 'degraded' {
    const statuses = Object.entries(results);
    
    // If any required check is unhealthy, system is unhealthy
    const requiredChecks = Array.from(this.checks.entries())
      .filter(([_, check]) => check.required !== false);
    
    for (const [name, check] of requiredChecks) {
      const status = results[name];
      if (status?.status === 'unhealthy') {
        return 'unhealthy';
      }
    }
    
    // If any check is unhealthy or degraded, system is degraded
    const hasUnhealthy = statuses.some(([_, status]) => status.status === 'unhealthy');
    const hasDegraded = statuses.some(([_, status]) => status.status === 'degraded');
    
    if (hasUnhealthy || hasDegraded) {
      return 'degraded';
    }
    
    return 'healthy';
  }

  // Create HTTP response for health check endpoint
  createResponse(health: SystemHealth, detailed: boolean = false): Response {
    const status = health.overall === 'healthy' ? 200 : 
                  health.overall === 'degraded' ? 503 : 503;

    const body = detailed ? health : {
      status: health.overall,
      timestamp: health.timestamp
    };

    return new Response(JSON.stringify(body, null, 2), {
      status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'X-Health-Status': health.overall
      }
    });
  }

  // Liveness probe - basic "is the service running" check
  liveness(): Response {
    return new Response(JSON.stringify({
      status: 'alive',
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  }

  // Readiness probe - "is the service ready to serve requests"
  async readiness(env: MediaFlareEnv): Promise<Response> {
    // Only check required services for readiness
    const requiredChecks = Array.from(this.checks.entries())
      .filter(([_, check]) => check.required !== false);

    const results: Record<string, HealthStatus> = {};
    
    for (const [name, check] of requiredChecks) {
      results[name] = await this.executeCheck(name, check, env);
    }

    const isReady = Object.values(results).every(
      status => status.status === 'healthy' || status.status === 'degraded'
    );

    return new Response(JSON.stringify({
      ready: isReady,
      timestamp: new Date().toISOString(),
      checks: results
    }), {
      status: isReady ? 200 : 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  }
}