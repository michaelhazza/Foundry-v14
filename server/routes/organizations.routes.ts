/**
 * Organization Routes
 * Per API Contract Section 3.2 - Organization & Team Management Endpoints
 * [CRITICAL] All routes use response helpers (Pattern CRIT-007)
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate, requireOwnerOrAdmin } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams, validateEnum } from '../lib/validation.js';
import * as orgService from '../services/organization.service.js';
import type { UserRole } from '../types/models.js';

const router = Router();

// Validation schemas
const UpdateOrganizationSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
});

const CreateInvitationSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['admin', 'member']),
});

const AcceptInvitationSchema = z.object({
  token: z.string().uuid('Invalid invitation token'),
  name: z.string().max(100).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const UpdateRoleSchema = z.object({
  role: z.enum(['admin', 'member']),
});

/**
 * GET /api/organizations/current
 * Get current organization details
 */
router.get('/current', authenticate, async (req, res, next) => {
  try {
    const result = await orgService.getCurrentOrganization(req.user!.organizationId);
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/organizations/current
 * Update organization details (owner/admin only)
 */
router.put('/current', authenticate, requireOwnerOrAdmin, validateBody(UpdateOrganizationSchema), async (req, res, next) => {
  try {
    const result = await orgService.updateOrganization(
      req.user!.organizationId,
      req.user!.role,
      req.body
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/organizations/members
 * List organization members
 */
router.get('/members', authenticate, async (req, res, next) => {
  try {
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);
    const role = req.query.role as string | undefined;

    // Validate role if provided
    const validatedRole = role
      ? validateEnum(role, ['owner', 'admin', 'member'] as const, 'role')
      : undefined;

    const { members, total } = await orgService.listMembers(req.user!.organizationId, {
      page,
      limit,
      role: validatedRole as UserRole | undefined,
    });

    return sendPaginated(res, members, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/organizations/members/:userId/role
 * Update member role (owner only)
 */
router.patch('/members/:userId/role', authenticate, validateBody(UpdateRoleSchema), async (req, res, next) => {
  try {
    const memberId = parseIntParam(req.params.userId, 'userId');
    const result = await orgService.updateMemberRole(
      req.user!.organizationId,
      req.user!.role,
      memberId,
      req.body.role
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/organizations/members/:userId
 * Remove member from organization
 */
router.delete('/members/:userId', authenticate, async (req, res, next) => {
  try {
    const memberId = parseIntParam(req.params.userId, 'userId');
    await orgService.removeMember(
      req.user!.organizationId,
      req.user!.role,
      req.user!.userId,
      memberId
    );
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
