/**
 * JWT Token Utilities
 * [CRITICAL] Pattern 7: JWT Secret Validation
 * [CRITICAL] Pattern 8: Cryptographic Randomness
 * Per Architecture ADR-009 (JWT Authentication)
 */

import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from './config.js';

export interface JWTPayload {
  userId: number;
  email: string;
  organizationId: number;
  role: 'owner' | 'admin' | 'member';
}

/**
 * Generate a JWT token.
 * Per ADR-009: Token expires in 24 hours
 *
 * @param payload - User data to encode in token
 * @returns Signed JWT token string
 */
export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: '24h',
  });
}

/**
 * Verify and decode a JWT token.
 *
 * @param token - JWT token to verify
 * @returns Decoded payload if valid
 * @throws Error if token is invalid or expired
 */
export function verifyToken(token: string): JWTPayload {
  const decoded = jwt.verify(token, config.jwtSecret) as JWTPayload & { iat: number; exp: number };

  return {
    userId: decoded.userId,
    email: decoded.email,
    organizationId: decoded.organizationId,
    role: decoded.role,
  };
}

/**
 * Generate a secure random token.
 * [CRITICAL] Pattern 8: Use crypto.randomUUID() for tokens
 * NEVER use Math.random() for security-sensitive values
 *
 * @returns UUID v4 token
 */
export function generateSecureToken(): string {
  return crypto.randomUUID();
}

/**
 * Generate a secure random hex string.
 * [CRITICAL] Pattern 8: Use crypto.randomBytes() for tokens
 *
 * @param bytes - Number of bytes to generate (default 32)
 * @returns Hex-encoded random string
 */
export function generateRandomHex(bytes: number = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}
