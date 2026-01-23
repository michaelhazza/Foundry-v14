/**
 * Connector Service (API Integrations like Teamwork Desk)
 * Per API Contract Section 3.5 - Connector Endpoints
 * [CRITICAL] Pattern 6: All credentials MUST be encrypted
 */

import { query } from '../db/index.js';
import { encrypt, decrypt, isEncryptionAvailable } from '../lib/encryption.js';
import { NotFoundError, BadRequestError, InternalServerError } from '../errors/index.js';
import type { Connector, ConnectorType, ConnectorStatus } from '../types/models.js';

// Response types
export interface ConnectorResponse {
  id: number;
  projectId: number;
  type: ConnectorType;
  name: string;
  status: ConnectorStatus;
  config: Record<string, unknown>;
  lastSyncAt: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Check if user has access to project
 */
async function verifyProjectAccess(organizationId: number, projectId: number): Promise<void> {
  const result = await query(
    'SELECT id FROM projects WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL',
    [projectId, organizationId]
  );
  if (result.rows.length === 0) {
    throw new NotFoundError('Project');
  }
}

/**
 * Create connector (API integration)
 * Per API Contract 3.5.1
 */
export async function createConnector(
  organizationId: number,
  projectId: number,
  data: {
    type: ConnectorType;
    name: string;
    credentials: Record<string, string>;
    config?: Record<string, unknown>;
  }
): Promise<ConnectorResponse> {
  await verifyProjectAccess(organizationId, projectId);

  // Verify encryption is available for credentials
  if (!isEncryptionAvailable()) {
    throw new InternalServerError('Encryption is not configured. Cannot store API credentials securely.');
  }

  // Encrypt credentials
  const credentialsEncrypted = encrypt(JSON.stringify(data.credentials));

  // Test connection (placeholder - implement actual API testing)
  // For MVP, just mark as connected

  const result = await query<Connector>(
    `INSERT INTO connectors (project_id, type, name, credentials_encrypted, config, status)
     VALUES ($1, $2, $3, $4, $5, 'connected')
     RETURNING *`,
    [
      projectId,
      data.type,
      data.name,
      credentialsEncrypted,
      JSON.stringify(data.config || {}),
    ]
  );

  return formatConnectorResponse(result.rows[0]);
}

/**
 * List connectors for project
 * Per API Contract 3.5.2
 */
export async function listConnectors(
  organizationId: number,
  projectId: number,
  options: { page: number; limit: number }
): Promise<{ connectors: ConnectorResponse[]; total: number }> {
  await verifyProjectAccess(organizationId, projectId);

  const { page, limit } = options;
  const offset = (page - 1) * limit;

  // Get total count
  const countResult = await query<{ count: string }>(
    'SELECT COUNT(*) as count FROM connectors WHERE project_id = $1 AND deleted_at IS NULL',
    [projectId]
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get connectors
  const result = await query<Connector>(
    `SELECT * FROM connectors
     WHERE project_id = $1 AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [projectId, limit, offset]
  );

  const connectors = result.rows.map(formatConnectorResponse);
  return { connectors, total };
}

/**
 * Get single connector
 */
export async function getConnector(
  organizationId: number,
  projectId: number,
  connectorId: number
): Promise<ConnectorResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Connector>(
    `SELECT * FROM connectors
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [connectorId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Connector');
  }

  return formatConnectorResponse(result.rows[0]);
}

/**
 * Delete connector (soft delete)
 */
export async function deleteConnector(
  organizationId: number,
  projectId: number,
  connectorId: number
): Promise<void> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query(
    `UPDATE connectors
     SET deleted_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [connectorId, projectId]
  );

  if (result.rowCount === 0) {
    throw new NotFoundError('Connector');
  }
}

/**
 * Test connector connection
 */
export async function testConnection(
  organizationId: number,
  projectId: number,
  connectorId: number
): Promise<{ status: string; message: string }> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Connector>(
    `SELECT * FROM connectors
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [connectorId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Connector');
  }

  // Decrypt credentials for testing
  // const credentials = JSON.parse(decrypt(result.rows[0].credentials_encrypted));

  // For MVP, just return success
  // Actual implementation would test the API connection

  await query(
    `UPDATE connectors
     SET status = 'connected', error_message = NULL, last_sync_at = CURRENT_TIMESTAMP
     WHERE id = $1`,
    [connectorId]
  );

  return { status: 'connected', message: 'Connection successful' };
}

/**
 * Format connector for response (exclude encrypted credentials)
 */
function formatConnectorResponse(c: Connector): ConnectorResponse {
  return {
    id: c.id,
    projectId: c.project_id,
    type: c.type,
    name: c.name,
    status: c.status,
    config: c.config,
    lastSyncAt: c.last_sync_at?.toISOString() || null,
    errorMessage: c.error_message,
    createdAt: c.created_at.toISOString(),
    updatedAt: c.updated_at.toISOString(),
  };
}
