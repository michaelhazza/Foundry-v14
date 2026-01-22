/**
 * Project Configuration Page
 * Per UI Specification Section 4.5 - Configuration
 * [CRIT] Pattern CRIT-UI-001: Two-step file upload
 */

import { useState, useRef } from 'react';
import { Link } from 'wouter';
import { useProject } from '@/hooks/useProjects';
import { useDataSources, useFileUpload } from '@/hooks/useDataSources';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  ArrowLeft,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle,
  File,
} from 'lucide-react';
import { formatBytes } from '@/lib/utils';

interface ProjectConfigPageProps {
  projectId: string;
}

export function ProjectConfigPage({ projectId }: ProjectConfigPageProps) {
  const { project, isLoading: projectLoading } = useProject(projectId);
  const { refetch: refetchSources } = useDataSources(projectId);
  const fileUpload = useFileUpload(parseInt(projectId) || 0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setUploadSuccess(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setError(null);
    try {
      await fileUpload.uploadFile(selectedFile);
      setUploadSuccess(true);
      refetchSources();

      // Reset after a delay
      setTimeout(() => {
        setSelectedFile(null);
        setUploadSuccess(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to upload file');
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setUploadSuccess(false);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (projectLoading) {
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
      <div>
        <h1 className="text-3xl font-bold">Configure Project</h1>
        <p className="text-muted-foreground">
          {project?.name} - Add data sources and configure processing options
        </p>
      </div>

      {/* Configuration Tabs */}
      <Tabs defaultValue="sources" className="space-y-6">
        <TabsList>
          <TabsTrigger value="sources">Data Sources</TabsTrigger>
          <TabsTrigger value="pii">PII Detection</TabsTrigger>
          <TabsTrigger value="schema">Schema Mapping</TabsTrigger>
        </TabsList>

        {/* Data Sources Tab */}
        <TabsContent value="sources" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload File</CardTitle>
              <CardDescription>
                Upload CSV, JSON, or JSONL files containing your data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {uploadSuccess && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>File uploaded successfully!</AlertDescription>
                </Alert>
              )}

              {/* File Selection */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="file">Select File</Label>
                  <Input
                    ref={fileInputRef}
                    id="file"
                    type="file"
                    accept=".csv,.json,.jsonl"
                    onChange={handleFileSelect}
                    disabled={fileUpload.isLoading}
                  />
                  <p className="text-xs text-muted-foreground">
                    Supported formats: CSV, JSON, JSONL (max 50MB)
                  </p>
                </div>

                {selectedFile && !uploadSuccess && (
                  <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/50">
                    <File className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="font-medium">{selectedFile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatBytes(selectedFile.size)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={handleReset} disabled={fileUpload.isLoading}>
                        Cancel
                      </Button>
                      <Button onClick={handleUpload} disabled={fileUpload.isLoading}>
                        {fileUpload.isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="mr-2 h-4 w-4" />
                            Upload
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* API Connector Card */}
          <Card>
            <CardHeader>
              <CardTitle>API Connector</CardTitle>
              <CardDescription>
                Connect to Teamwork Desk or other supported APIs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                API connector configuration coming soon.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PII Detection Tab */}
        <TabsContent value="pii">
          <Card>
            <CardHeader>
              <CardTitle>PII Detection Settings</CardTitle>
              <CardDescription>
                Configure automatic detection and redaction of personally identifiable information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Email Addresses</p>
                    <p className="text-sm text-muted-foreground">
                      Detect and redact email addresses
                    </p>
                  </div>
                  <Input type="checkbox" className="w-4 h-4" defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Phone Numbers</p>
                    <p className="text-sm text-muted-foreground">
                      Detect and redact phone numbers
                    </p>
                  </div>
                  <Input type="checkbox" className="w-4 h-4" defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Names</p>
                    <p className="text-sm text-muted-foreground">
                      Detect and redact personal names
                    </p>
                  </div>
                  <Input type="checkbox" className="w-4 h-4" defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Addresses</p>
                    <p className="text-sm text-muted-foreground">
                      Detect and redact physical addresses
                    </p>
                  </div>
                  <Input type="checkbox" className="w-4 h-4" defaultChecked />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Schema Mapping Tab */}
        <TabsContent value="schema">
          <Card>
            <CardHeader>
              <CardTitle>Schema Mapping</CardTitle>
              <CardDescription>
                Map your data fields to the output schema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Schema mapping will be available after data sources are added.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
