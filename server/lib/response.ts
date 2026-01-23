/**
 * Response Envelope Helpers
 * [CRITICAL] Pattern CRIT-007: All routes MUST use these helpers
 * Per API Contract Section 1.3 - Response Envelope Format
 * Per Architecture ADR-005 (Response Envelope Design)
 */

import { Response } from 'express';

/**
 * Standard success response with data.
 * [CRITICAL] ZERO-TOLERANCE RULE: All success responses use this helper.
 * Direct res.json() forbidden in routes.
 */
export function sendSuccess<T>(res: Response, data: T): Response {
  return res.json({
    data,
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}

/**
 * Created response (201) with data.
 */
export function sendCreated<T>(res: Response, data: T): Response {
  return res.status(201).json({
    data,
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}

/**
 * Paginated list response.
 * Per API Contract Section 1.5 - Pagination
 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  pagination: {
    page: number;
    limit: number;
    total: number;
  }
): Response {
  const { page, limit, total } = pagination;
  const totalPages = Math.ceil(total / limit);
  const hasMore = page < totalPages;

  return res.json({
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore,
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}

/**
 * No content response (204).
 */
export function sendNoContent(res: Response): Response {
  return res.status(204).end();
}

/**
 * Error response.
 * Per API Contract Section 1.3 - Response Envelope Format (Error Response)
 * Note: This is typically called by the error handler middleware,
 * not directly in routes. Use throw new AppError() in routes.
 */
export function sendError(
  res: Response,
  statusCode: number,
  errorCode: string,
  message: string,
  details?: unknown
): Response {
  return res.status(statusCode).json({
    error: {
      code: errorCode,
      message,
      ...(details !== undefined && { details }),
    },
  });
}
