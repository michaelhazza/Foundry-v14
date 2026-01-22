/**
 * Project Routes
 * Per API Contract Section 3.3 - Project Management Endpoints
 * [CRITICAL] All routes use response helpers (Pattern CRIT-007)
 * [CRITICAL] All validation uses parseIntParam (Pattern CRIT-006)
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams, validateEnum } from '../lib/validation.js';
import * as projectService from '../services/project.service.js';
import type { ProjectStatus } from '../types/models.js';

const router = Router();

// Validation schemas
const CreateProjectSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  description: z.string().max(1000).optional(),
});

const UpdateProjectSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  description: z.string().max(1000).optional(),
  status: z.enum(['active', 'processing', 'completed', 'archived']).optional(),
});

/**
 * POST /api/projects
 * Create new project
 */
router.post('/', authenticate, validateBody(CreateProjectSchema), async (req, res, next) => {
  try {
    const result = await projectService.createProject(
      req.user!.organizationId,
      req.user!.userId,
      req.body
    );
    return sendCreated(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects
 * List projects
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);
    const status = req.query.status as string | undefined;

    // Validate status if provided
    const validatedStatus = status
      ? validateEnum(status, ['active', 'processing', 'completed', 'archived'] as const, 'status')
      : undefined;

    const { projects, total } = await projectService.listProjects(
      req.user!.organizationId,
      { page, limit, status: validatedStatus as ProjectStatus | undefined }
    );

    return sendPaginated(res, projects, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId
 * Get project details
 */
router.get('/:projectId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const result = await projectService.getProject(req.user!.organizationId, projectId);
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/projects/:projectId
 * Update project
 */
router.put('/:projectId', authenticate, validateBody(UpdateProjectSchema), async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const result = await projectService.updateProject(
      req.user!.organizationId,
      projectId,
      req.body
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/projects/:projectId
 * Delete project (soft delete)
 */
router.delete('/:projectId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    await projectService.deleteProject(req.user!.organizationId, projectId);
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
