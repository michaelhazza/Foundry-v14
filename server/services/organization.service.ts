/**
 * Organization Service
 * Per API Contract Section 3.2 - Organization & Team Management Endpoints
 */

import { query, transaction } from '../db/index.js';
import { hashPassword } from '../lib/password.js';
import { generateToken, generateSecureToken } from '../lib/tokens.js';
import { sendInvitationEmail } from '../lib/email.js';
import { config } from '../lib/config.js';
import {
  NotFoundError,
  ForbiddenError,
  InvalidTokenError,
  InvitationAlreadyExistsError,
  UserAlreadyMemberError,
  InvalidOperationError,
  EmailAlreadyExistsError,
} from '../errors/index.js';
import type { Organization, User, Invitation, UserRole } from '../types/models.js';

// Response types
export interface OrganizationResponse {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
}

export interface MemberResponse {
  id: number;
  email: string;
  name: string | null;
  role: UserRole;
  emailVerified: boolean;
  createdAt: string;
}

export interface InvitationResponse {
  id: number;
  email: string;
  role: UserRole;
  status: string;
  expiresAt: string;
  createdAt: string;
  token?: string;
}

/**
 * Get current organization details
 * Per API Contract 3.2.1
 */
export async function getCurrentOrganization(organizationId: number): Promise<OrganizationResponse> {
  const result = await query<Organization>(
    'SELECT id, name, slug, created_at FROM organizations WHERE id = $1',
    [organizationId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Organization');
  }

  const org = result.rows[0];
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    createdAt: org.created_at.toISOString(),
  };
}

/**
 * Update organization
 * Per API Contract 3.2.2
 */
export async function updateOrganization(
  organizationId: number,
  userRole: UserRole,
  data: { name: string }
): Promise<OrganizationResponse> {
  // Only owner or admin can update
  if (userRole !== 'owner' && userRole !== 'admin') {
    throw new ForbiddenError('Only owner or admin can update organization');
  }

  const result = await query<Organization>(
    `UPDATE organizations
     SET name = $1
     WHERE id = $2
     RETURNING id, name, slug, created_at, updated_at`,
    [data.name, organizationId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Organization');
  }

  const org = result.rows[0];
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    createdAt: org.created_at.toISOString(),
  };
}

/**
 * List organization members
 * Per API Contract 3.2.7
 */
