/**
 * Dataset Service
 * Per API Contract Section 3.8 - Dataset Endpoints
 */

import fs from 'fs';
import path from 'path';
import { stringify as csvStringify } from 'csv-stringify/sync';
import { query } from '../db/index.js';
import { NotFoundError, BadRequestError } from '../errors/index.js';
import { config } from '../lib/config.js';
import type { Dataset, DatasetFormat, DatasetStatus } from '../types/models.js';

// Response types
export interface DatasetResponse {
  id: number;
  projectId: number;
  name: string;
  format: DatasetFormat;
  status: DatasetStatus;
  filePath: string | null;
  fileSize: number | null;
  rowCount: number | null;
  schemaMappingId: number | null;
  jobId: number | null;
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
 * Create dataset record (before generation job)
 * Per API Contract 3.8.1
 */
export async function createDataset(
  organizationId: number,
  projectId: number,
  data: {
    name: string;
    format: DatasetFormat;
    schemaMappingId?: number;
    jobId?: number;
  }
): Promise<DatasetResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Dataset>(
    `INSERT INTO datasets (project_id, name, format, schema_mapping_id, job_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [projectId, data.name, data.format, data.schemaMappingId || null, data.jobId || null]
  );

  return formatDatasetResponse(result.rows[0]);
}

/**
 * List datasets for project
 * Per API Contract 3.8.2
 */
export async function listDatasets(
  organizationId: number,
  projectId: number,
  options: { page: number; limit: number; format?: DatasetFormat }
): Promise<{ datasets: DatasetResponse[]; total: number }> {
  await verifyProjectAccess(organizationId, projectId);

  const { page, limit, format } = options;
  const offset = (page - 1) * limit;

  // Build query
  let whereClause = 'project_id = $1 AND deleted_at IS NULL';
  const params: unknown[] = [projectId];

  if (format) {
    whereClause += ' AND format = $2';
    params.push(format);
  }

  // Get total count
  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM datasets WHERE ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get datasets
  params.push(limit, offset);
  const result = await query<Dataset>(
    `SELECT * FROM datasets
     WHERE ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const datasets = result.rows.map(formatDatasetResponse);
  return { datasets, total };
}

/**
 * Get single dataset
 * Per API Contract 3.8.3
 */
export async function getDataset(
  organizationId: number,
  projectId: number,
  datasetId: number
): Promise<DatasetResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Dataset>(
    `SELECT * FROM datasets
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [datasetId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Dataset');
  }

  return formatDatasetResponse(result.rows[0]);
}

/**
 * Get dataset file path for download
 * Per API Contract 3.8.4
 */
export async function getDatasetFilePath(
  organizationId: number,
  projectId: number,
  datasetId: number
): Promise<{ path: string; filename: string; contentType: string }> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Dataset>(
    `SELECT * FROM datasets
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [datasetId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Dataset');
  }

  const dataset = result.rows[0];

  if (dataset.status !== 'ready') {
    throw new BadRequestError('Dataset is not ready for download');
  }

  if (!dataset.file_path) {
    throw new BadRequestError('Dataset file not found');
  }

  // Determine content type
  const contentTypes: Record<DatasetFormat, string> = {
    csv: 'text/csv',
    json: 'application/json',
    jsonl: 'application/x-ndjson',
  };

  const extensions: Record<DatasetFormat, string> = {
    csv: '.csv',
    json: '.json',
    jsonl: '.jsonl',
  };

  return {
    path: dataset.file_path,
    filename: `${dataset.name}${extensions[dataset.format]}`,
    contentType: contentTypes[dataset.format],
  };
}

/**
 * Delete dataset (soft delete)
 * Per API Contract 3.8.5
 */
export async function deleteDataset(
  organizationId: number,
  projectId: number,
  datasetId: number
): Promise<void> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query(
    `UPDATE datasets
     SET deleted_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [datasetId, projectId]
  );

  if (result.rowCount === 0) {
    throw new NotFoundError('Dataset');
  }
}

/**
 * Update dataset after generation
 */
export async function updateDatasetStatus(
  datasetId: number,
  status: DatasetStatus,
  filePath?: string,
  fileSize?: number,
  rowCount?: number
): Promise<void> {
  const updates: string[] = ['status = $1'];
  const params: unknown[] = [status];
  let paramIndex = 2;

  if (filePath !== undefined) {
    updates.push(`file_path = $${paramIndex++}`);
    params.push(filePath);
  }
  if (fileSize !== undefined) {
    updates.push(`file_size = $${paramIndex++}`);
    params.push(fileSize);
  }
  if (rowCount !== undefined) {
    updates.push(`row_count = $${paramIndex++}`);
    params.push(rowCount);
  }

  params.push(datasetId);
  await query(
    `UPDATE datasets SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
    params
  );
}

/**
 * Format dataset for response
 */
function formatDatasetResponse(d: Dataset): DatasetResponse {
  return {
    id: d.id,
    projectId: d.project_id,
    name: d.name,
    format: d.format,
    status: d.status,
    filePath: d.file_path,
    fileSize: d.file_size,
    rowCount: d.row_count,
    schemaMappingId: d.schema_mapping_id,
    jobId: d.job_id,
    createdAt: d.created_at.toISOString(),
    updatedAt: d.updated_at.toISOString(),
  };
}
