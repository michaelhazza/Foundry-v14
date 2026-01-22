/**
 * Connector Routes (API Integrations)
 * Per API Contract Section 3.5
 * [CRITICAL] Credentials must be encrypted (Pattern 6)
 */

import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../lib/response.js';
import { parseIntParam, parsePaginationParams } from '../lib/validation.js';
import * as connectorService from '../services/connector.service.js';

const router = Router({ mergeParams: true });

// Validation schemas
const CreateConnectorSchema = z.object({
  type: z.enum(['teamwork_desk']),
  name: z.string().min(1, 'Name is required').max(200),
  credentials: z.record(z.string()),
  config: z.record(z.unknown()).optional(),
});

/**
 * POST /api/projects/:projectId/connectors
 * Create connector
 */
router.post('/', authenticate, validateBody(CreateConnectorSchema), async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const result = await connectorService.createConnector(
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
 * GET /api/projects/:projectId/connectors
 * List connectors
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const { page, limit } = parsePaginationParams(req.query as Record<string, unknown>);

    const { connectors, total } = await connectorService.listConnectors(
      req.user!.organizationId,
      projectId,
      { page, limit }
    );

    return sendPaginated(res, connectors, { page, limit, total });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:projectId/connectors/:connectorId
 * Get connector
 */
router.get('/:connectorId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const connectorId = parseIntParam(req.params.connectorId, 'connectorId');

    const result = await connectorService.getConnector(
      req.user!.organizationId,
      projectId,
      connectorId
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/projects/:projectId/connectors/:connectorId/test
 * Test connector connection
 */
router.post('/:connectorId/test', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const connectorId = parseIntParam(req.params.connectorId, 'connectorId');

    const result = await connectorService.testConnection(
      req.user!.organizationId,
      projectId,
      connectorId
    );
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/projects/:projectId/connectors/:connectorId
 * Delete connector
 */
router.delete('/:connectorId', authenticate, async (req, res, next) => {
  try {
    const projectId = parseIntParam(req.params.projectId, 'projectId');
    const connectorId = parseIntParam(req.params.connectorId, 'connectorId');

    await connectorService.deleteConnector(
      req.user!.organizationId,
      projectId,
      connectorId
    );
    return sendNoContent(res);
  } catch (error) {
    next(error);
  }
});

export default router;
