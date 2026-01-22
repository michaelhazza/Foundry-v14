/**
 * Data Source Routes
 * Per API Contract Section 3.4 - Data Source Endpoints
 * [CRITICAL] Two-step upload pattern (Pattern CRIT-UI-001)
 * [CRITICAL] All routes use response helpers (Pattern CRIT-007)
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';
import { uploadSingle, getUploadedFile } from '../middleware/upload.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams } from '../lib/validation.js';
import { BadRequestError } from '../errors/index.js';
import * as dataSourceService from '../services/data-source.service.js';

const router = Router({ mergeParams: true }); // mergeParams to access :projectId from parent router

// Validation schemas
const CreateDataSourceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  type: z.enum(['csv', 'excel', 'json', 'api']),
  metadata: z.object({
    fileName: z.string().optional(),
    fileSize: z.number().optional(),
  }).optional(),
});

/**
 * POST /api/projects/:projectId/data-sources
 * Step 1: Create data source record
 */
router.post('/', authenticate, validateBody(CreateDataSourceSchema), async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const result = await dataSourceService.createDataSource(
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
 * GET /api/projects/:projectId/data-sources
 * List data sources
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);

    const { dataSources, total } = await dataSourceService.listDataSources(
      req.user!.organizationId,
      projectId,
      { page, limit }
    );

    return sendPaginated(res, dataSources, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId/data-sources/:dataSourceId
 * Get single data source
 */
router.get('/:dataSourceId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const dataSourceId = parseIntParam(req.params.dataSourceId, 'dataSourceId');

    const result = await dataSourceService.getDataSource(
      req.user!.organizationId,
      projectId,
      dataSourceId
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/projects/:projectId/data-sources/:dataSourceId/upload
 * Step 2: Upload file to existing data source
 */
router.post('/:dataSourceId/upload', authenticate, uploadSingle, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const dataSourceId = parseIntParam(req.params.dataSourceId, 'dataSourceId');

    const file = getUploadedFile(req.file);
    if (!file) {
      throw new BadRequestError('No file uploaded');
    }

    const result = await dataSourceService.uploadToDataSource(
      req.user!.organizationId,
      projectId,
      dataSourceId,
      file
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/projects/:projectId/data-sources/:dataSourceId
 * Delete data source (soft delete)
 */
router.delete('/:dataSourceId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const dataSourceId = parseIntParam(req.params.dataSourceId, 'dataSourceId');

    await dataSourceService.deleteDataSource(
      req.user!.organizationId,
      projectId,
      dataSourceId
    );
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
