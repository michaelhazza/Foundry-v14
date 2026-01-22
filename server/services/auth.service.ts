/**
 * Authentication Service
 * Per API Contract Section 3.1 - Authentication Endpoints (10 endpoints)
 * Per Architecture ADR-009 (JWT Authentication)
 */

import { query, transaction } from '../db/index.js';
import { hashPassword, comparePassword } from '../lib/password.js';
import { generateToken, generateSecureToken } from '../lib/tokens.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../lib/email.js';
import { config } from '../lib/config.js';
import {
  EmailAlreadyExistsError,
  InvalidCredentialsError,
  EmailNotVerifiedError,
  InvalidTokenError,
  NotFoundError,
} from '../errors/index.js';
import type { User, Organization, UserRole } from '../types/models.js';

// Response types
export interface RegisterResponse {
  userId: number;
  email: string;
  name: string | null;
  organizationId: number;
  organizationName: string;
  role: UserRole;
  emailVerified: boolean;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string | null;
    organizationId: number;
    organizationName: string;
    role: UserRole;
    emailVerified: boolean;
  };
}

export interface UserProfile {
  id: number;
  email: string;
  name: string | null;
  role: UserRole;
  organizationId: number;
  organizationName: string;
  emailVerified: boolean;
  createdAt: string;
}

/**
 * Generate slug from organization name
 */
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 100);
}

/**
 * Register a new user with organization
 * Per API Contract 3.1.1
 */
export async function register(data: {
  email: string;
  password: string;
  name?: string;
  organizationName: string;
}): Promise<RegisterResponse> {
  const { email, password, name, organizationName } = data;

  // Check if email already exists
  const existingUser = await query<User>(
    'SELECT id FROM users WHERE email = $1',
    [email.toLowerCase()]
  );

  if (existingUser.rows.length > 0) {
    throw new EmailAlreadyExistsError();
  }

  // Create organization and user in transaction
  return transaction(async (client) => {
    // Create organization
    const slug = generateSlug(organizationName) + '-' + Date.now().toString(36);
    const orgResult = await client.query<Organization>(
      `INSERT INTO organizations (name, slug)
       VALUES ($1, $2)
       RETURNING id, name`,
      [organizationName, slug]
    );
    const org = orgResult.rows[0];

    // Hash password
    const passwordHash = await hashPassword(password);

    // Generate email verification token
    const verificationToken = generateSecureToken();
    const verificationExpires = new Date(Date.now() + config.emailVerificationExpireHours * 60 * 60 * 1000);

    // Create user
    const userResult = await client.query<User>(
      `INSERT INTO users (organization_id, email, password_hash, name, role, email_verification_token, email_verification_expires)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, name, role, email_verified`,
      [org.id, email.toLowerCase(), passwordHash, name || null, 'owner', verificationToken, verificationExpires]
    );
    const user = userResult.rows[0];

    // Send verification email
    await sendVerificationEmail(user.email, verificationToken);

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      organizationId: org.id,
      organizationName: org.name,
      role: user.role,
      emailVerified: user.email_verified,
    };
  });
}

/**
 * Authenticate user and return JWT token
 * Per API Contract 3.1.2
 */
export async function login(data: {
  email: string;
  password: string;
}): Promise<LoginResponse> {
  const { email, password } = data;

  // Get user with organization
  const result = await query<User & { organization_name: string }>(
    `SELECT u.*, o.name as organization_name
     FROM users u
     JOIN organizations o ON u.organization_id = o.id
     WHERE u.email = $1 AND u.deleted_at IS NULL`,
    [email.toLowerCase()]
  );

  if (result.rows.length === 0) {
    throw new InvalidCredentialsError();
  }

  const user = result.rows[0];

  // Verify password
  const validPassword = await comparePassword(password, user.password_hash);
  if (!validPassword) {
    throw new InvalidCredentialsError();
  }

  // Check email verified (per AR-007 from PRD)
  if (!user.email_verified) {
    throw new EmailNotVerifiedError();
  }

  // Generate JWT token
  const token = generateToken({
    userId: user.id,
    email: user.email,
    organizationId: user.organization_id,
    role: user.role,
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      organizationId: user.organization_id,
      organizationName: user.organization_name,
      role: user.role,
      emailVerified: user.email_verified,
    },
  };
}

/**
 * Get current user profile
 * Per API Contract 3.1.8
 */
export async function getCurrentUser(userId: number): Promise<UserProfile> {
  const result = await query<User & { organization_name: string }>(
    `SELECT u.id, u.email, u.name, u.role, u.organization_id, u.email_verified, u.created_at,
            o.name as organization_name
     FROM users u
     JOIN organizations o ON u.organization_id = o.id
     WHERE u.id = $1 AND u.deleted_at IS NULL`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  const user = result.rows[0];
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organization_id,
    organizationName: user.organization_name,
    emailVerified: user.email_verified,
    createdAt: user.created_at.toISOString(),
  };
}

/**
 * Update user profile
 * Per API Contract 3.1.9
 */
