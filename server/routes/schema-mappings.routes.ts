/**
 * Schema Mapping Routes
 * Per API Contract Section 3.7
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams, parseQueryInt } from '../lib/validation.js';
import * as schemaMappingService from '../services/schema-mapping.service.js';

const router = Router({ mergeParams: true });

// Validation schemas
const FieldMappingSchema = z.object({
  sourceField: z.string(),
  targetField: z.string(),
  transformation: z.string().optional(),
});

const CreateMappingSchema = z.object({
  dataSourceId: z.number().int().positive(),
  name: z.string().min(1, 'Name is required').max(200),
  targetSchema: z.string().min(1, 'Target schema is required'),
  mappings: z.array(FieldMappingSchema),
});

const UpdateMappingSchema = z.object({
  name: z.string().max(200).optional(),
  mappings: z.array(FieldMappingSchema).optional(),
});

/**
 * GET /api/canonical-schemas
 * List available canonical schemas
 */
router.get('/canonical-schemas', async (_req, res, next) => {
  try {
    const schemas = await schemaMappingService.listCanonicalSchemas();
    return sendSuccess(res, schemas);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/projects/:projectId/schema-mappings
 * Create schema mapping
 */
router.post('/', authenticate, validateBody(CreateMappingSchema), async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const result = await schemaMappingService.createSchemaMapping(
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
 * GET /api/projects/:projectId/schema-mappings
 * List schema mappings
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);
    const dataSourceId = req.query.dataSourceId
      ? parseQueryInt(req.query.dataSourceId as string, 0, 'dataSourceId')
      : undefined;

    const { mappings, total } = await schemaMappingService.listSchemaMappings(
      req.user!.organizationId,
      projectId,
      { page, limit, dataSourceId }
    );

    return sendPaginated(res, mappings, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId/schema-mappings/:mappingId
 * Get schema mapping
 */
router.get('/:mappingId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const mappingId = parseIntParam(req.params.mappingId, 'mappingId');

    const result = await schemaMappingService.getSchemaMapping(
      req.user!.organizationId,
      projectId,
      mappingId
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/projects/:projectId/schema-mappings/:mappingId
 * Update schema mapping
 */
router.put('/:mappingId', authenticate, validateBody(UpdateMappingSchema), async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const mappingId = parseIntParam(req.params.mappingId, 'mappingId');

    const result = await schemaMappingService.updateSchemaMapping(
      req.user!.organizationId,
      projectId,
      mappingId,
      req.body
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/projects/:projectId/schema-mappings/:mappingId
 * Delete schema mapping
 */
router.delete('/:mappingId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const mappingId = parseIntParam(req.params.mappingId, 'mappingId');

    await schemaMappingService.deleteSchemaMapping(
      req.user!.organizationId,
      projectId,
      mappingId
    );
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
