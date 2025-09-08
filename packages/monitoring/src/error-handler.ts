import { MediaFlareEnv } from './types';
import { ValidationErrors } from './validation';

export interface ErrorContext {
  request: Request;
  env: MediaFlareEnv;
  timestamp: string;
  requestId?: string;
  userAgent?: string;
  ip?: string;
}

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  requestId?: string;
  timestamp: string;
  details?: any;
  stack?: string;
}

export class MediaFlareError extends Error {
  public statusCode: number;
  public code?: string;
  public details?: any;
  
  constructor(message: string, statusCode: number = 500, code?: string, details?: any) {
    super(message);
    this.name = 'MediaFlareError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    
    // Maintain proper stack trace (Node.js specific)
    if (typeof (Error as any).captureStackTrace === 'function') {
      (Error as any).captureStackTrace(this, MediaFlareError);
    }
  }
  
  toJSON(): ErrorResponse {
    return {
      error: this.name,
      message: this.message,
      statusCode: this.statusCode,
      timestamp: new Date().toISOString(),
      details: this.details,
      ...(this.code && { code: this.code })
    };
  }
  
  static badRequest(message: string = 'Bad Request', details?: any): MediaFlareError {
    return new MediaFlareError(message, 400, 'BAD_REQUEST', details);
  }
  
  static unauthorized(message: string = 'Unauthorized', details?: any): MediaFlareError {
    return new MediaFlareError(message, 401, 'UNAUTHORIZED', details);
  }
  
  static forbidden(message: string = 'Forbidden', details?: any): MediaFlareError {
    return new MediaFlareError(message, 403, 'FORBIDDEN', details);
  }
  
  static notFound(message: string = 'Not Found', details?: any): MediaFlareError {
    return new MediaFlareError(message, 404, 'NOT_FOUND', details);
  }
  
  static conflict(message: string = 'Conflict', details?: any): MediaFlareError {
    return new MediaFlareError(message, 409, 'CONFLICT', details);
  }
  
  static unprocessableEntity(message: string = 'Unprocessable Entity', details?: any): MediaFlareError {
    return new MediaFlareError(message, 422, 'UNPROCESSABLE_ENTITY', details);
  }
  
  static tooManyRequests(message: string = 'Too Many Requests', details?: any): MediaFlareError {
    return new MediaFlareError(message, 429, 'TOO_MANY_REQUESTS', details);
  }
  
  static internalServerError(message: string = 'Internal Server Error', details?: any): MediaFlareError {
    return new MediaFlareError(message, 500, 'INTERNAL_SERVER_ERROR', details);
  }
  
  static notImplemented(message: string = 'Not Implemented', details?: any): MediaFlareError {
    return new MediaFlareError(message, 501, 'NOT_IMPLEMENTED', details);
  }
  
  static serviceUnavailable(message: string = 'Service Unavailable', details?: any): MediaFlareError {
    return new MediaFlareError(message, 503, 'SERVICE_UNAVAILABLE', details);
  }
}

export class ErrorHandler {
  private isDevelopment: boolean;
  private enableStackTraces: boolean;
  private logErrors: boolean;
  
  constructor(options: {
    isDevelopment?: boolean;
    enableStackTraces?: boolean;
    logErrors?: boolean;
  } = {}) {
    this.isDevelopment = options.isDevelopment ?? false;
    this.enableStackTraces = options.enableStackTraces ?? this.isDevelopment;
    this.logErrors = options.logErrors ?? true;
  }
  
  async handle(error: Error, context: ErrorContext): Promise<Response> {
    const requestId = context.requestId || this.generateRequestId();
    
    // Log the error
    if (this.logErrors) {
      this.logError(error, { ...context, requestId });
    }
    
    // Handle different error types
    let errorResponse: ErrorResponse;
    
    if (error instanceof MediaFlareError) {
      errorResponse = {
        ...error.toJSON(),
        requestId
      };
    } else if (error instanceof ValidationErrors) {
      errorResponse = {
        error: 'ValidationError',
        message: 'Validation failed',
        statusCode: 422,
        requestId,
        timestamp: new Date().toISOString(),
        details: {
          errors: error.errors
        }
      };
    } else if (error.name === 'SyntaxError' && error.message.includes('JSON')) {
      errorResponse = {
        error: 'SyntaxError',
        message: 'Invalid JSON in request body',
        statusCode: 400,
        requestId,
        timestamp: new Date().toISOString()
      };
    } else {
      // Generic error handling
      errorResponse = {
        error: 'InternalServerError',
        message: this.isDevelopment ? error.message : 'Internal server error',
        statusCode: 500,
        requestId,
        timestamp: new Date().toISOString(),
        ...(this.isDevelopment && { details: { name: error.name } })
      };
    }
    
    // Add stack trace in development
    if (this.enableStackTraces && error.stack) {
      errorResponse.stack = error.stack;
    }
    
    const headers = new Headers({
      'Content-Type': 'application/json',
      'X-Request-ID': requestId,
      'X-Error-Code': errorResponse.error
    });
    
    return new Response(JSON.stringify(errorResponse, null, this.isDevelopment ? 2 : 0), {
      status: errorResponse.statusCode,
      headers
    });
  }
  
