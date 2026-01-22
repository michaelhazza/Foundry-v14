/**
 * Health Check Routes
 * Per Constitution Section C - Health Endpoint
 * Per API Contract Section 2 - Base URL and Health
 */

import { Router } from 'express';
import { checkHealth as checkDbHealth } from '../db/index.js';

const router = Router();

/**
 * GET /api/health
 * Health check endpoint
 * Response format per API Contract:
 * {
 *   "status": "ok",
 *   "timestamp": "2026-01-23T10:30:00.000Z"
 * }
 */
router.get('/', async (_req, res) => {
  const dbHealthy = await checkDbHealth();

  const status = dbHealthy ? 'ok' : 'degraded';
  const statusCode = dbHealthy ? 200 : 503;

  res.status(statusCode).json({
    status,
    timestamp: new Date().toISOString(),
    services: {
      database: dbHealthy ? 'healthy' : 'unhealthy',
    },
  });
});

/**
 * GET /api/health/ready
 * Readiness probe - indicates if the service is ready to accept requests
 */
router.get('/ready', async (_req, res) => {
  const dbHealthy = await checkDbHealth();

  if (dbHealthy) {
    res.status(200).json({ ready: true });
  } else {
    res.status(503).json({ ready: false });
  }
});

/**
 * GET /api/health/live
 * Liveness probe - indicates if the service is running
 */
router.get('/live', (_req, res) => {
  res.status(200).json({ live: true });
});

export default router;
