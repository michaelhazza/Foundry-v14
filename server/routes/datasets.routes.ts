/**
 * Dataset Routes
 * Per API Contract Section 3.8
 */

import { Router } from 'express';
import { z } from 'zod';
import fs from 'fs';
import { validateBody } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams, validateEnum } from '../lib/validation.js';
import * as datasetService from '../services/dataset.service.js';
import type { DatasetFormat } from '../types/models.js';

const router = Router({ mergeParams: true });

// Validation schemas
const CreateDatasetSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  format: z.enum(['csv', 'json', 'jsonl']),
  schemaMappingId: z.number().int().positive().optional(),
});

/**
 * POST /api/projects/:projectId/datasets
 * Create dataset and queue generation job
 */
router.post('/', authenticate, validateBody(CreateDatasetSchema), async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const result = await datasetService.createDataset(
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
 * GET /api/projects/:projectId/datasets
 * List datasets
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);

    const format = req.query.format
      ? validateEnum(req.query.format as string, ['csv', 'json', 'jsonl'] as const, 'format')
      : undefined;

    const { datasets, total } = await datasetService.listDatasets(
      req.user!.organizationId,
      projectId,
      { page, limit, format: format as DatasetFormat | undefined }
    );

    return sendPaginated(res, datasets, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId/datasets/:datasetId
 * Get dataset
 */
router.get('/:datasetId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const datasetId = parseIntParam(req.params.datasetId, 'datasetId');

    const result = await datasetService.getDataset(
      req.user!.organizationId,
      projectId,
      datasetId
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId/datasets/:datasetId/download
 * Download dataset file
 */
router.get('/:datasetId/download', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const datasetId = parseIntParam(req.params.datasetId, 'datasetId');

    const { path: filePath, filename, contentType } = await datasetService.getDatasetFilePath(
      req.user!.organizationId,
      projectId,
      datasetId
    );

    // Check file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Dataset file not found',
        },
      });
    }

    // Set headers for download
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Stream file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/projects/:projectId/datasets/:datasetId
 * Delete dataset (soft delete)
 */
router.delete('/:datasetId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const datasetId = parseIntParam(req.params.datasetId, 'datasetId');

    await datasetService.deleteDataset(
      req.user!.organizationId,
      projectId,
      datasetId
    );
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
