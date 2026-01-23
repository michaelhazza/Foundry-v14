/**
 * Express Type Extensions
 * Extends Express Request interface to include custom properties
 */

import { JWTPayload } from '../lib/tokens.js';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }

    interface Locals {
      requestId: string;
    }
  }
}

export {};
