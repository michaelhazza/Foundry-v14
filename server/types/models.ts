/**
 * Database Model Types
 * Per Data Model Document (03-DATA-MODEL.md)
 */

// Organization Types
export interface Organization {
  id: number;
  name: string;
  slug: string;
  created_at: Date;
  updated_at: Date;
}

// User Types
export type UserRole = 'owner' | 'admin' | 'member';

export interface User {
  id: number;
  organization_id: number;
  email: string;
  password_hash: string;
  name: string | null;
  role: UserRole;
  email_verified: boolean;
  email_verification_token: string | null;
  email_verification_expires: Date | null;
  password_reset_token: string | null;
  password_reset_expires: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

// Invitation Types
export type InvitationStatus = 'pending' | 'accepted' | 'expired';

export interface Invitation {
  id: number;
  organization_id: number;
  email: string;
  role: UserRole;
  token: string;
  status: InvitationStatus;
  expires_at: Date;
  invited_by: number;
  created_at: Date;
  updated_at: Date;
}

// Project Types
export type ProjectStatus = 'active' | 'processing' | 'completed' | 'archived';

export interface Project {
  id: number;
  organization_id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  created_by: number;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

// Data Source Types
export type DataSourceType = 'csv' | 'excel' | 'json' | 'api';
export type DataSourceStatus = 'pending_upload' | 'uploaded' | 'processing' | 'ready' | 'error';

export interface DataSource {
  id: number;
  project_id: number;
  name: string;
  type: DataSourceType;
  status: DataSourceStatus;
  file_path: string | null;
  file_size: number | null;
  original_filename: string | null;
  row_count: number | null;
  column_count: number | null;
  columns: string[] | null;
  error_message: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

// Connector Types (for API integrations like Teamwork)
export type ConnectorType = 'teamwork_desk';
export type ConnectorStatus = 'connected' | 'disconnected' | 'error';

export interface Connector {
  id: number;
  project_id: number;
  type: ConnectorType;
  name: string;
  status: ConnectorStatus;
  credentials_encrypted: string; // Encrypted JSON
  config: Record<string, unknown>; // JSONB
  last_sync_at: Date | null;
  error_message: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

// Schema Mapping Types
export interface FieldMapping {
  sourceField: string;
  targetField: string;
  transformation?: string;
}

export interface SchemaMapping {
  id: number;
  project_id: number;
  data_source_id: number;
  name: string;
  target_schema: string;
  mappings: FieldMapping[];
  created_at: Date;
  updated_at: Date;
}

// Job Types
export type JobType = 'pii_detection' | 'schema_normalization' | 'dataset_generation';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Job {
  id: number;
  project_id: number;
  type: JobType;
  status: JobStatus;
  progress: number;
  result: Record<string, unknown> | null;
  error_message: string | null;
  retry_count: number;
  started_at: Date | null;
  completed_at: Date | null;
  created_at: Date;
}

// PII Detection Types
export type PIIType = 'email' | 'phone' | 'ssn' | 'credit_card' | 'address' | 'name' | 'date_of_birth' | 'ip_address';
export type PIIAction = 'redact' | 'mask' | 'hash' | 'keep';

export interface PIIDetection {
  id: number;
  data_source_id: number;
  column_name: string;
  pii_type: PIIType;
  confidence: number;
  sample_values: string[];
  action: PIIAction;
  created_at: Date;
  updated_at: Date;
}

// Dataset Types
export type DatasetFormat = 'csv' | 'json' | 'jsonl';
export type DatasetStatus = 'generating' | 'ready' | 'error';

export interface Dataset {
  id: number;
  project_id: number;
  name: string;
  format: DatasetFormat;
  status: DatasetStatus;
  file_path: string | null;
  file_size: number | null;
  row_count: number | null;
  schema_mapping_id: number | null;
  job_id: number | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

// Canonical Schema Types
export interface CanonicalSchema {
  id: number;
  name: string;
  description: string | null;
  fields: SchemaField[];
  created_at: Date;
}

export interface SchemaField {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'array' | 'object';
  required: boolean;
  description?: string;
}