export async function listMembers(
  organizationId: number,
  options: { page: number; limit: number; role?: UserRole }
): Promise<{ members: MemberResponse[]; total: number }> {
  const { page, limit, role } = options;
  const offset = (page - 1) * limit;

  // Build query with optional role filter
  let whereClause = 'organization_id = $1 AND deleted_at IS NULL';
  const params: unknown[] = [organizationId];

  if (role) {
    whereClause += ' AND role = $2';
    params.push(role);
  }

  // Get total count
  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM users WHERE ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get members with pagination
  params.push(limit, offset);
  const result = await query<User>(
    `SELECT id, email, name, role, email_verified, created_at
     FROM users
     WHERE ${whereClause}
     ORDER BY created_at ASC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const members = result.rows.map(user => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerified: user.email_verified,
    createdAt: user.created_at.toISOString(),
  }));

  return { members, total };
}

/**
 * Send team invitation
 * Per API Contract 3.2.3
 */
export async function sendInvitation(
  organizationId: number,
  invitedBy: number,
  userRole: UserRole,
  data: { email: string; role: UserRole }
): Promise<InvitationResponse> {
  // Only owner or admin can invite
  if (userRole !== 'owner' && userRole !== 'admin') {
    throw new ForbiddenError('Only owner or admin can send invitations');
  }

  // Cannot invite as owner
  if (data.role === 'owner') {
    throw new InvalidOperationError('Cannot invite as owner');
  }

  const email = data.email.toLowerCase();

  // Check if email is already a member
  const existingMember = await query<User>(
    'SELECT id FROM users WHERE email = $1 AND organization_id = $2 AND deleted_at IS NULL',
    [email, organizationId]
  );
  if (existingMember.rows.length > 0) {
    throw new UserAlreadyMemberError();
  }

  // Check for pending invitation
  const existingInvitation = await query<Invitation>(
    `SELECT id FROM invitations
     WHERE email = $1 AND organization_id = $2 AND status = 'pending'`,
    [email, organizationId]
  );
  if (existingInvitation.rows.length > 0) {
    throw new InvitationAlreadyExistsError();
  }

  // Create invitation
  const token = generateSecureToken();
  const expiresAt = new Date(Date.now() + config.invitationExpireDays * 24 * 60 * 60 * 1000);

  const result = await query<Invitation>(
    `INSERT INTO invitations (organization_id, email, role, token, expires_at, invited_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, email, role, token, status, expires_at, created_at`,
    [organizationId, email, data.role, token, expiresAt, invitedBy]
  );

  const invitation = result.rows[0];

  // Get organization name for email
  const orgResult = await query<Organization>('SELECT name FROM organizations WHERE id = $1', [organizationId]);
  const inviterResult = await query<User>('SELECT name FROM users WHERE id = $1', [invitedBy]);

  // Send invitation email
  await sendInvitationEmail(
    email,
    token,
    orgResult.rows[0].name,
    inviterResult.rows[0]?.name || undefined
  );

  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    token: invitation.token,
    status: invitation.status,
    expiresAt: invitation.expires_at.toISOString(),
    createdAt: invitation.created_at.toISOString(),
  };
}

/**
 * List organization invitations
 * Per API Contract 3.2.4
 */
export async function listInvitations(
  organizationId: number,
  userRole: UserRole,
  options: { page: number; limit: number; status?: string }
): Promise<{ invitations: InvitationResponse[]; total: number }> {
  // Only owner or admin can list invitations
  if (userRole !== 'owner' && userRole !== 'admin') {
    throw new ForbiddenError('Only owner or admin can view invitations');
  }

  const { page, limit, status } = options;
  const offset = (page - 1) * limit;

  // Build query with optional status filter
  let whereClause = 'organization_id = $1';
  const params: unknown[] = [organizationId];

  if (status) {
    whereClause += ' AND status = $2';
    params.push(status);
  }

  // Get total count
  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM invitations WHERE ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get invitations with pagination
  params.push(limit, offset);
  const result = await query<Invitation>(
    `SELECT id, email, role, status, expires_at, created_at
     FROM invitations
     WHERE ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const invitations = result.rows.map(inv => ({
    id: inv.id,
    email: inv.email,
    role: inv.role,
    status: inv.status,
    expiresAt: inv.expires_at.toISOString(),
    createdAt: inv.created_at.toISOString(),
  }));

  return { invitations, total };
}

/**
 * Accept invitation
 * Per API Contract 3.2.5
 */
export async function acceptInvitation(data: {
  token: string;
  name?: string;
  password: string;
}): Promise<{
  userId: number;
  email: string;
  name: string | null;
  organizationId: number;
  role: UserRole;
  token: string;
}> {
  const { token, name, password } = data;

  // Get invitation
  const invResult = await query<Invitation & { organization_name: string }>(
    `SELECT i.*, o.name as organization_name
     FROM invitations i
     JOIN organizations o ON i.organization_id = o.id
     WHERE i.token = $1`,
    [token]
  );

  if (invResult.rows.length === 0) {
    throw new InvalidTokenError('Invalid invitation token');
  }

  const invitation = invResult.rows[0];

  // Check status
  if (invitation.status !== 'pending') {
    throw new InvalidTokenError('Invitation has already been used');
  }

  // Check expiration
  if (new Date() > invitation.expires_at) {
    // Update status to expired
    await query('UPDATE invitations SET status = $1 WHERE id = $2', ['expired', invitation.id]);
    throw new InvalidTokenError('Invitation has expired');
  }

  // Check if email already has account
  const existingUser = await query<User>(
    'SELECT id FROM users WHERE email = $1',
    [invitation.email]
  );
  if (existingUser.rows.length > 0) {
    throw new EmailAlreadyExistsError('An account with this email already exists');
  }

  // Create user and update invitation in transaction
  return transaction(async (client) => {
    const passwordHash = await hashPassword(password);

    // Create user
    const userResult = await client.query<User>(
      `INSERT INTO users (organization_id, email, password_hash, name, role, email_verified)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING id, email, name, role`,
      [invitation.organization_id, invitation.email, passwordHash, name || null, invitation.role]
    );
    const user = userResult.rows[0];

    // Update invitation status
    await client.query(
      'UPDATE invitations SET status = $1 WHERE id = $2',
      ['accepted', invitation.id]
    );

    // Generate JWT token
    const authToken = generateToken({
      userId: user.id,
      email: user.email,
      organizationId: invitation.organization_id,
      role: user.role,
    });

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      organizationId: invitation.organization_id,
      role: user.role,
      token: authToken,
    };
  });
}

/**
 * Cancel invitation
 * Per API Contract 3.2.6
 */
export async function cancelInvitation(
  organizationId: number,
  userRole: UserRole,
  invitationId: number
): Promise<void> {
  // Only owner or admin can cancel
  if (userRole !== 'owner' && userRole !== 'admin') {
    throw new ForbiddenError('Only owner or admin can cancel invitations');
  }

  const result = await query<Invitation>(
    'SELECT status FROM invitations WHERE id = $1 AND organization_id = $2',
    [invitationId, organizationId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Invitation');
  }

  if (result.rows[0].status === 'accepted') {
    throw new InvalidOperationError('Cannot cancel an accepted invitation');
  }

  await query('DELETE FROM invitations WHERE id = $1', [invitationId]);
}

/**
 * Update member role
 */
export async function updateMemberRole(
  organizationId: number,
  userRole: UserRole,
  memberId: number,
  newRole: UserRole
): Promise<MemberResponse> {
  // Only owner can change roles
  if (userRole !== 'owner') {
    throw new ForbiddenError('Only owner can change member roles');
  }

  // Cannot change to owner
  if (newRole === 'owner') {
    throw new InvalidOperationError('Cannot assign owner role');
  }

  const result = await query<User>(
    `UPDATE users
     SET role = $1
     WHERE id = $2 AND organization_id = $3 AND deleted_at IS NULL
     RETURNING id, email, name, role, email_verified, created_at`,
    [newRole, memberId, organizationId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Member');
  }

  const user = result.rows[0];
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerified: user.email_verified,
    createdAt: user.created_at.toISOString(),
  };
}

/**
 * Remove member from organization
 */
export async function removeMember(
  organizationId: number,
  userRole: UserRole,
  userId: number,
  memberId: number
): Promise<void> {
  // Only owner or admin can remove
  if (userRole !== 'owner' && userRole !== 'admin') {
    throw new ForbiddenError('Only owner or admin can remove members');
  }

  // Cannot remove self
  if (userId === memberId) {
    throw new InvalidOperationError('Cannot remove yourself');
  }

  // Check member exists and get their role
  const memberResult = await query<User>(
    'SELECT role FROM users WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL',
    [memberId, organizationId]
  );

  if (memberResult.rows.length === 0) {
    throw new NotFoundError('Member');
  }

  // Cannot remove owner
  if (memberResult.rows[0].role === 'owner') {
    throw new InvalidOperationError('Cannot remove the organization owner');
  }

  // Soft delete member
  await query(
    'UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1',
    [memberId]
  );
}
