/**
 * Data Sources Hook
 * Per UI Specification - TanStack Query for server state
 * [CRITICAL] Two-step upload pattern (Pattern CRIT-UI-001)
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiResponse, PaginatedResponse } from '@/lib/api';

// Types
export interface DataSource {
  id: number;
  projectId: number;
  name: string;
  type: 'csv' | 'excel' | 'json' | 'api';
  status: 'pending_upload' | 'uploaded' | 'processing' | 'ready' | 'error';
  fileSize: number | null;
  originalFilename: string | null;
  rowCount: number | null;
  columnCount: number | null;
  columns: string[] | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

interface CreateDataSourceData {
  name: string;
  type: DataSource['type'];
  metadata?: {
    fileName?: string;
    fileSize?: number;
  };
}

/**
 * Hook for fetching data sources list
 */
export function useDataSources(projectId: number | string | undefined, page = 1, limit = 20) {
  const query = useQuery({
    queryKey: ['projects', projectId, 'data-sources', { page, limit }],
    queryFn: () =>
      api.get<PaginatedResponse<DataSource>>(
        `/projects/${projectId}/data-sources?page=${page}&limit=${limit}`
      ),
    enabled: !!projectId,
  });

  return {
    ...query,
    dataSources: query.data?.data || [],
  };
}

/**
 * Hook for fetching single data source
 */
export function useDataSource(projectId: number | string | undefined, dataSourceId: number | string | undefined) {
  return useQuery({
    queryKey: ['projects', projectId, 'data-sources', dataSourceId],
    queryFn: () =>
      api.get<ApiResponse<DataSource>>(`/projects/${projectId}/data-sources/${dataSourceId}`),
    enabled: !!projectId && !!dataSourceId,
  });
}

/**
 * Hook for creating data source (Step 1 of two-step upload)
 */
export function useCreateDataSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, data }: { projectId: number; data: CreateDataSourceData }) =>
      api.post<ApiResponse<DataSource>>(`/projects/${projectId}/data-sources`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'data-sources'] });
    },
  });
}

/**
 * Hook for uploading file to data source (Step 2 of two-step upload)
 */
export function useUploadToDataSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      projectId,
      dataSourceId,
      file,
    }: {
      projectId: number;
      dataSourceId: number;
      file: File;
    }) =>
      api.upload<ApiResponse<DataSource>>(
        `/projects/${projectId}/data-sources/${dataSourceId}/upload`,
        file
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.projectId, 'data-sources'] });
      queryClient.invalidateQueries({
        queryKey: ['projects', variables.projectId, 'data-sources', variables.dataSourceId],
      });
    },
  });
}

/**
 * Combined hook for two-step file upload
 * Handles both steps automatically
 */
export function useFileUpload(projectId: number) {
  const createMutation = useCreateDataSource();
  const uploadMutation = useUploadToDataSource();

  const uploadFile = async (file: File) => {
    // Determine file type
    const extension = file.name.split('.').pop()?.toLowerCase();
    let type: DataSource['type'] = 'csv';
    if (extension === 'xlsx' || extension === 'xls') type = 'excel';
    else if (extension === 'json') type = 'json';

    // Step 1: Create data source record
    const createResponse = await createMutation.mutateAsync({
      projectId,
      data: {
        name: file.name,
        type,
        metadata: {
          fileName: file.name,
          fileSize: file.size,
        },
      },
    });

    const dataSourceId = createResponse.data.id;

    // Step 2: Upload file
    const uploadResponse = await uploadMutation.mutateAsync({
      projectId,
      dataSourceId,
      file,
    });

    return uploadResponse.data;
  };

  return {
    uploadFile,
    isLoading: createMutation.isPending || uploadMutation.isPending,
    error: createMutation.error || uploadMutation.error,
    progress: createMutation.isPending ? 50 : uploadMutation.isPending ? 75 : 0,
  };
}

/**
 * Hook for deleting data source (curried with projectId)
 */
export function useDeleteDataSource(projectId: number | string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dataSourceId: number) =>
      api.delete(`/projects/${projectId}/data-sources/${dataSourceId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'data-sources'] });
    },
  });
}
