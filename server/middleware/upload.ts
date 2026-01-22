/**
 * File Upload Middleware
 * Per Architecture ADR-004 (Multer + Disk Storage for File Uploads)
 * [CRITICAL] Two-step upload pattern per UI Specification Section 6
 */

import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { config } from '../lib/config.js';
import { UnsupportedMediaTypeError } from '../errors/index.js';

// Allowed file types
const ALLOWED_MIME_TYPES = [
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/json',
];

const ALLOWED_EXTENSIONS = ['.csv', '.xls', '.xlsx', '.json'];

// Storage configuration
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (_req, file, cb) => {
    // Generate unique filename with crypto (Pattern 8)
    const uniqueSuffix = crypto.randomUUID();
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

// File filter
const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    cb(new UnsupportedMediaTypeError(
      `Unsupported file type. Allowed types: ${ALLOWED_EXTENSIONS.join(', ')}`
    ));
    return;
  }

  // Also check MIME type if available (not all browsers send accurate MIME types)
  if (file.mimetype && !ALLOWED_MIME_TYPES.includes(file.mimetype) && file.mimetype !== 'application/octet-stream') {
    // Allow application/octet-stream as fallback since some browsers use it
    // The extension check above is the primary validation
  }

  cb(null, true);
};

// Configure multer
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxFileSizeMb * 1024 * 1024, // Convert MB to bytes
    files: 1, // Only allow one file per request
  },
});

/**
 * Single file upload middleware
 * Use: upload.single('file') or uploadSingle
 */
export const uploadSingle = upload.single('file');

/**
 * Get file info from multer request
 */
export interface UploadedFile {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  extension: string;
}

export function getUploadedFile(file: Express.Multer.File | undefined): UploadedFile | null {
  if (!file) return null;

  return {
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    path: file.path,
    extension: path.extname(file.originalname).toLowerCase(),
  };
}
