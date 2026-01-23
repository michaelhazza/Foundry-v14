/**
 * Jobs Hook
 * Per UI Specification - TanStack Query for server state
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiResponse, PaginatedResponse } from '@/lib/api';

// Types
export interface Job {
  id: number;
  projectId: number;
  type: 'pii_detection' | 'schema_normalization' | 'dataset_generation';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  result: Record<string, unknown> | null;
  errorMessage: string | null;
  retryCount: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

interface CreateJobData {
  type: Job['type'];
  config?: Record<string, unknown>;
}

/**
 * Hook for fetching jobs list
 */
export function useJobs(
  projectId: number | string | undefined,
  page = 1,
  limit = 20,
  type?: Job['type'],
  status?: Job['status']
) {
  let url = `/projects/${projectId}/jobs?page=${page}&limit=${limit}`;
  if (type) url += `&type=${type}`;
  if (status) url += `&status=${status}`;

  const query = useQuery({
    queryKey: ['projects', projectId, 'jobs', { page, limit, type, status }],
    queryFn: () => api.get<PaginatedResponse<Job>>(url),
    enabled: !!projectId,
  });

  return {
    ...query,
    jobs: query.data?.data || [],
  };
}

/**
 * Hook for fetching single job
 */
export function useJob(projectId: number | string | undefined, jobId: number | string | undefined) {
  return useQuery({
    queryKey: ['projects', projectId, 'jobs', jobId],
    queryFn: () => api.get<ApiResponse<Job>>(`/projects/${projectId}/jobs/${jobId}`),
    enabled: !!projectId && !!jobId,
    // Poll while job is pending or processing
    refetchInterval: (query) => {
      const job = query.state.data?.data;
      if (job && (job.status === 'pending' || job.status === 'processing')) {
        return 3000; // Poll every 3 seconds
      }
      return false;
    },
  });
}

/**
 * Hook for creating job (curried with projectId)
 */
export function useCreateJob(projectId: number | string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateJobData) =>
      api.post<ApiResponse<Job>>(`/projects/${projectId}/jobs`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'jobs'] });
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
    },
  });
}

/**
 * Hook for canceling job
 */
export function useCancelJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, jobId }: { projectId: number; jobId: number }) =>
      api.post(`/projects/${projectId}/jobs/${jobId}/cancel`),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'jobs'] });
      queryClient.invalidateQueries({
        queryKey: ['projects', variables.projectId, 'jobs', variables.jobId],
      });
    },
  });
}
