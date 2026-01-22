/**
 * Request ID Middleware
 * [HIGH] Pattern 21: Request ID Middleware
 * All requests MUST have unique request ID for traceability
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

/**
 * Middleware to generate and attach unique request ID.
 * [CRITICAL] Pattern 8: Use crypto.randomUUID() for tokens
 *
 * Request ID is:
 * - Generated if not provided in X-Request-ID header
 * - Attached to res.locals.requestId for use in responses
 * - Set in response X-Request-ID header
 */
export function requestId(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Use provided request ID or generate new one
  const id = req.headers['x-request-id'] as string || crypto.randomUUID();

  // Store in response locals for use elsewhere
  res.locals.requestId = id;

  // Set response header
  res.setHeader('X-Request-ID', id);

  next();
}