  private logError(error: Error, context: ErrorContext): void {
    const logData = {
      timestamp: context.timestamp,
      requestId: context.requestId,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      request: {
        method: context.request.method,
        url: context.request.url,
        userAgent: context.userAgent,
        ip: context.ip
      }
    };
    
    if (error instanceof MediaFlareError && error.statusCode < 500) {
      // Log client errors as warnings
      console.warn('Client Error:', JSON.stringify(logData, null, 2));
    } else {
      // Log server errors as errors
      console.error('Server Error:', JSON.stringify(logData, null, 2));
    }
  }
  
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // Middleware function to wrap route handlers
  middleware() {
    return async (
      handler: (request: Request, context: any) => Promise<Response>,
      request: Request,
      context: any
    ): Promise<Response> => {
      try {
        return await handler(request, context);
      } catch (error) {
        const errorContext: ErrorContext = {
          request,
          env: context.env,
          timestamp: new Date().toISOString(),
          userAgent: request.headers.get('user-agent') || undefined,
          ip: this.getClientIP(request)
        };
        
        return this.handle(error as Error, errorContext);
      }
    };
  }
  
  private getClientIP(request: Request): string | undefined {
    return request.headers.get('cf-connecting-ip') ||
           request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
           request.headers.get('x-real-ip') ||
           undefined;
  }
  
  // Async error boundary for promises
  static async wrap<T>(promise: Promise<T>): Promise<[T | null, Error | null]> {
    try {
      const result = await promise;
      return [result, null];
    } catch (error) {
      return [null, error as Error];
    }
  }
  
  // Create standardized error responses for common scenarios
  static responses = {
    unauthorized(): Response {
      return new Response(JSON.stringify({
        error: 'Unauthorized',
        message: 'Authentication required',
        statusCode: 401,
        timestamp: new Date().toISOString()
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    },
    
    forbidden(): Response {
      return new Response(JSON.stringify({
        error: 'Forbidden',
        message: 'Insufficient permissions',
        statusCode: 403,
        timestamp: new Date().toISOString()
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    },
    
    notFound(resource: string = 'Resource'): Response {
      return new Response(JSON.stringify({
        error: 'NotFound',
        message: `${resource} not found`,
        statusCode: 404,
        timestamp: new Date().toISOString()
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    },
    
    methodNotAllowed(allowed: string[]): Response {
      return new Response(JSON.stringify({
        error: 'MethodNotAllowed',
        message: `Method not allowed. Allowed methods: ${allowed.join(', ')}`,
        statusCode: 405,
        timestamp: new Date().toISOString()
      }), {
        status: 405,
        headers: {
          'Content-Type': 'application/json',
          'Allow': allowed.join(', ')
        }
      });
    },
    
    tooLarge(): Response {
      return new Response(JSON.stringify({
        error: 'PayloadTooLarge',
        message: 'Request payload too large',
        statusCode: 413,
        timestamp: new Date().toISOString()
      }), {
        status: 413,
        headers: { 'Content-Type': 'application/json' }
      });
    },
    
    unsupportedMediaType(): Response {
      return new Response(JSON.stringify({
        error: 'UnsupportedMediaType',
        message: 'Unsupported media type',
        statusCode: 415,
        timestamp: new Date().toISOString()
      }), {
        status: 415,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  };
}

// Global error handler instance
let globalErrorHandler: ErrorHandler;

export function setGlobalErrorHandler(handler: ErrorHandler): void {
  globalErrorHandler = handler;
}

export function getGlobalErrorHandler(): ErrorHandler {
  if (!globalErrorHandler) {
    globalErrorHandler = new ErrorHandler();
  }
  return globalErrorHandler;
}

// Utility functions for error handling
export function asyncHandler(
  handler: (request: Request, context: any) => Promise<Response>
) {
  return async (request: Request, context: any): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      const errorHandler = getGlobalErrorHandler();
      const errorContext: ErrorContext = {
        request,
        env: context.env,
        timestamp: new Date().toISOString(),
        userAgent: request.headers.get('user-agent') || undefined,
        ip: request.headers.get('cf-connecting-ip') || 
             request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
             undefined
      };
      
      return errorHandler.handle(error as Error, errorContext);
    }
  };
}