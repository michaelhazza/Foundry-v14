/**
 * Project Results Page
 * Per UI Specification Section 4.7 - Results
 */

import { Link } from 'wouter';
import { useProject } from '@/hooks/useProjects';
import { useDatasets, useDownloadDataset } from '@/hooks/useDatasets';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  Download,
  Loader2,
  AlertCircle,
  FileJson,
  FileSpreadsheet,
} from 'lucide-react';
import { formatDateTime, formatBytes, getStatusBadgeVariant } from '@/lib/utils';
import { useState } from 'react';

interface ProjectResultsPageProps {
  projectId: string;
}

export function ProjectResultsPage({ projectId }: ProjectResultsPageProps) {
  const { project, isLoading: projectLoading } = useProject(projectId);
  const { datasets, isLoading: datasetsLoading, error } = useDatasets(projectId);
  const downloadDataset = useDownloadDataset();

  const [downloadFormat, setDownloadFormat] = useState<Record<number, string>>({});

  const handleDownload = async (datasetId: number) => {
    const format = downloadFormat[datasetId] || 'json';
    try {
      await downloadDataset.mutateAsync({ datasetId, format });
    } catch (err) {
      // Error handled by mutation
    }
  };

  const isLoading = projectLoading || datasetsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="flex items-center gap-4 py-6">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div>
            <p className="font-medium">Failed to load datasets</p>
            <p className="text-sm text-muted-foreground">{error.message}</p>
          </div>
        </CardContent>
      </Card>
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
      <div>
        <h1 className="text-3xl font-bold">Results</h1>
        <p className="text-muted-foreground">
          {project?.name} - Download processed datasets
        </p>
      </div>

      {/* No Datasets */}
      {(!datasets || datasets.length === 0) && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <FileJson className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold">No datasets yet</h3>
            <p className="text-muted-foreground text-center max-w-sm mt-1">
              Process your data sources to generate downloadable datasets.
            </p>
            <Link href={`/projects/${projectId}/processing`}>
              <Button className="mt-6">Go to Processing</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Datasets List */}
      {datasets && datasets.length > 0 && (
        <div className="space-y-4">
          {datasets.map((dataset) => (
            <Card key={dataset.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{dataset.name}</CardTitle>
                    <CardDescription>
                      Generated {formatDateTime(dataset.createdAt)}
                    </CardDescription>
                  </div>
                  <Badge variant={getStatusBadgeVariant(dataset.status)}>
                    {dataset.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <FileJson className="h-4 w-4" />
                      <span>{dataset.recordCount || 0} records</span>
                    </div>
                    {dataset.fileSize && (
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4" />
                        <span>{formatBytes(dataset.fileSize)}</span>
                      </div>
                    )}
                  </div>

                  {dataset.status === 'ready' && (
                    <div className="flex items-center gap-2">
                      <Select
                        value={downloadFormat[dataset.id] || 'json'}
                        onValueChange={(value) =>
                          setDownloadFormat((prev) => ({ ...prev, [dataset.id]: value }))
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="json">JSON</SelectItem>
                          <SelectItem value="jsonl">JSONL</SelectItem>
                          <SelectItem value="csv">CSV</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button
                        onClick={() => handleDownload(dataset.id)}
                        disabled={downloadDataset.isPending}
                      >
                        {downloadDataset.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {dataset.status === 'generating' && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating...</span>
                    </div>
                  )}
                </div>

                {/* PII Summary */}
                {dataset.piiSummary && (
                  <div className="mt-4 p-3 bg-muted rounded-lg">
                    <p className="text-sm font-medium mb-2">PII Detection Summary</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Emails</p>
                        <p className="font-medium">{dataset.piiSummary.emails || 0}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Phone Numbers</p>
                        <p className="font-medium">{dataset.piiSummary.phones || 0}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Names</p>
                        <p className="font-medium">{dataset.piiSummary.names || 0}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Addresses</p>
                        <p className="font-medium">{dataset.piiSummary.addresses || 0}</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
