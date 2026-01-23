/**
 * Encryption Utilities
 * [CRITICAL] Pattern 6: Encryption for OAuth/API Keys
 * Per Architecture ADR-006 (AES-256-GCM for Sensitive Data Encryption)
 *
 * CRITICAL: OAuth tokens, API keys MUST be encrypted before database storage.
 */

import crypto from 'crypto';
import { config } from './config.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Encrypt plaintext using AES-256-GCM.
 * [CRITICAL] ZERO-TOLERANCE RULE: All sensitive credentials must be encrypted before storage.
 *
 * @param text - Plaintext to encrypt
 * @returns Encrypted string in format: iv:ciphertext:authTag (all hex encoded)
 * @throws Error if ENCRYPTION_KEY is not configured
 */
export function encrypt(text: string): string {
  const key = config.encryptionKey;
  if (!key) {
    throw new Error('ENCRYPTION_KEY environment variable is required for encryption');
  }

  const keyBuffer = Buffer.from(key, 'hex');
  if (keyBuffer.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be 32 bytes (64 hex characters)');
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${encrypted}:${authTag.toString('hex')}`;
}

/**
 * Decrypt ciphertext using AES-256-GCM.
 *
 * @param encryptedText - Encrypted string in format: iv:ciphertext:authTag
 * @returns Decrypted plaintext
 * @throws Error if ENCRYPTION_KEY is not configured or decryption fails
 */
export function decrypt(encryptedText: string): string {
  const key = config.encryptionKey;
  if (!key) {
    throw new Error('ENCRYPTION_KEY environment variable is required for decryption');
  }

  const keyBuffer = Buffer.from(key, 'hex');
  if (keyBuffer.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be 32 bytes (64 hex characters)');
  }

  const parts = encryptedText.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format');
  }

  const [ivHex, encrypted, authTagHex] = parts;

  if (!ivHex || !encrypted || !authTagHex) {
    throw new Error('Invalid encrypted data format');
  }

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Check if encryption is available (ENCRYPTION_KEY is set)
 */
export function isEncryptionAvailable(): boolean {
  const key = config.encryptionKey;
  if (!key) return false;

  try {
    const keyBuffer = Buffer.from(key, 'hex');
    return keyBuffer.length === 32;
  } catch {
    return false;
  }
}
