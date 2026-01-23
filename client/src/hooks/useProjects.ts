/**
 * Projects Hook
 * Per UI Specification - TanStack Query for server state
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiResponse, PaginatedResponse } from '@/lib/api';

// Types
export interface Project {
  id: number;
  organizationId?: number;
  name: string;
  description: string | null;
  status: 'active' | 'processing' | 'completed' | 'archived';
  createdBy?: number;
  createdByName?: string | null;
  dataSourceCount: number;
  datasetCount: number;
  createdAt: string;
  updatedAt: string;
}

interface CreateProjectData {
  name: string;
  description?: string;
}

interface UpdateProjectData {
  name?: string;
  description?: string;
  status?: Project['status'];
}

/**
 * Hook for fetching projects list
 */
export function useProjects(page = 1, limit = 20, status?: Project['status']) {
  let url = `/projects?page=${page}&limit=${limit}`;
  if (status) {
    url += `&status=${status}`;
  }

  const query = useQuery({
    queryKey: ['projects', { page, limit, status }],
    queryFn: () => api.get<PaginatedResponse<Project>>(url),
  });

  return {
    ...query,
    projects: query.data?.data || [],
  };
}

/**
 * Hook for fetching single project
 */
export function useProject(projectId: number | string | undefined) {
  const query = useQuery({
    queryKey: ['projects', projectId],
    queryFn: () => api.get<ApiResponse<Project>>(`/projects/${projectId}`),
    enabled: !!projectId,
  });

  return {
    ...query,
    project: query.data?.data || null,
  };
}

/**
 * Hook for creating project
 */
export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProjectData) =>
      api.post<ApiResponse<Project>>('/projects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/**
 * Hook for updating project
 */
export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, data }: { projectId: number; data: UpdateProjectData }) =>
      api.put<ApiResponse<Project>>(`/projects/${projectId}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId] });
    },
  });
}

/**
 * Hook for deleting project
 */
export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: number) => api.delete(`/projects/${projectId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
