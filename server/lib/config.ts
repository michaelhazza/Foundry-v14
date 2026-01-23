/**
 * Configuration Management
 * [CRITICAL] Pattern 7: JWT Secret Validation - Fail-fast if missing
 * [MED] Pattern 25: Configuration Constants - Magic numbers extracted
 * Per Constitution Section D - Environment variable classification
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// [CRITICAL] Required environment variables - crash if missing
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`FATAL: Missing required environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

// Optional environment variables with defaults
function optionalEnv(name: string, defaultValue: string): string {
  return process.env[name] || defaultValue;
}

function optionalEnvInt(name: string, defaultValue: number): number {
  const value = process.env[name];
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

function optionalEnvBool(name: string, defaultValue: boolean): boolean {
  const value = process.env[name];
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
}

/**
 * Application configuration
 * All magic numbers and configuration values are centralized here
 */
export const config = {
  // Server
  nodeEnv: optionalEnv('NODE_ENV', 'development'),
  port: optionalEnvInt('PORT', 5000),

  // Database
  get databaseUrl(): string {
    return requireEnv('DATABASE_URL');
  },

  // JWT Authentication [CRITICAL]
  get jwtSecret(): string {
    return requireEnv('JWT_SECRET');
  },
  jwtExpiresIn: '24h',

  // Encryption (optional - for OAuth integrations)
  encryptionKey: process.env.ENCRYPTION_KEY,

  // Email Service
  emailEnabled: optionalEnvBool('EMAIL_ENABLED', false),
  emailService: optionalEnv('EMAIL_SERVICE', 'sendgrid'),
  emailApiKey: process.env.EMAIL_API_KEY,
  emailFrom: optionalEnv('EMAIL_FROM', 'noreply@foundry.app'),

  // File Upload
  maxFileSizeMb: optionalEnvInt('MAX_FILE_SIZE_MB', 100),
  uploadDir: optionalEnv('UPLOAD_DIR', './uploads'),

  // Processing
  piiDetectionBatchSize: optionalEnvInt('PII_DETECTION_BATCH_SIZE', 1000),
  schemaNormalizationBatchSize: optionalEnvInt('SCHEMA_NORMALIZATION_BATCH_SIZE', 1000),

  // URLs
  frontendUrl: optionalEnv('FRONTEND_URL', 'http://localhost:5000'),

  // Pagination defaults (per API Contract)
  defaultPageSize: 20,
  maxPageSize: 100,

  // Token expiration times
  emailVerificationExpireHours: 24,
  passwordResetExpireHours: 1,
  invitationExpireDays: 7,

  // Rate limiting
  rateLimitWindowMs: 15 * 60 * 1000, // 15 minutes
  rateLimitMaxRequests: 100,

  // Background jobs
  jobRetryAttempts: 3,
  jobRetryDelayMs: 5000,
} as const;

/**
 * Validate critical configuration at startup
 * [CRITICAL] Application MUST crash if required env vars missing
 */
export function validateConfig(): void {
  // These will throw and exit if missing
  config.databaseUrl;
  config.jwtSecret;

  // Warn about optional but important config
  if (!config.encryptionKey) {
    console.warn('WARNING: ENCRYPTION_KEY not set. OAuth/API key encryption disabled.');
  }

  if (!config.emailEnabled) {
    console.warn('WARNING: Email service disabled. Tokens will be logged to console in development.');
  }

  console.log('Configuration validated successfully');
}