export async function updateProfile(
  userId: number,
  data: { name?: string; email?: string }
): Promise<UserProfile> {
  const { name, email } = data;

  // If email is being changed, check for duplicates
  if (email) {
    const existing = await query<User>(
      'SELECT id FROM users WHERE email = $1 AND id != $2',
      [email.toLowerCase(), userId]
    );
    if (existing.rows.length > 0) {
      throw new EmailAlreadyExistsError();
    }
  }

  // Build update query dynamically
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (name !== undefined) {
    updates.push(`name = $${paramIndex++}`);
    values.push(name);
  }

  if (email !== undefined) {
    updates.push(`email = $${paramIndex++}`);
    values.push(email.toLowerCase());
    // Reset email verification
    updates.push(`email_verified = FALSE`);
    const verificationToken = generateSecureToken();
    const verificationExpires = new Date(Date.now() + config.emailVerificationExpireHours * 60 * 60 * 1000);
    updates.push(`email_verification_token = $${paramIndex++}`);
    values.push(verificationToken);
    updates.push(`email_verification_expires = $${paramIndex++}`);
    values.push(verificationExpires);

    // Send new verification email
    await sendVerificationEmail(email.toLowerCase(), verificationToken);
  }

  if (updates.length === 0) {
    return getCurrentUser(userId);
  }

  values.push(userId);
  await query(
    `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
    values
  );

  return getCurrentUser(userId);
}

/**
 * Verify email with token
 * Per API Contract 3.1.6
 */
export async function verifyEmail(token: string): Promise<{ email: string }> {
  const result = await query<User>(
    `SELECT id, email, email_verification_expires
     FROM users
     WHERE email_verification_token = $1 AND deleted_at IS NULL`,
    [token]
  );

  if (result.rows.length === 0) {
    throw new InvalidTokenError();
  }

  const user = result.rows[0];

  // Check expiration
  if (user.email_verification_expires && new Date() > user.email_verification_expires) {
    throw new InvalidTokenError('Verification token has expired');
  }

  // Update user
  await query(
    `UPDATE users
     SET email_verified = TRUE,
         email_verification_token = NULL,
         email_verification_expires = NULL
     WHERE id = $1`,
    [user.id]
  );

  return { email: user.email };
}

/**
 * Resend verification email
 * Per API Contract 3.1.7
 */
export async function resendVerification(email: string): Promise<void> {
  const result = await query<User>(
    `SELECT id, email_verified
     FROM users
     WHERE email = $1 AND deleted_at IS NULL`,
    [email.toLowerCase()]
  );

  // Always return success (security - don't reveal if email exists)
  if (result.rows.length === 0 || result.rows[0].email_verified) {
    return;
  }

  const user = result.rows[0];
  const verificationToken = generateSecureToken();
  const verificationExpires = new Date(Date.now() + config.emailVerificationExpireHours * 60 * 60 * 1000);

  await query(
    `UPDATE users
     SET email_verification_token = $1, email_verification_expires = $2
     WHERE id = $3`,
    [verificationToken, verificationExpires, user.id]
  );

  await sendVerificationEmail(email.toLowerCase(), verificationToken);
}

/**
 * Request password reset
 * Per API Contract 3.1.4
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const result = await query<User>(
    'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
    [email.toLowerCase()]
  );

  // Always return success (security - don't reveal if email exists)
  if (result.rows.length === 0) {
    return;
  }

  const user = result.rows[0];
  const resetToken = generateSecureToken();
  const resetExpires = new Date(Date.now() + config.passwordResetExpireHours * 60 * 60 * 1000);

  await query(
    `UPDATE users
     SET password_reset_token = $1, password_reset_expires = $2
     WHERE id = $3`,
    [resetToken, resetExpires, user.id]
  );

  await sendPasswordResetEmail(email.toLowerCase(), resetToken);
}

/**
 * Confirm password reset
 * Per API Contract 3.1.5
 */
export async function confirmPasswordReset(data: {
  token: string;
  newPassword: string;
}): Promise<void> {
  const { token, newPassword } = data;

  const result = await query<User>(
    `SELECT id, password_reset_expires
     FROM users
     WHERE password_reset_token = $1 AND deleted_at IS NULL`,
    [token]
  );

  if (result.rows.length === 0) {
    throw new InvalidTokenError();
  }

  const user = result.rows[0];

  // Check expiration
  if (user.password_reset_expires && new Date() > user.password_reset_expires) {
    throw new InvalidTokenError('Reset token has expired');
  }

  // Hash new password and update
  const passwordHash = await hashPassword(newPassword);

  await query(
    `UPDATE users
     SET password_hash = $1,
         password_reset_token = NULL,
         password_reset_expires = NULL
     WHERE id = $2`,
    [passwordHash, user.id]
  );
}

/**
 * Change password (authenticated)
 * Per API Contract 3.1.10
 */
export async function changePassword(
  userId: number,
  data: { currentPassword: string; newPassword: string }
): Promise<void> {
  const { currentPassword, newPassword } = data;

  const result = await query<User>(
    'SELECT password_hash FROM users WHERE id = $1 AND deleted_at IS NULL',
    [userId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  // Verify current password
  const validPassword = await comparePassword(currentPassword, result.rows[0].password_hash);
  if (!validPassword) {
    throw new InvalidCredentialsError('Current password is incorrect');
  }

  // Hash and update new password
  const passwordHash = await hashPassword(newPassword);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
}

/**
 * Check email verification status
 * Per API Contract 3.1.10
 */
export async function checkVerificationStatus(email: string): Promise<{
  email: string;
  verified: boolean;
  exists: boolean;
}> {
  const result = await query<User>(
    'SELECT email_verified FROM users WHERE email = $1 AND deleted_at IS NULL',
    [email.toLowerCase()]
  );

  if (result.rows.length === 0) {
    // Security: don't reveal if email exists or not
    return { email, verified: false, exists: false };
  }

  return {
    email,
    verified: result.rows[0].email_verified,
    exists: true,
  };
}
