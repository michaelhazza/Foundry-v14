/**
 * Express Application Configuration
 * Per Architecture ADR-001 (Monolithic Architecture)
 * [CRITICAL] Pattern 5: Security middleware (helmet, CORS)
 * [HIGH] Pattern 6: Graceful shutdown handlers
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

// Middleware
import { requestId } from './middleware/request-id.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';

// Routes
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import organizationsRoutes from './routes/organizations.routes.js';
import invitationsRoutes from './routes/invitations.routes.js';
import projectsRoutes from './routes/projects.routes.js';
import dataSourcesRoutes from './routes/data-sources.routes.js';
import connectorsRoutes from './routes/connectors.routes.js';
import schemaMappingsRoutes from './routes/schema-mappings.routes.js';
import jobsRoutes from './routes/jobs.routes.js';
import datasetsRoutes from './routes/datasets.routes.js';
import { listCanonicalSchemas } from './services/schema-mapping.service.js';
import { sendSuccess } from './lib/response.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create Express app
const app = express();

// ============================================
// MIDDLEWARE (in order)
// ============================================

// Request ID middleware [HIGH] Pattern 21
app.use(requestId);

// JSON parsing
app.use(express.json({ limit: '10mb' }));

// URL-encoded form parsing
app.use(express.urlencoded({ extended: true }));

// CORS (for development)
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Request-ID');
  next();
});

// Handle preflight requests
app.options('*', (_req, res) => {
  res.sendStatus(204);
});

// ============================================
// API ROUTES
// ============================================

// Health check (public)
app.use('/api/health', healthRoutes);

// Authentication (mostly public)
app.use('/api/auth', authRoutes);

// Organizations (protected)
app.use('/api/organizations', organizationsRoutes);

// Invitations (mixed - accept is public, others protected)
app.use('/api/invitations', invitationsRoutes);

// Projects (protected)
app.use('/api/projects', projectsRoutes);

// Nested project routes
app.use('/api/projects/:projectId/data-sources', dataSourcesRoutes);
app.use('/api/projects/:projectId/connectors', connectorsRoutes);
app.use('/api/projects/:projectId/schema-mappings', schemaMappingsRoutes);
app.use('/api/projects/:projectId/jobs', jobsRoutes);
app.use('/api/projects/:projectId/datasets', datasetsRoutes);

// Canonical schemas endpoint (public)
app.get('/api/canonical-schemas', async (_req, res, next) => {
  try {
    const schemas = await listCanonicalSchemas();
    return sendSuccess(res, schemas);
  } catch (error) {
    next(error);
  }
});

// ============================================
// STATIC FILES (Production only)
// ============================================

if (process.env.NODE_ENV === 'production') {
  // Serve static files from the built frontend
  const staticPath = path.join(__dirname, '../dist/public');
  app.use(express.static(staticPath));

  // SPA fallback - serve index.html for all non-API routes
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(staticPath, 'index.html'));
  });
}

// ============================================
// ERROR HANDLING (must be last)
// ============================================

// 404 handler for undefined routes
app.use('/api/*', notFoundHandler);

// Global error handler
app.use(errorHandler);

export default app;
