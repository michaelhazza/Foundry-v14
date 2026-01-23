/**
 * Invitation Routes (separate router for non-nested paths)
 * Per API Contract Section 3.2.3-3.2.6
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate, requireOwnerOrAdmin } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams, validateEnum, validatePassword } from '../lib/validation.js';
import { ValidationError } from '../errors/index.js';
import * as orgService from '../services/organization.service.js';

const router = Router();

// Validation schemas
const CreateInvitationSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['admin', 'member']),
});

const AcceptInvitationSchema = z.object({
  token: z.string().uuid('Invalid invitation token'),
  name: z.string().max(100).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

/**
 * POST /api/invitations
 * Send team invitation (owner/admin only)
 */
router.post('/', authenticate, requireOwnerOrAdmin, validateBody(CreateInvitationSchema), async (req, res, next) => {
  try {
    const result = await orgService.sendInvitation(
      req.user!.organizationId,
      req.user!.userId,
      req.user!.role,
      req.body
    );
    return sendCreated(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/invitations
 * List pending invitations (owner/admin only)
 */
router.get('/', authenticate, requireOwnerOrAdmin, async (req, res, next) => {
  try {
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);
    const status = req.query.status as string | undefined;

    // Validate status if provided
    const validatedStatus = status
      ? validateEnum(status, ['pending', 'accepted', 'expired'] as const, 'status')
      : undefined;

    const { invitations, total } = await orgService.listInvitations(
      req.user!.organizationId,
      req.user!.role,
      { page, limit, status: validatedStatus }
    );

    return sendPaginated(res, invitations, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/invitations/accept
 * Accept invitation and create account
 */
router.post('/accept', validateBody(AcceptInvitationSchema), async (req, res, next) => {
  try {
    const { token, name, password } = req.body;

    // Additional password validation
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      throw new ValidationError(passwordValidation.error!);
    }

    const result = await orgService.acceptInvitation({ token, name, password });
    return sendCreated(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/invitations/:invitationId
 * Cancel pending invitation (owner/admin only)
 */
router.delete('/:invitationId', authenticate, requireOwnerOrAdmin, async (req, res, next) => {
  try {
    const invitationId = parseIntParam(req.params.invitationId, 'invitationId');
    await orgService.cancelInvitation(
      req.user!.organizationId,
      req.user!.role,
      invitationId
    );
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
