/**
 * Project Processing Page
 * Per UI Specification Section 4.6 - Processing
 */

import { useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { useProject } from '@/hooks/useProjects';
import { useJobs, useCreateJob } from '@/hooks/useJobs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Play,
  Loader2,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react';
import { formatDateTime, getStatusBadgeVariant } from '@/lib/utils';

interface ProjectProcessingPageProps {
  projectId: string;
}

export function ProjectProcessingPage({ projectId }: ProjectProcessingPageProps) {
  const [, navigate] = useLocation();
  const { project, isLoading: projectLoading } = useProject(projectId);
  const { jobs, isLoading: jobsLoading, refetch: refetchJobs } = useJobs(projectId);
  const createJob = useCreateJob(projectId);

  // Poll for job updates when there's an active job
  useEffect(() => {
    const activeJob = jobs?.find((j) => j.status === 'running' || j.status === 'queued');
    if (activeJob) {
      const interval = setInterval(() => {
        refetchJobs();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [jobs, refetchJobs]);

  const handleStartProcessing = async () => {
    try {
      await createJob.mutateAsync({
        type: 'full_processing',
      });
      refetchJobs();
    } catch (err) {
      // Error handled by mutation
    }
  };

  const isLoading = projectLoading || jobsLoading;
  const activeJob = jobs?.find((j) => j.status === 'running' || j.status === 'queued');
  const completedJobs = jobs?.filter((j) => j.status === 'completed' || j.status === 'failed') || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <Link
        href={`/projects/${projectId}`}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Project
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Processing</h1>
          <p className="text-muted-foreground">
            {project?.name} - Run PII detection and data processing
          </p>
        </div>

        {!activeJob && (
          <Button onClick={handleStartProcessing} disabled={createJob.isPending}>
            {createJob.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Starting...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Start Processing
              </>
            )}
          </Button>
        )}
      </div>

      {/* Active Job */}
      {activeJob && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Current Job</CardTitle>
              <Badge variant={getStatusBadgeVariant(activeJob.status)}>
                {activeJob.status}
              </Badge>
            </div>
            <CardDescription>
              Started {formatDateTime(activeJob.createdAt)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progress</span>
                <span>{activeJob.progress || 0}%</span>
              </div>
              <Progress value={activeJob.progress || 0} />
            </div>

            {activeJob.status === 'running' && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processing data sources...</span>
              </div>
            )}

            {activeJob.status === 'queued' && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Waiting in queue...</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* No Jobs State */}
      {!activeJob && completedJobs.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Play className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold">No processing jobs yet</h3>
            <p className="text-muted-foreground text-center max-w-sm mt-1">
              Click "Start Processing" to begin PII detection and data preparation.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Job History */}
      {completedJobs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Job History</CardTitle>
            <CardDescription>Previous processing runs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {completedJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {job.status === 'completed' ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-destructive" />
                    )}
                    <div>
                      <p className="font-medium">{job.type.replace('_', ' ')}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDateTime(job.createdAt)}
                        {job.completedAt && ` - ${formatDateTime(job.completedAt)}`}
                      </p>
                    </div>
                  </div>
                  <Badge variant={getStatusBadgeVariant(job.status)}>
                    {job.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* View Results Button */}
      {completedJobs.some((j) => j.status === 'completed') && (
        <div className="flex justify-end">
          <Link href={`/projects/${projectId}/results`}>
            <Button>
              <CheckCircle className="mr-2 h-4 w-4" />
              View Results
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
