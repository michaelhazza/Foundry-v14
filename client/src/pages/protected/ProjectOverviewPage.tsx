/**
 * Project Overview Page
 * Per UI Specification Section 4.4 - Project Detail View
 * [HIGH] Pattern 17: Link-Route Parity
 */

import { Link } from 'wouter';
import { useProject, useDeleteProject } from '@/hooks/useProjects';
import { useDataSources, useDeleteDataSource } from '@/hooks/useDataSources';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  Settings,
  Play,
  Trash2,
  FileUp,
  Loader2,
  AlertCircle,
  File,
  Link as LinkIcon,
} from 'lucide-react';
import { formatDate, formatBytes, getStatusBadgeVariant } from '@/lib/utils';
import { useState } from 'react';
import { useLocation } from 'wouter';

interface ProjectOverviewPageProps {
  projectId: string;
}

export function ProjectOverviewPage({ projectId }: ProjectOverviewPageProps) {
  const [, navigate] = useLocation();
  const { project, isLoading: projectLoading, error: projectError } = useProject(projectId);
  const { dataSources, isLoading: sourcesLoading, error: sourcesError } = useDataSources(projectId);
  const deleteProject = useDeleteProject();
  const deleteDataSource = useDeleteDataSource(projectId);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingSourceId, setDeletingSourceId] = useState<number | null>(null);

  const handleDeleteProject = async () => {
    try {
      await deleteProject.mutateAsync(parseInt(projectId));
      navigate('/dashboard');
    } catch (err) {
      // Error handled by mutation
    }
  };

  const handleDeleteSource = async (sourceId: number) => {
    try {
      await deleteDataSource.mutateAsync(sourceId);
      setDeletingSourceId(null);
    } catch (err) {
      // Error handled by mutation
    }
  };

  const isLoading = projectLoading || sourcesLoading;
  const error = projectError || sourcesError;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <Card className="border-destructive">
        <CardContent className="flex items-center gap-4 py-6">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div>
            <p className="font-medium">Failed to load project</p>
            <p className="text-sm text-muted-foreground">
              {error?.message || 'Project not found'}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const canProcess = project.status === 'ready' && dataSources && dataSources.length > 0;

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Project Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{project.name}</h1>
            <Badge variant={getStatusBadgeVariant(project.status)}>{project.status}</Badge>
          </div>
          {project.description && (
            <p className="text-muted-foreground mt-1">{project.description}</p>
          )}
          <p className="text-sm text-muted-foreground mt-2">
            Created {formatDate(project.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/projects/${projectId}/configure`}>
            <Button variant="outline">
              <Settings className="mr-2 h-4 w-4" />
              Configure
            </Button>
          </Link>

          {canProcess && (
            <Link href={`/projects/${projectId}/processing`}>
              <Button>
                <Play className="mr-2 h-4 w-4" />
                Process
              </Button>
            </Link>
          )}

          <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive" size="icon">
                <Trash2 className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Project</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete "{project.name}"? This action cannot be undone.
                  All data sources and generated datasets will be permanently deleted.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteProject}
                  disabled={deleteProject.isPending}
                >
                  {deleteProject.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    'Delete Project'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Data Sources Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Data Sources</CardTitle>
            <CardDescription>
              Upload files or connect APIs to provide training data
            </CardDescription>
          </div>
          <Link href={`/projects/${projectId}/configure`}>
            <Button>
              <FileUp className="mr-2 h-4 w-4" />
              Add Source
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {!dataSources || dataSources.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <File className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No data sources yet</p>
              <p className="text-sm">Add files or connect an API to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dataSources.map((source) => (
                <div
                  key={source.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {source.type === 'file' ? (
                      <File className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <LinkIcon className="h-5 w-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="font-medium">{source.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {source.type === 'file' && source.fileSize
                          ? formatBytes(source.fileSize)
                          : source.type}
                        {' · '}
                        {source.recordCount || 0} records
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusBadgeVariant(source.status)}>
                      {source.status}
                    </Badge>
                    <Dialog
                      open={deletingSourceId === source.id}
                      onOpenChange={(open) => !open && setDeletingSourceId(null)}
                    >
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingSourceId(source.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Delete Data Source</DialogTitle>
                          <DialogDescription>
                            Are you sure you want to delete "{source.name}"? This action cannot be undone.
                          </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setDeletingSourceId(null)}>
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={() => handleDeleteSource(source.id)}
                            disabled={deleteDataSource.isPending}
                          >
                            {deleteDataSource.isPending ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Deleting...
                              </>
                            ) : (
                              'Delete'
                            )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      {project.status === 'completed' && (
        <Card>
          <CardHeader>
            <CardTitle>Results</CardTitle>
            <CardDescription>View and download processed datasets</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href={`/projects/${projectId}/results`}>
              <Button>View Results</Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
