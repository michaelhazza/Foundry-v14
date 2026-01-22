/**
 * Job Service (Background Processing)
 * Per API Contract Section 3.6 - Job Endpoints
 * [HIGH] Pattern 23: Background Task Error Handling
 */

import { query } from '../db/index.js';
import { NotFoundError, BadRequestError } from '../errors/index.js';
import type { Job, JobType, JobStatus } from '../types/models.js';

// Response types
export interface JobResponse {
  id: number;
  projectId: number;
  type: JobType;
  status: JobStatus;
  progress: number;
  result: Record<string, unknown> | null;
  errorMessage: string | null;
  retryCount: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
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
 * Create a new job
 * Per API Contract 3.6.1
 */
export async function createJob(
  organizationId: number,
  projectId: number,
  data: { type: JobType; config?: Record<string, unknown> }
): Promise<JobResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Job>(
    `INSERT INTO jobs (project_id, type)
     VALUES ($1, $2)
     RETURNING *`,
    [projectId, data.type]
  );

  const job = result.rows[0];

  // Update project status to processing
  await query(
    `UPDATE projects SET status = 'processing' WHERE id = $1`,
    [projectId]
  );

  return formatJobResponse(job);
}

/**
 * List jobs for project
 * Per API Contract 3.6.2
 */
export async function listJobs(
  organizationId: number,
  projectId: number,
  options: { page: number; limit: number; type?: JobType; status?: JobStatus }
): Promise<{ jobs: JobResponse[]; total: number }> {
  await verifyProjectAccess(organizationId, projectId);

  const { page, limit, type, status } = options;
  const offset = (page - 1) * limit;

  // Build query
  let whereClause = 'project_id = $1';
  const params: unknown[] = [projectId];

  if (type) {
    whereClause += ` AND type = $${params.length + 1}`;
    params.push(type);
  }
  if (status) {
    whereClause += ` AND status = $${params.length + 1}`;
    params.push(status);
  }

  // Get total count
  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM jobs WHERE ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get jobs
  params.push(limit, offset);
  const result = await query<Job>(
    `SELECT * FROM jobs
     WHERE ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const jobs = result.rows.map(formatJobResponse);
  return { jobs, total };
}

/**
 * Get single job
 * Per API Contract 3.6.3
 */
export async function getJob(
  organizationId: number,
  projectId: number,
  jobId: number
): Promise<JobResponse> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Job>(
    'SELECT * FROM jobs WHERE id = $1 AND project_id = $2',
    [jobId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Job');
  }

  return formatJobResponse(result.rows[0]);
}

/**
 * Update job status (internal use)
 */
export async function updateJobStatus(
  jobId: number,
  status: JobStatus,
  progress: number,
  result?: Record<string, unknown>,
  errorMessage?: string
): Promise<void> {
  const updates: string[] = ['status = $1', 'progress = $2'];
  const params: unknown[] = [status, progress];
  let paramIndex = 3;

  if (status === 'processing' && !await hasStartedAt(jobId)) {
    updates.push(`started_at = CURRENT_TIMESTAMP`);
  }

  if (status === 'completed' || status === 'failed') {
    updates.push(`completed_at = CURRENT_TIMESTAMP`);
  }

  if (result !== undefined) {
    updates.push(`result = $${paramIndex++}`);
    params.push(JSON.stringify(result));
  }

  if (errorMessage !== undefined) {
    updates.push(`error_message = $${paramIndex++}`);
    params.push(errorMessage);
  }

  params.push(jobId);
  await query(
    `UPDATE jobs SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
    params
  );
}

async function hasStartedAt(jobId: number): Promise<boolean> {
  const result = await query<{ started_at: Date | null }>(
    'SELECT started_at FROM jobs WHERE id = $1',
    [jobId]
  );
  return result.rows.length > 0 && result.rows[0].started_at !== null;
}

/**
 * Cancel a job
 */
export async function cancelJob(
  organizationId: number,
  projectId: number,
  jobId: number
): Promise<void> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Job>(
    `SELECT status FROM jobs WHERE id = $1 AND project_id = $2`,
    [jobId, projectId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Job');
  }

  const job = result.rows[0];
  if (job.status === 'completed' || job.status === 'failed') {
    throw new BadRequestError('Cannot cancel a completed or failed job');
  }

  await query(
    `UPDATE jobs
     SET status = 'failed', error_message = 'Cancelled by user', completed_at = CURRENT_TIMESTAMP
     WHERE id = $1`,
    [jobId]
  );
}

/**
 * Get latest job for project by type
 */
export async function getLatestJob(
  organizationId: number,
  projectId: number,
  type: JobType
): Promise<JobResponse | null> {
  await verifyProjectAccess(organizationId, projectId);

  const result = await query<Job>(
    `SELECT * FROM jobs
     WHERE project_id = $1 AND type = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [projectId, type]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return formatJobResponse(result.rows[0]);
}

/**
 * Format job for response
 */
function formatJobResponse(j: Job): JobResponse {
  return {
    id: j.id,
    projectId: j.project_id,
    type: j.type,
    status: j.status,
    progress: j.progress,
    result: j.result,
    errorMessage: j.error_message,
    retryCount: j.retry_count,
    startedAt: j.started_at?.toISOString() || null,
    completedAt: j.completed_at?.toISOString() || null,
    createdAt: j.created_at.toISOString(),
  };
}
