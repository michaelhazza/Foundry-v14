/**
 * Project Service
 * Per API Contract Section 3.3 - Project Management Endpoints
 * [HIGH] Pattern 11: N+1 Query Prevention - use joins
 * [HIGH] Pattern 19: Unbounded Query LIMIT - all list queries have LIMIT
 */

import { query } from '../db/index.js';
import { NotFoundError, ProjectNameExistsError, ForbiddenError } from '../errors/index.js';
import type { Project, ProjectStatus } from '../types/models.js';

// Response types
export interface ProjectResponse {
  id: number;
  organizationId: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  createdBy: number;
  createdByName: string | null;
  dataSourceCount: number;
  datasetCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectListResponse {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  dataSourceCount: number;
  datasetCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create a new project
 * Per API Contract 3.3.1
 */
export async function createProject(
  organizationId: number,
  createdBy: number,
  data: { name: string; description?: string }
): Promise<ProjectResponse> {
  // Check for duplicate name in organization
  const existing = await query<Project>(
    `SELECT id FROM projects
     WHERE organization_id = $1 AND name = $2 AND deleted_at IS NULL`,
    [organizationId, data.name]
  );

  if (existing.rows.length > 0) {
    throw new ProjectNameExistsError('A project with this name already exists');
  }

  const result = await query<Project>(
    `INSERT INTO projects (organization_id, name, description, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [organizationId, data.name, data.description || null, createdBy]
  );

  const project = result.rows[0];

  // Get creator name
  const userResult = await query<{ name: string | null }>('SELECT name FROM users WHERE id = $1', [createdBy]);

  return {
    id: project.id,
    organizationId: project.organization_id,
    name: project.name,
    description: project.description,
    status: project.status,
    createdBy: project.created_by,
    createdByName: userResult.rows[0]?.name || null,
    dataSourceCount: 0,
    datasetCount: 0,
    createdAt: project.created_at.toISOString(),
    updatedAt: project.updated_at.toISOString(),
  };
}

/**
 * List projects for organization
 * Per API Contract 3.3.2
 * [HIGH] Pattern 11: N+1 Prevention - single query with aggregation
 * [HIGH] Pattern 19: Always has LIMIT
 */
export async function listProjects(
  organizationId: number,
  options: { page: number; limit: number; status?: ProjectStatus }
): Promise<{ projects: ProjectListResponse[]; total: number }> {
  const { page, limit, status } = options;
  const offset = (page - 1) * limit;

  // Build where clause
  let whereClause = 'p.organization_id = $1 AND p.deleted_at IS NULL';
  const params: unknown[] = [organizationId];

  if (status) {
    whereClause += ' AND p.status = $2';
    params.push(status);
  }

  // Get total count
  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM projects p WHERE ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get projects with counts (N+1 prevention with subqueries)
  params.push(limit, offset);
  const result = await query<Project & { data_source_count: string; dataset_count: string }>(
    `SELECT p.*,
            COALESCE((SELECT COUNT(*) FROM data_sources ds WHERE ds.project_id = p.id AND ds.deleted_at IS NULL), 0) as data_source_count,
            COALESCE((SELECT COUNT(*) FROM datasets d WHERE d.project_id = p.id AND d.deleted_at IS NULL), 0) as dataset_count
     FROM projects p
     WHERE ${whereClause}
     ORDER BY p.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const projects = result.rows.map(p => ({
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status,
    dataSourceCount: parseInt(p.data_source_count, 10),
    datasetCount: parseInt(p.dataset_count, 10),
    createdAt: p.created_at.toISOString(),
    updatedAt: p.updated_at.toISOString(),
  }));

  return { projects, total };
}

/**
 * Get project by ID
 * Per API Contract 3.3.3
 */
export async function getProject(
  organizationId: number,
  projectId: number
): Promise<ProjectResponse> {
  const result = await query<Project & {
    created_by_name: string | null;
    data_source_count: string;
    dataset_count: string;
  }>(
    `SELECT p.*,
            u.name as created_by_name,
            COALESCE((SELECT COUNT(*) FROM data_sources ds WHERE ds.project_id = p.id AND ds.deleted_at IS NULL), 0) as data_source_count,
            COALESCE((SELECT COUNT(*) FROM datasets d WHERE d.project_id = p.id AND d.deleted_at IS NULL), 0) as dataset_count
     FROM projects p
     JOIN users u ON p.created_by = u.id
     WHERE p.id = $1 AND p.organization_id = $2 AND p.deleted_at IS NULL`,
    [projectId, organizationId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Project');
  }

  const p = result.rows[0];
  return {
    id: p.id,
    organizationId: p.organization_id,
    name: p.name,
    description: p.description,
    status: p.status,
    createdBy: p.created_by,
    createdByName: p.created_by_name,
    dataSourceCount: parseInt(p.data_source_count, 10),
    datasetCount: parseInt(p.dataset_count, 10),
    createdAt: p.created_at.toISOString(),
    updatedAt: p.updated_at.toISOString(),
  };
}

/**
 * Update project
 * Per API Contract 3.3.4
 */
export async function updateProject(
  organizationId: number,
  projectId: number,
  data: { name?: string; description?: string; status?: ProjectStatus }
): Promise<ProjectResponse> {
  // First check project exists and belongs to org
  const existing = await query<Project>(
    'SELECT id FROM projects WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL',
    [projectId, organizationId]
  );

  if (existing.rows.length === 0) {
    throw new NotFoundError('Project');
  }

  // Check for duplicate name if changing name
  if (data.name) {
    const duplicate = await query<Project>(
      `SELECT id FROM projects
       WHERE organization_id = $1 AND name = $2 AND id != $3 AND deleted_at IS NULL`,
      [organizationId, data.name, projectId]
    );
    if (duplicate.rows.length > 0) {
      throw new ProjectNameExistsError('A project with this name already exists');
    }
  }

  // Build update query dynamically
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (data.name !== undefined) {
    updates.push(`name = $${paramIndex++}`);
    values.push(data.name);
  }
  if (data.description !== undefined) {
    updates.push(`description = $${paramIndex++}`);
    values.push(data.description);
  }
  if (data.status !== undefined) {
    updates.push(`status = $${paramIndex++}`);
    values.push(data.status);
  }

  if (updates.length === 0) {
    return getProject(organizationId, projectId);
  }

  values.push(projectId);
  await query(
    `UPDATE projects SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
    values
  );

  return getProject(organizationId, projectId);
}

/**
 * Delete project (soft delete)
 * Per API Contract 3.3.5
 * [HIGH] Pattern 7: Soft Delete
 */
export async function deleteProject(
  organizationId: number,
  projectId: number
): Promise<void> {
  const result = await query(
    `UPDATE projects
     SET deleted_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
    [projectId, organizationId]
  );

  if (result.rowCount === 0) {
    throw new NotFoundError('Project');
  }
}
