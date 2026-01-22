/**
 * Job Routes (Background Processing)
 * Per API Contract Section 3.6
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams, validateEnum } from '../lib/validation.js';
import * as jobService from '../services/job.service.js';
import type { JobType, JobStatus } from '../types/models.js';

const router = Router({ mergeParams: true });

// Validation schemas
const CreateJobSchema = z.object({
  type: z.enum(['pii_detection', 'schema_normalization', 'dataset_generation']),
  config: z.record(z.unknown()).optional(),
});

/**
 * POST /api/projects/:projectId/jobs
 * Create and queue a new job
 */
router.post('/', authenticate, validateBody(CreateJobSchema), async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const result = await jobService.createJob(
      req.user!.organizationId,
      projectId,
      req.body
    );
    return sendCreated(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId/jobs
 * List jobs
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);

    const type = req.query.type
      ? validateEnum(
          req.query.type as string,
          ['pii_detection', 'schema_normalization', 'dataset_generation'] as const,
          'type'
        )
      : undefined;

    const status = req.query.status
      ? validateEnum(
          req.query.status as string,
          ['pending', 'processing', 'completed', 'failed'] as const,
          'status'
        )
      : undefined;

    const { jobs, total } = await jobService.listJobs(
      req.user!.organizationId,
      projectId,
      { page, limit, type: type as JobType | undefined, status: status as JobStatus | undefined }
    );

    return sendPaginated(res, jobs, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId/jobs/:jobId
 * Get job status
 */
router.get('/:jobId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const jobId = parseIntParam(req.params.jobId, 'jobId');

    const result = await jobService.getJob(
      req.user!.organizationId,
      projectId,
      jobId
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/projects/:projectId/jobs/:jobId/cancel
 * Cancel a pending or processing job
 */
router.post('/:jobId/cancel', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const jobId = parseIntParam(req.params.jobId, 'jobId');

    await jobService.cancelJob(
      req.user!.organizationId,
      projectId,
      jobId
    );
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
