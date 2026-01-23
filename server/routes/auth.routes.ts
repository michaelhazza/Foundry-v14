/**
 * Authentication Routes
 * Per API Contract Section 3.1 - Authentication Endpoints (10 endpoints)
 * [CRITICAL] All routes use response helpers (Pattern CRIT-007)
 * [CRITICAL] All validation uses parseIntParam (Pattern CRIT-006)
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendNoContent } from '../lib/response.js';
import { validatePassword, isValidEmail } from '../lib/validation.js';
import { ValidationError } from '../errors/index.js';
import * as authService from '../services/auth.service.js';

const router = Router();

// Validation schemas
const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().max(100).optional(),
  organizationName: z.string().min(2, 'Organization name must be at least 2 characters').max(100),
});

const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const EmailSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const TokenSchema = z.object({
  token: z.string().uuid('Invalid token format'),
});

const PasswordResetConfirmSchema = z.object({
  token: z.string().uuid('Invalid token format'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

const UpdateProfileSchema = z.object({
  name: z.string().max(100).optional(),
  email: z.string().email('Invalid email address').optional(),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

/**
 * POST /api/auth/register
 * Create new user account with organization (US-101, US-102)
 */
router.post('/register', validateBody(RegisterSchema), async (req, res, next) => {
  try {
    const { email, password, name, organizationName } = req.body;

    // Additional password validation
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      throw new ValidationError(passwordValidation.error!);
    }

    const result = await authService.register({ email, password, name, organizationName });
    return sendCreated(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/login
 * Authenticate existing user (US-101)
 */
router.post('/login', validateBody(LoginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/logout
 * End user session
 */
router.post('/logout', authenticate, async (_req, res, next) => {
  try {
    // JWT is stateless - actual logout happens client-side
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/password-reset/request
 * Initiate password reset flow (US-101)
 */
router.post('/password-reset/request', validateBody(EmailSchema), async (req, res, next) => {
  try {
    const { email } = req.body;
    await authService.requestPasswordReset(email);
    // Always return success for security
    return sendSuccess(res, {
      message: 'If an account exists with this email, a reset link has been sent.',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/password-reset/confirm
 * Complete password reset with token
 */
router.post('/password-reset/confirm', validateBody(PasswordResetConfirmSchema), async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    // Additional password validation
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      throw new ValidationError(passwordValidation.error!);
    }

    await authService.confirmPasswordReset({ token, newPassword });
    return sendSuccess(res, {
      message: 'Password successfully reset. You can now log in.',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/verify-email
 * Verify user email address (US-101)
 */
router.post('/verify-email', validateBody(TokenSchema), async (req, res, next) => {
  try {
    const { token } = req.body;
    const result = await authService.verifyEmail(token);
    return sendSuccess(res, {
      message: 'Email verified successfully. You can now log in.',
      email: result.email,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/verify-email/resend
 * Resend email verification link
 */
router.post('/verify-email/resend', validateBody(EmailSchema), async (req, res, next) => {
  try {
    const { email } = req.body;
    await authService.resendVerification(email);
    // Always return success for security
    return sendSuccess(res, {
      message: 'If an unverified account exists, a new verification email has been sent.',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/verify-email/status
 * Check if email verification is required
 */
router.get('/verify-email/status', async (req, res, next) => {
  try {
    const email = req.query.email as string;
    if (!email || !isValidEmail(email)) {
      throw new ValidationError('Invalid email format');
    }
    const result = await authService.checkVerificationStatus(email);
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/me
 * Retrieve authenticated user's profile
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await authService.getCurrentUser(req.user!.userId);
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/auth/me
 * Update authenticated user's profile
 */
router.put('/me', authenticate, validateBody(UpdateProfileSchema), async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const result = await authService.updateProfile(req.user!.userId, { name, email });
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/change-password
 * Change password (authenticated)
 */
router.post('/change-password', authenticate, validateBody(ChangePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Additional password validation
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      throw new ValidationError(passwordValidation.error!);
    }

    await authService.changePassword(req.user!.userId, { currentPassword, newPassword });
    return sendSuccess(res, {
      message: 'Password changed successfully.',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
