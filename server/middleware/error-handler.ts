/**
 * Global Error Handling Middleware
 * [CRITICAL] Pattern 12: All errors handled consistently
 * Per API Contract Section 1.3 - Response Envelope Format (Error Response)
 */

import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/index.js';

/**
 * Global error handling middleware.
 * Catches all errors and returns consistent error response.
 *
 * IMPORTANT: This middleware MUST be registered last, after all routes.
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log error for debugging
  console.error('Error:', {
    name: err.name,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    requestId: res.locals.requestId,
    path: req.path,
    method: req.method,
  });

  // Handle known AppError instances
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined && { details: err.details }),
      },
    });
    return;
  }

  // Handle Zod validation errors
  if (err.name === 'ZodError') {
    const zodError = err as unknown as { issues: Array<{ path: string[]; message: string }> };
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: zodError.issues.map(issue => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid token',
      },
    });
    return;
  }

  if (err.name === 'TokenExpiredError') {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token expired',
      },
    });
    return;
  }

  // Handle multer errors
  if (err.name === 'MulterError') {
    const multerError = err as unknown as { code: string };
    if (multerError.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'File too large',
        },
      });
      return;
    }
    res.status(400).json({
      error: {
        code: 'BAD_REQUEST',
        message: err.message,
      },
    });
    return;
  }

  // Handle unexpected errors (500)
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : err.message,
    },
  });
}

/**
 * 404 Not Found handler for undefined routes.
 * Must be registered after all route handlers.
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
  });
}
