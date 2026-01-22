/**
 * Parameter Validation Utilities
 * [CRITICAL] Pattern CRIT-006: All route parameters MUST use these helpers
 * Per API Contract Section 1.2 - Parameter Naming Convention
 */

import { BadRequestError, ValidationError } from '../errors/index.js';

/**
 * Parse and validate integer path parameter.
 * [CRITICAL] ZERO-TOLERANCE RULE: All URL parameter parsing uses parseIntParam.
 * Direct parseInt() forbidden in routes.
 *
 * @throws {BadRequestError} If parameter is not a valid positive integer
 */
export function parseIntParam(value: string | string[] | undefined, paramName: string): number {
  // Handle array (take first element)
  const strValue = Array.isArray(value) ? value[0] : value;

  if (!strValue) {
    throw new BadRequestError(`Missing required parameter: ${paramName}`);
  }

  const parsed = parseInt(strValue, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    throw new BadRequestError(`Invalid ${paramName}: must be a positive integer`);
  }

  return parsed;
}

/**
 * Parse and validate optional query integer parameter with default.
 *
 * @returns Parsed integer or default value
 */
export function parseQueryInt(
  value: string | undefined,
  defaultValue: number,
  paramName: string
): number {
  if (value === undefined || value === '') {
    return defaultValue;
  }

  const parsed = parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    throw new BadRequestError(`Invalid ${paramName}: must be a positive integer`);
  }

  return parsed;
}

/**
 * Parse and validate pagination query parameters.
 * Per API Contract Section 1.5 - Pagination
 * [HIGH] Pattern 19: Unbounded Query LIMIT - ALL list queries MUST have LIMIT clause
 */
export function parsePaginationParams(query: Record<string, unknown>): {
  page: number;
  limit: number;
  offset: number;
} {
  const page = parseQueryInt(query.page as string | undefined, 1, 'page');
  const limit = parseQueryInt(query.limit as string | undefined, 20, 'limit');

  // Enforce maximum limit per API Contract (max: 100)
  const cappedLimit = Math.min(limit, 100);

  const offset = (page - 1) * cappedLimit;

  return { page, limit: cappedLimit, offset };
}

/**
 * Validate email format.
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength.
 * Requirements per API Contract: Minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number
 */
export function isValidPassword(password: string): boolean {
  if (password.length < 8) return false;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasUppercase && hasLowercase && hasNumber;
}

/**
 * Validate password and return specific error message if invalid
 */
export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one number' };
  }
  return { valid: true };
}

/**
 * Validate string length with min/max bounds
 */
export function validateStringLength(
  value: string,
  fieldName: string,
  options: { min?: number; max?: number }
): void {
  const { min, max } = options;

  if (min !== undefined && value.length < min) {
    throw new ValidationError(`${fieldName} must be at least ${min} characters`);
  }

  if (max !== undefined && value.length > max) {
    throw new ValidationError(`${fieldName} must be at most ${max} characters`);
  }
}

/**
 * Validate enum value against allowed values
 */
export function validateEnum<T extends string>(
  value: string | undefined,
  allowedValues: readonly T[],
  fieldName: string,
  defaultValue?: T
): T {
  if (value === undefined || value === '') {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new ValidationError(`${fieldName} is required`);
  }

  if (!allowedValues.includes(value as T)) {
    throw new ValidationError(
      `${fieldName} must be one of: ${allowedValues.join(', ')}`
    );
  }

  return value as T;
}
