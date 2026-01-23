/**
 * Datasets Hook
 * Per UI Specification - TanStack Query for server state
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiResponse, PaginatedResponse } from '@/lib/api';

// Types
export interface Dataset {
  id: number;
  projectId: number;
  name: string;
  format: 'csv' | 'json' | 'jsonl';
  status: 'generating' | 'ready' | 'error';
  filePath: string | null;
  fileSize: number | null;
  recordCount: number | null;
  rowCount: number | null;
  schemaMappingId: number | null;
  jobId: number | null;
  piiSummary?: {
    emails?: number;
    phones?: number;
    names?: number;
    addresses?: number;
  };
  createdAt: string;
  updatedAt: string;
}

interface CreateDatasetData {
  name: string;
  format: Dataset['format'];
  schemaMappingId?: number;
}

/**
 * Hook for fetching datasets list
 */
export function useDatasets(
  projectId: number | string | undefined,
  page = 1,
  limit = 20,
  format?: Dataset['format']
) {
  let url = `/projects/${projectId}/datasets?page=${page}&limit=${limit}`;
  if (format) url += `&format=${format}`;

  const query = useQuery({
    queryKey: ['projects', projectId, 'datasets', { page, limit, format }],
    queryFn: () => api.get<PaginatedResponse<Dataset>>(url),
    enabled: !!projectId,
  });

  return {
    ...query,
    datasets: query.data?.data || [],
  };
}

/**
 * Hook for fetching single dataset
 */
export function useDataset(projectId: number | string | undefined, datasetId: number | string | undefined) {
  return useQuery({
    queryKey: ['projects', projectId, 'datasets', datasetId],
    queryFn: () => api.get<ApiResponse<Dataset>>(`/projects/${projectId}/datasets/${datasetId}`),
    enabled: !!projectId && !!datasetId,
  });
}

/**
 * Hook for creating dataset
 */
export function useCreateDataset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, data }: { projectId: number; data: CreateDatasetData }) =>
      api.post<ApiResponse<Dataset>>(`/projects/${projectId}/datasets`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'datasets'] });
    },
  });
}

/**
 * Hook for downloading dataset
 */
export function useDownloadDataset() {
  return useMutation({
    mutationFn: async ({
      datasetId,
      format = 'json',
    }: {
      datasetId: number;
      format?: string;
    }) => {
      // Note: In production, this should be a proper download endpoint
      // For now, we'll fetch data and create a blob
      window.location.href = `/api/datasets/${datasetId}/download?format=${format}`;
    },
  });
}

/**
 * Hook for deleting dataset
 */
export function useDeleteDataset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, datasetId }: { projectId: number; datasetId: number }) =>
      api.delete(`/projects/${projectId}/datasets/${datasetId}`),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'datasets'] });
    },
  });
}
