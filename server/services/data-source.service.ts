/**
 * Data Source Service
 * Per API Contract Section 3.4 - Data Source Endpoints
 * [CRITICAL] Two-step upload pattern (Pattern CRIT-UI-001)
 */

import fs from 'fs';
import path from 'path';
import { parse as parseCSV } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { query } from '../db/index.js';
import { NotFoundError, UnprocessableEntityError, ForbiddenError } from '../errors/index.js';
import { config } from '../lib/config.js';
import type { DataSource, DataSourceType, DataSourceStatus } from '../types/models.js';

// Response types
export interface DataSourceResponse {
  id: number;
  projectId: number;
  name: string;
  type: DataSourceType;
  status: DataSourceStatus;
  fileSize: number | null;
  originalFilename: string | null;
  rowCount: number | null;
  columnCount: number | null;
  columns: string[] | null;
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
 * Create data source record (Step 1 of two-step upload)
 * Per API Contract 3.4.1 - POST /api/projects/:projectId/data-sources
 */
export async function createDataSource(
  organizationId: number,
  projectId: number,
  data: { name: string; type: DataSourceType; metadata?: { fileName?: string; fileSize?: number } }
): Promise<DataSourceResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<DataSource>(
    `INSERT INTO data_sources (project_id, name, type, original_filename, file_size)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      projectId,
      data.name,
      data.type,
      data.metadata?.fileName || null,
      data.metadata?.fileSize || null,
    ]
  );

  const ds = result.rows[0];
  return formatDataSourceResponse(ds);
}

/**
 * Upload file to existing data source (Step 2 of two-step upload)
 * Per API Contract 3.4.2 - POST /api/projects/:projectId/data-sources/:dataSourceId/upload
 */
export async function uploadToDataSource(
  organizationId: number,
  projectId: number,
  dataSourceId: number,
  file: {
    path: string;
    originalName: string;
    size: number;
    extension: string;
  }
): Promise<DataSourceResponse> {
  await verifyProjectAccess(organizationId, projectId);

  // Verify data source exists and is pending
  const dsResult = await query<DataSource>(
    `SELECT * FROM data_sources
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [dataSourceId, projectId]
  );

  if (dsResult.rows.length === 0) {
    // Clean up uploaded file
    fs.unlinkSync(file.path);
    throw new NotFoundError('Data source');
  }

  const dataSource = dsResult.rows[0];

  // Parse file to get column info
  let columns: string[] = [];
  let rowCount = 0;

  try {
    if (file.extension === '.csv') {
      const content = fs.readFileSync(file.path, 'utf-8');
      const records = parseCSV(content, { columns: true, skip_empty_lines: true });
      if (records.length > 0) {
        columns = Object.keys(records[0]);
        rowCount = records.length;
      }
    } else if (file.extension === '.xlsx' || file.extension === '.xls') {
      const workbook = XLSX.readFile(file.path);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(sheet);
      if (data.length > 0) {
        columns = Object.keys(data[0] as object);
        rowCount = data.length;
      }
    } else if (file.extension === '.json') {
      const content = fs.readFileSync(file.path, 'utf-8');
      const data = JSON.parse(content);
      const records = Array.isArray(data) ? data : [data];
      if (records.length > 0 && typeof records[0] === 'object') {
        columns = Object.keys(records[0]);
        rowCount = records.length;
      }
    }
  } catch (error) {
    // Clean up on parse error
    fs.unlinkSync(file.path);
    throw new UnprocessableEntityError(
      `Failed to parse file: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }

  // Update data source with file info
  const updated = await query<DataSource>(
    `UPDATE data_sources
     SET file_path = $1,
         file_size = $2,
         original_filename = $3,
         row_count = $4,
         column_count = $5,
         columns = $6,
         status = 'uploaded'
     WHERE id = $7
     RETURNING *`,
    [
      file.path,
      file.size,
      file.originalName,
      rowCount,
      columns.length,
      JSON.stringify(columns),
      dataSourceId,
    ]
  );

  return formatDataSourceResponse(updated.rows[0]);
}

/**
 * List data sources for project
 * Per API Contract 3.4.3
 */
export async function listDataSources(
  organizationId: number,
  projectId: number,
  options: { page: number; limit: number }
): Promise<{ dataSources: DataSourceResponse[]; total: number }> {
  await verifyProjectAccess(organizationId, projectId);

  const { page, limit } = options;
  const offset = (page - 1) * limit;

  // Get total count
  const countResult = await query<{ count: string }>(
    'SELECT COUNT(*) as count FROM data_sources WHERE project_id = $1 AND deleted_at IS NULL',
    [projectId]
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get data sources
  const result = await query<DataSource>(
    `SELECT * FROM data_sources
     WHERE project_id = $1 AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [projectId, limit, offset]
  );

  const dataSources = result.rows.map(formatDataSourceResponse);
  return { dataSources, total };
}

/**
 * Get single data source
 * Per API Contract 3.4.4
 */
export async function getDataSource(
  organizationId: number,
  projectId: number,
  dataSourceId: number
): Promise<DataSourceResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<DataSource>(
    `SELECT * FROM data_sources
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [dataSourceId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Data source');
  }

  return formatDataSourceResponse(result.rows[0]);
}

/**
 * Delete data source (soft delete)
 * Per API Contract 3.4.5
 */
export async function deleteDataSource(
  organizationId: number,
  projectId: number,
  dataSourceId: number
): Promise<void> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query(
    `UPDATE data_sources
     SET deleted_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL`,
    [dataSourceId, projectId]
  );

  if (result.rowCount === 0) {
    throw new NotFoundError('Data source');
  }
}

/**
 * Format data source for response
 */
function formatDataSourceResponse(ds: DataSource): DataSourceResponse {
  return {
    id: ds.id,
    projectId: ds.project_id,
    name: ds.name,
    type: ds.type,
    status: ds.status,
    fileSize: ds.file_size,
    originalFilename: ds.original_filename,
    rowCount: ds.row_count,
    columnCount: ds.column_count,
    columns: ds.columns,
    errorMessage: ds.error_message,
    createdAt: ds.created_at.toISOString(),
    updatedAt: ds.updated_at.toISOString(),
  };
}
