/**
 * Authentication Middleware
 * [CRITICAL] Pattern 5: JWT Token Verification
 * Per Architecture ADR-009 (JWT Authentication)
 * Per API Contract Section 1.4 - Authentication
 */

import { Request, Response, NextFunction } from 'express';
import { verifyToken, JWTPayload } from '../lib/tokens.js';
import { UnauthorizedError, ForbiddenError } from '../errors/index.js';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

/**
 * Middleware to authenticate JWT tokens.
 * Extracts user from token and attaches to req.user
 * Per API Contract: Authorization: Bearer {token}
 */
export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedError('Authentication required');
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Invalid authorization format');
    }

    const token = authHeader.substring(7);

    if (!token) {
      throw new UnauthorizedError('Token missing');
    }

    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      next(error);
    } else if (error instanceof Error) {
      // Handle JWT verification errors
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        next(error);
      } else {
        next(new UnauthorizedError('Authentication failed'));
      }
    } else {
      next(new UnauthorizedError('Authentication failed'));
    }
  }
}

/**
 * Middleware to require specific roles.
 * Must be used after authenticate middleware.
 *
 * @param allowedRoles - Array of roles that can access the route
 */
export function requireRole(...allowedRoles: Array<'owner' | 'admin' | 'member'>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions'));
    }

    next();
  };
}

/**
 * Middleware to require owner or admin role.
 * Convenience wrapper for common permission check.
 */
export function requireOwnerOrAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  return requireRole('owner', 'admin')(req, res, next);
}

/**
 * Optional authentication middleware.
 * Attaches user if valid token present, but doesn't require it.
 */
export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    if (!token) {
      return next();
    }

    const payload = verifyToken(token);
    req.user = payload;
  } catch {
    // Invalid token - just proceed without user
  }

  next();
}
