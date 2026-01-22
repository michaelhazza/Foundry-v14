/**
 * Schema Mapping Service
 * Per API Contract Section 3.7 - Schema Mapping Endpoints
 */

import { query } from '../db/index.js';
import { NotFoundError, ValidationError } from '../errors/index.js';
import type { SchemaMapping, FieldMapping, CanonicalSchema } from '../types/models.js';

// Response types
export interface SchemaMappingResponse {
  id: number;
  projectId: number;
  dataSourceId: number;
  name: string;
  targetSchema: string;
  mappings: FieldMapping[];
  createdAt: string;
  updatedAt: string;
}

export interface CanonicalSchemaResponse {
  name: string;
  description: string | null;
  fields: Array<{
    name: string;
    type: string;
    required: boolean;
    description?: string;
  }>;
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
 * Get available canonical schemas
 */
export async function listCanonicalSchemas(): Promise<CanonicalSchemaResponse[]> {
  const result = await query<CanonicalSchema>(
    'SELECT name, description, fields FROM canonical_schemas ORDER BY name'
  );

  return result.rows.map(s => ({
    name: s.name,
    description: s.description,
    fields: s.fields,
  }));
}

/**
 * Create schema mapping
 * Per API Contract 3.7.1
 */
export async function createSchemaMapping(
  organizationId: number,
  projectId: number,
  data: {
    dataSourceId: number;
    name: string;
    targetSchema: string;
    mappings: FieldMapping[];
  }
): Promise<SchemaMappingResponse> {
  await verifyProjectAccess(organizationId, projectId);

  // Verify data source exists
  const dsResult = await query(
    'SELECT id FROM data_sources WHERE id = $1 AND project_id = $2 AND deleted_at IS NULL',
    [data.dataSourceId, projectId]
  );
  if (dsResult.rows.length === 0) {
    throw new NotFoundError('Data source');
  }

  // Verify target schema exists
  const schemaResult = await query<CanonicalSchema>(
    'SELECT * FROM canonical_schemas WHERE name = $1',
    [data.targetSchema]
  );
  if (schemaResult.rows.length === 0) {
    throw new ValidationError(`Target schema '${data.targetSchema}' not found`);
  }

  // Validate mappings against target schema
  const targetSchema = schemaResult.rows[0];
  const requiredFields = targetSchema.fields
    .filter((f) => f.required)
    .map((f) => f.name);

  const mappedTargets = data.mappings.map((m) => m.targetField);
  const missingRequired = requiredFields.filter((f) => !mappedTargets.includes(f));

  if (missingRequired.length > 0) {
    throw new ValidationError(
      `Missing required field mappings: ${missingRequired.join(', ')}`
    );
  }

  const result = await query<SchemaMapping>(
    `INSERT INTO schema_mappings (project_id, data_source_id, name, target_schema, mappings)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [projectId, data.dataSourceId, data.name, data.targetSchema, JSON.stringify(data.mappings)]
  );

  return formatMappingResponse(result.rows[0]);
}

/**
 * List schema mappings for project
 * Per API Contract 3.7.2
 */
export async function listSchemaMappings(
  organizationId: number,
  projectId: number,
  options: { page: number; limit: number; dataSourceId?: number }
): Promise<{ mappings: SchemaMappingResponse[]; total: number }> {
  await verifyProjectAccess(organizationId, projectId);

  const { page, limit, dataSourceId } = options;
  const offset = (page - 1) * limit;

  // Build query
  let whereClause = 'project_id = $1';
  const params: unknown[] = [projectId];

  if (dataSourceId) {
    whereClause += ' AND data_source_id = $2';
    params.push(dataSourceId);
  }

  // Get total count
  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM schema_mappings WHERE ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get mappings
  params.push(limit, offset);
  const result = await query<SchemaMapping>(
    `SELECT * FROM schema_mappings
     WHERE ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const mappings = result.rows.map(formatMappingResponse);
  return { mappings, total };
}

/**
 * Get single schema mapping
 */
export async function getSchemaMapping(
  organizationId: number,
  projectId: number,
  mappingId: number
): Promise<SchemaMappingResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<SchemaMapping>(
    'SELECT * FROM schema_mappings WHERE id = $1 AND project_id = $2',
    [mappingId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Schema mapping');
  }

  return formatMappingResponse(result.rows[0]);
}

/**
 * Update schema mapping
 * Per API Contract 3.7.3
 */
export async function updateSchemaMapping(
  organizationId: number,
  projectId: number,
  mappingId: number,
  data: { name?: string; mappings?: FieldMapping[] }
): Promise<SchemaMappingResponse> {
  await verifyProjectAccess(organizationId, projectId);

  // Verify mapping exists
  const existing = await query<SchemaMapping>(
    'SELECT * FROM schema_mappings WHERE id = $1 AND project_id = $2',
    [mappingId, projectId]
  );

  if (existing.rows.length === 0) {
    throw new NotFoundError('Schema mapping');
  }

  // Build update query
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (data.name !== undefined) {
    updates.push(`name = $${paramIndex++}`);
    values.push(data.name);
  }

  if (data.mappings !== undefined) {
    // Validate mappings against target schema
    const schemaResult = await query<CanonicalSchema>(
      'SELECT * FROM canonical_schemas WHERE name = $1',
      [existing.rows[0].target_schema]
    );

    if (schemaResult.rows.length > 0) {
      const targetSchema = schemaResult.rows[0];
      const requiredFields = targetSchema.fields
        .filter((f) => f.required)
        .map((f) => f.name);

      const mappedTargets = data.mappings.map((m) => m.targetField);
      const missingRequired = requiredFields.filter((f) => !mappedTargets.includes(f));

      if (missingRequired.length > 0) {
        throw new ValidationError(
          `Missing required field mappings: ${missingRequired.join(', ')}`
        );
      }
    }

    updates.push(`mappings = $${paramIndex++}`);
    values.push(JSON.stringify(data.mappings));
  }

  if (updates.length === 0) {
    return formatMappingResponse(existing.rows[0]);
  }

  values.push(mappingId);
  await query(
    `UPDATE schema_mappings SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
    values
  );

  return getSchemaMapping(organizationId, projectId, mappingId);
}

/**
 * Delete schema mapping
 */
export async function deleteSchemaMapping(
  organizationId: number,
  projectId: number,
  mappingId: number
): Promise<void> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query(
    'DELETE FROM schema_mappings WHERE id = $1 AND project_id = $2',
    [mappingId, projectId]
  );

  if (result.rowCount === 0) {
    throw new NotFoundError('Schema mapping');
  }
}

/**
 * Format mapping for response
 */
function formatMappingResponse(m: SchemaMapping): SchemaMappingResponse {
  return {
    id: m.id,
    projectId: m.project_id,
    dataSourceId: m.data_source_id,
    name: m.name,
    targetSchema: m.target_schema,
    mappings: m.mappings,
    createdAt: m.created_at.toISOString(),
    updatedAt: m.updated_at.toISOString(),
  };
}
