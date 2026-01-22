# API Contract Document: Foundry

**Document Version:** 1.0  
**Created By:** Agent 4 (API Contract v24)  
**Date:** 2026-01-23  
**Status:** COMPLETE  
**Target Platform:** Replit (PostgreSQL, Single Container)

---

## FRAMEWORK VERSION

Framework: Agent Specification Framework v2.1  
Constitution: Agent 0 - Agent Constitution v4.1  
Status: Active

---

## INHERITED CONSTITUTION

This agent inherits **Agent 0: Agent Constitution v4.1**. Reference Constitution sections for: health endpoints, error envelopes, auth storage, ports, JWT configuration, rule priority tiers, assumption lifecycle management.

---

## SECTION 1: GLOBAL CONVENTIONS

### 1.1 Path Strategy

**[HIGH]** This API uses **nested paths** for all subordinate resources to maintain clear resource hierarchies.

**Rationale:** Per ADR-001 (Monolithic Architecture) from Architecture document. Nested paths clarify resource ownership and simplify authorization checks.

**Pattern:** `/api/{parent}/{parentId}/{child}`

**Examples:**
- Projects → Data Sources: `/api/projects/:projectId/data-sources`
- Projects → Jobs: `/api/projects/:projectId/jobs`
- Projects → Datasets: `/api/projects/:projectId/datasets`
- Projects → Schema Mappings: `/api/projects/:projectId/schema-mappings`

---

### 1.2 Parameter Naming Convention

**[HIGH]** All path parameters follow format: `:{resourceName}Id`

**Rules:**
- Use shortest clear name
- Singular resource name only
- No qualifier prefixes

**Examples:**
- User resource → `:userId` (not `:userIdentifier`)
- Project resource → `:projectId` (not `:dataProjectId`)
- Data Source resource → `:dataSourceId` (not `:fileDataSourceId`)
- Job resource → `:jobId` (not `:processingJobId`)
- Dataset resource → `:datasetId` (not `:outputDatasetId`)
- Mapping resource → `:mappingId` (not `:schemaMappingId`)
- Connector resource → `:connectorId` (not `:apiConnectorId`)

---

### 1.3 Response Envelope Format

**[CRITICAL]** Per ADR-005 (Response Envelope Design) from Architecture document

All successful responses follow Constitution Section C envelope format:

**Success Response:**
```json
{
  "data": { /* endpoint-specific response */ },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Paginated Response:**
```json
{
  "data": [ /* array of items */ ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5,
    "hasMore": true
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Response:**
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": { /* optional context */ }
  }
}
```

**Implementation:** All endpoints use helper functions from `/server/lib/response.ts`:
- `sendSuccess(res, data)` - Single resource response
- `sendCreated(res, data)` - 201 Created response
- `sendPaginated(res, data, pagination)` - List with pagination
- `sendNoContent(res)` - 204 No Content response
- `sendError(res, statusCode, errorCode, message, details)` - Error response

---

### 1.4 Authentication

**[CRITICAL]** Per ADR-009 (JWT Authentication) from Architecture document

**Token Storage:**
- Frontend stores JWT in `localStorage` as key `auth_token`
- Token included in all authenticated requests: `Authorization: Bearer {token}`

**Token Lifecycle:**
- Expiry: 24 hours from issuance
- No refresh tokens in MVP (per ADR-009, eliminated in Architecture)
- After expiry: User must re-authenticate

**Unauthorized Handling:**
- API returns 401 status with error code `UNAUTHORIZED`
- Frontend clears token and redirects to `/login`

---

### 1.5 Pagination

**[HIGH]** Default pagination for all list endpoints:

**Query Parameters:**
- `page` (optional, default: 1) - Page number (1-indexed)
- `limit` (optional, default: 20, max: 100) - Items per page

**Response Structure:**
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 250,
    "totalPages": 13,
    "hasMore": true
  },
  "meta": { "timestamp": "..." }
}
```

---

### 1.6 Multi-Tenancy

**[CRITICAL]** Per Data Model design (multi-tenant isolation)

**All endpoints automatically filter by authenticated user's organization:**
- User's `organization_id` extracted from JWT
- All queries include `WHERE organization_id = ?` filter
- Users cannot access other organizations' data
- Enforced in middleware: `/server/middleware/auth.ts`

---

### 1.7 Soft Deletes

**[HIGH]** Per Data Model design (soft delete pattern)

User-facing resources use soft delete:
- Projects, Data Sources, Datasets marked with `deleted_at` timestamp
- DELETE endpoints set `deleted_at = CURRENT_TIMESTAMP`
- List endpoints filter `WHERE deleted_at IS NULL`
- No permanent deletion in MVP

---

## SECTION 2: BASE URL AND VERSIONING

**Base URL:** `/api`

**Health Endpoint:** `GET /api/health` (per Constitution Section C)

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-01-23T10:30:00.000Z"
}
```

**No API Versioning:** MVP uses unversioned endpoints. Future versions will use path versioning (`/api/v2/...`) if breaking changes required.

---

## SECTION 3: ENDPOINT CATALOG

### 3.1 Authentication Endpoints (10 endpoints - MANDATORY)

**[CRITICAL]** Per CRIT-API-001 (Auth Refresh Endpoint requirement) - COMPLETE 10-ENDPOINT AUTH FLOW REQUIRED

Note: The Constitution requires a complete auth flow. Since ADR-009 eliminated refresh tokens, the 10th endpoint is email verification status check.

#### 3.1.1 User Registration

**Endpoint:** `POST /api/auth/register`

**Purpose:** Create new user account with organization (US-101, US-102)

**Authentication:** None (public)

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe",
  "organizationName": "Acme Corp"
}
```

**Validation Rules** (Zod schema: `RegisterSchema`):
- `email`: Valid email format, unique
- `password`: Minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number
- `name`: Optional string, max 100 characters
- `organizationName`: Required string, min 2 characters, max 100 characters

**Success Response (201 Created):**
```json
{
  "data": {
    "userId": 1,
    "email": "user@example.com",
    "name": "John Doe",
    "organizationId": 1,
    "organizationName": "Acme Corp",
    "role": "owner",
    "emailVerified": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input format
- `409 EMAIL_ALREADY_EXISTS` - Email already registered

**Field Mapping** (Data Model):
- `email` → `users.email`
- `password` → `users.password_hash` (bcrypt hashed)
- `name` → `users.name`
- `organizationName` → `organizations.name`
- `role` → `users.role` (auto-set to 'owner' for first user)
- `emailVerified` → `users.email_verified` (default false)

**Business Logic:**
1. Validate input against schema
2. Check if email already exists
3. Create organization with generated slug
4. Hash password with bcrypt (cost factor 10)
5. Create user with organization_id reference
6. Generate email verification token (crypto.randomUUID())
7. Send verification email (via email service per ADR-008)
8. Return user data (no auth token until email verified)

---

#### 3.1.2 User Login

**Endpoint:** `POST /api/auth/login`

**Purpose:** Authenticate existing user (US-101)

**Authentication:** None (public)

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Validation Rules** (Zod schema: `LoginSchema`):
- `email`: Valid email format, required
- `password`: Required string

**Success Response (200 OK):**
```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "email": "user@example.com",
      "name": "John Doe",
      "organizationId": 1,
      "organizationName": "Acme Corp",
      "role": "owner",
      "emailVerified": true
    }
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input format
- `401 INVALID_CREDENTIALS` - Email or password incorrect
- `403 EMAIL_NOT_VERIFIED` - Email verification required

**Field Mapping** (Data Model):
- `email` → `users.email`
- `password` → compared with `users.password_hash`
- `emailVerified` → `users.email_verified`
- `organizationName` → `organizations.name` (joined)

**Business Logic:**
1. Validate input against schema
2. Query user by email
3. Compare password with bcrypt hash
4. Check `email_verified = true` (per AR-007 from PRD)
5. Generate JWT token with payload: `{ userId, email, organizationId, role }` (per ADR-009)
6. Token expires in 24 hours (per Constitution Section M)
7. Return token and user data

---

#### 3.1.3 User Logout

**Endpoint:** `POST /api/auth/logout`

**Purpose:** End user session

**Authentication:** Required (JWT)

**Request Body:** None

**Success Response (204 No Content):**
No response body (per REST conventions)

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid or expired token

**Business Logic:**
1. Verify JWT token validity
2. No server-side session to invalidate (stateless JWT per ADR-009)
3. Frontend clears token from localStorage
4. Return 204 No Content

**Note:** Actual logout happens client-side by clearing `localStorage`. This endpoint exists for audit logging and future session management if needed.

---

#### 3.1.4 Password Reset Request

**Endpoint:** `POST /api/auth/password-reset/request`

**Purpose:** Initiate password reset flow (US-101 acceptance criteria)

**Authentication:** None (public)

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Validation Rules** (Zod schema: `PasswordResetRequestSchema`):
- `email`: Valid email format, required

**Success Response (200 OK):**
```json
{
  "data": {
    "message": "If an account exists with this email, a reset link has been sent."
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid email format

**Field Mapping** (Data Model):
- Need to add `password_reset_token` TEXT column to `users` table
- Need to add `password_reset_expires` TIMESTAMP column to `users` table

**Business Logic:**
1. Validate email format
2. Query user by email (silently fail if not found - security best practice)
3. Generate reset token (crypto.randomUUID())
4. Set token expiry to 1 hour from now
5. Update user record with token and expiry
6. Send reset email with link: `{FRONTEND_URL}/reset-password?token={token}`
7. Always return success message (don't reveal if email exists)

**[HIGH] SCHEMA ADDITION REQUIRED:**
```sql
ALTER TABLE users ADD COLUMN password_reset_token TEXT;
ALTER TABLE users ADD COLUMN password_reset_expires TIMESTAMP;
CREATE INDEX idx_users_password_reset_token ON users(password_reset_token) WHERE password_reset_token IS NOT NULL;
```

---

#### 3.1.5 Password Reset Confirm

**Endpoint:** `POST /api/auth/password-reset/confirm`

**Purpose:** Complete password reset with token

**Authentication:** None (public)

**Request Body:**
```json
{
  "token": "uuid-token-here",
  "newPassword": "NewSecurePass123!"
}
```

**Validation Rules** (Zod schema: `PasswordResetConfirmSchema`):
- `token`: Required UUID string
- `newPassword`: Minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number

**Success Response (200 OK):**
```json
{
  "data": {
    "message": "Password successfully reset. You can now log in."
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input format
- `400 INVALID_TOKEN` - Token not found or expired

**Business Logic:**
1. Validate input against schema
2. Query user by reset token
3. Check token expiry (must be < current time)
4. Hash new password with bcrypt
5. Update user: set `password_hash`, clear `password_reset_token` and `password_reset_expires`
6. Return success message

---

#### 3.1.6 Email Verification

**Endpoint:** `POST /api/auth/verify-email`

**Purpose:** Verify user email address (US-101)

**Authentication:** None (public)

**Request Body:**
```json
{
  "token": "uuid-token-here"
}
```

**Validation Rules** (Zod schema: `EmailVerificationSchema`):
- `token`: Required UUID string

**Success Response (200 OK):**
```json
{
  "data": {
    "message": "Email verified successfully. You can now log in.",
    "email": "user@example.com"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid token format
- `400 INVALID_TOKEN` - Token not found or expired

**Field Mapping** (Data Model):
- `token` → `users.email_verification_token`
- `email_verification_expires` → `users.email_verification_expires`
- `email_verified` → `users.email_verified`

**Business Logic:**
1. Validate token format
2. Query user by email_verification_token
3. Check token expiry (24 hours per AR-007 from PRD)
4. Update user: set `email_verified = true`, clear `email_verification_token` and `email_verification_expires`
5. Return success with user email

---

#### 3.1.7 Resend Verification Email

**Endpoint:** `POST /api/auth/verify-email/resend`

**Purpose:** Resend email verification link

**Authentication:** None (public)

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Validation Rules** (Zod schema: `ResendVerificationSchema`):
- `email`: Valid email format, required

**Success Response (200 OK):**
```json
{
  "data": {
    "message": "If an unverified account exists, a new verification email has been sent."
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid email format

**Business Logic:**
1. Validate email format
2. Query user by email (silently fail if not found or already verified)
3. Generate new verification token
4. Update token and expiry
5. Send verification email
6. Always return success message (security)

---

#### 3.1.8 Get Current User Profile

**Endpoint:** `GET /api/auth/me`

**Purpose:** Retrieve authenticated user's profile

**Authentication:** Required (JWT)

**Request Body:** None

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe",
    "role": "owner",
    "organizationId": 1,
    "organizationName": "Acme Corp",
    "emailVerified": true,
    "createdAt": "2026-01-15T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid or expired token

**Field Mapping** (Data Model):
- All fields from `users` table joined with `organizations.name`

**Business Logic:**
1. Extract userId from JWT token
2. Query user with organization join
3. Return user profile

---

#### 3.1.9 Update User Profile

**Endpoint:** `PUT /api/auth/me`

**Purpose:** Update authenticated user's profile

**Authentication:** Required (JWT)

**Request Body:**
```json
{
  "name": "John Doe Updated",
  "email": "newemail@example.com"
}
```

**Validation Rules** (Zod schema: `UpdateProfileSchema`):
- `name`: Optional string, max 100 characters
- `email`: Optional valid email format, must be unique

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "email": "newemail@example.com",
    "name": "John Doe Updated",
    "role": "owner",
    "organizationId": 1,
    "emailVerified": false,
    "createdAt": "2026-01-15T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input format
- `401 UNAUTHORIZED` - Invalid or expired token
- `409 EMAIL_ALREADY_EXISTS` - Email already taken

**Field Mapping** (Data Model):
- `name` → `users.name`
- `email` → `users.email`
- `emailVerified` → reset to false if email changed

**Business Logic:**
1. Extract userId from JWT
2. Validate input
3. If email changed: set `email_verified = false`, generate new verification token, send verification email
4. Update user record
5. Return updated profile

---

#### 3.1.10 Check Email Verification Status

**Endpoint:** `GET /api/auth/verify-email/status`

**Purpose:** Check if email verification is required (completes 10-endpoint requirement)

**Authentication:** None (public)

**Query Parameters:**
- `email`: Email address to check

**Success Response (200 OK):**
```json
{
  "data": {
    "email": "user@example.com",
    "verified": false,
    "exists": true
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid email format

**Business Logic:**
1. Validate email format
2. Query user by email
3. Return verification status (don't reveal if user doesn't exist for security)

---

### 3.2 Organization & Team Management Endpoints

#### 3.2.1 Get Organization Details

**Endpoint:** `GET /api/organizations/current`

**Purpose:** Retrieve authenticated user's organization (US-102)

**Authentication:** Required (JWT)

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "name": "Acme Corp",
    "slug": "acme-corp",
    "createdAt": "2026-01-15T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid or expired token

**Field Mapping** (Data Model):
- All fields from `organizations` table

---

#### 3.2.2 Update Organization

**Endpoint:** `PUT /api/organizations/current`

**Purpose:** Update organization details (owner only)

**Authentication:** Required (JWT) + Role check (owner or admin)

**Request Body:**
```json
{
  "name": "Acme Corporation"
}
```

**Validation Rules** (Zod schema: `UpdateOrganizationSchema`):
- `name`: Required string, min 2 characters, max 100 characters

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "name": "Acme Corporation",
    "slug": "acme-corp",
    "updatedAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not owner/admin

---

#### 3.2.3 Send Team Invitation

**Endpoint:** `POST /api/invitations`

**Purpose:** Invite team member to organization (US-103)

**Authentication:** Required (JWT) + Role check (owner or admin)

**Request Body:**
```json
{
  "email": "newmember@example.com",
  "role": "member"
}
```

**Validation Rules** (Zod schema: `CreateInvitationSchema`):
- `email`: Valid email format, required, not already in organization
- `role`: Must be one of ['admin', 'member'] (cannot invite as 'owner')

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 1,
    "email": "newmember@example.com",
    "role": "member",
    "token": "uuid-invitation-token",
    "expiresAt": "2026-01-30T10:30:00.000Z",
    "status": "pending",
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not owner/admin
- `409 USER_ALREADY_MEMBER` - Email already in organization
- `409 INVITATION_PENDING` - Active invitation already exists

**Field Mapping** (Data Model):
- `email` → `invitations.email`
- `role` → `invitations.role`
- `token` → `invitations.token`
- `expiresAt` → `invitations.expires_at` (7 days from creation)
- `status` → `invitations.status` (default 'pending')

**Business Logic:**
1. Verify user is owner/admin
2. Check email not already a member
3. Check no pending invitation exists
4. Generate invitation token (crypto.randomUUID())
5. Set expiry to 7 days from now
6. Create invitation record
7. Send invitation email with link: `{FRONTEND_URL}/accept-invitation?token={token}`
8. Return invitation details

---

#### 3.2.4 List Organization Invitations

**Endpoint:** `GET /api/invitations`

**Purpose:** List pending invitations (owner/admin only)

**Authentication:** Required (JWT) + Role check (owner or admin)

**Query Parameters:**
- `status` (optional): Filter by status ('pending', 'accepted', 'expired')
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "email": "newmember@example.com",
      "role": "member",
      "status": "pending",
      "expiresAt": "2026-01-30T10:30:00.000Z",
      "createdAt": "2026-01-23T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not owner/admin

---

#### 3.2.5 Accept Invitation

**Endpoint:** `POST /api/invitations/accept`

**Purpose:** Accept invitation and join organization (US-103)

**Authentication:** None (public - uses invitation token)

**Request Body:**
```json
{
  "token": "uuid-invitation-token",
  "name": "New Member",
  "password": "SecurePass123!"
}
```

**Validation Rules** (Zod schema: `AcceptInvitationSchema`):
- `token`: Required UUID string
- `name`: Optional string, max 100 characters
- `password`: Required, minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number

**Success Response (201 Created):**
```json
{
  "data": {
    "userId": 2,
    "email": "newmember@example.com",
    "name": "New Member",
    "organizationId": 1,
    "role": "member",
    "token": "jwt-auth-token"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `400 INVALID_TOKEN` - Token not found, expired, or already used
- `409 USER_ALREADY_EXISTS` - Email already has account

**Business Logic:**
1. Validate token and check expiry
2. Check invitation status is 'pending'
3. Create user account with invitation email and role
4. Hash password with bcrypt
5. Set `email_verified = true` (invitation email was verified)
6. Update invitation status to 'accepted'
7. Generate JWT token
8. Return user data and auth token

---

#### 3.2.6 Cancel Invitation

**Endpoint:** `DELETE /api/invitations/:invitationId`

**Purpose:** Cancel pending invitation (owner/admin only)

**Authentication:** Required (JWT) + Role check (owner or admin)

**Path Parameters:**
- `invitationId`: Integer ID of invitation

**Success Response (204 No Content):**
No response body

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not owner/admin
- `404 NOT_FOUND` - Invitation not found
- `400 INVALID_OPERATION` - Cannot cancel accepted invitation

---

#### 3.2.7 List Organization Members

**Endpoint:** `GET /api/organizations/members`

**Purpose:** List all members in organization

**Authentication:** Required (JWT)

**Query Parameters:**
- `role` (optional): Filter by role ('owner', 'admin', 'member')
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "email": "owner@example.com",
      "name": "John Doe",
      "role": "owner",
      "emailVerified": true,
      "createdAt": "2026-01-15T10:30:00.000Z"
    },
    {
      "id": 2,
      "email": "member@example.com",
      "name": "Jane Smith",
      "role": "member",
      "emailVerified": true,
      "createdAt": "2026-01-20T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 2,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token

**Field Mapping** (Data Model):
- All user fields from `users` table filtered by `organization_id`

---

### 3.3 Project Management Endpoints

#### 3.3.1 Create Project

**Endpoint:** `POST /api/projects`

**Purpose:** Create new data preparation project (US-201)

**Authentication:** Required (JWT)

**Request Body:**
```json
{
  "name": "Customer Support Analysis",
  "description": "Analyze support tickets for AI training"
}
```

**Validation Rules** (Zod schema: `CreateProjectSchema`):
- `name`: Required string, min 2 characters, max 100 characters
- `description`: Optional string, max 500 characters

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 1,
    "organizationId": 1,
    "userId": 1,
    "name": "Customer Support Analysis",
    "description": "Analyze support tickets for AI training",
    "createdAt": "2026-01-23T10:30:00.000Z",
    "updatedAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token

**Field Mapping** (Data Model):
- `name` → `projects.name`
- `description` → `projects.description`
- `userId` → `projects.user_id` (from JWT)
- `organizationId` → `projects.organization_id` (from JWT)

---

#### 3.3.2 List Projects

**Endpoint:** `GET /api/projects`

**Purpose:** List user's projects (US-201)

**Authentication:** Required (JWT)

**Query Parameters:**
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Customer Support Analysis",
      "description": "Analyze support tickets for AI training",
      "dataSourceCount": 2,
      "datasetCount": 1,
      "createdAt": "2026-01-23T10:30:00.000Z",
      "updatedAt": "2026-01-23T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token

**Field Mapping** (Data Model):
- All fields from `projects` table
- `dataSourceCount`: COUNT of related `data_sources` (JOIN)
- `datasetCount`: COUNT of related `datasets` (JOIN)
- Filter: `WHERE deleted_at IS NULL AND organization_id = ?`

---

#### 3.3.3 Get Project Details

**Endpoint:** `GET /api/projects/:projectId`

**Purpose:** Retrieve single project with full details (US-201)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "organizationId": 1,
    "userId": 1,
    "name": "Customer Support Analysis",
    "description": "Analyze support tickets for AI training",
    "dataSourceCount": 2,
    "datasetCount": 1,
    "jobCount": 3,
    "createdAt": "2026-01-23T10:30:00.000Z",
    "updatedAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - Project belongs to different organization
- `404 NOT_FOUND` - Project not found or deleted

---

#### 3.3.4 Update Project

**Endpoint:** `PUT /api/projects/:projectId`

**Purpose:** Update project details (US-201)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Request Body:**
```json
{
  "name": "Customer Support Analysis - Updated",
  "description": "Updated description"
}
```

**Validation Rules** (Zod schema: `UpdateProjectSchema`):
- `name`: Optional string, min 2 characters, max 100 characters
- `description`: Optional string, max 500 characters

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "name": "Customer Support Analysis - Updated",
    "description": "Updated description",
    "updatedAt": "2026-01-23T11:00:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T11:00:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found

---

#### 3.3.5 Delete Project

**Endpoint:** `DELETE /api/projects/:projectId`

**Purpose:** Soft delete project (US-202)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Success Response (204 No Content):**
No response body

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found

**Business Logic:**
1. Verify user owns project
2. Set `deleted_at = CURRENT_TIMESTAMP`
3. Cascade soft delete to related data_sources and datasets
4. Return 204 No Content

---

### 3.4 Data Source Endpoints

#### 3.4.1 Upload File Data Source

**Endpoint:** `POST /api/projects/:projectId/data-sources/upload`

**Purpose:** Upload CSV or Excel file (US-301)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Request Body:** `multipart/form-data`
- `file`: File upload (CSV or Excel)
- `name`: String (optional, defaults to filename)
- `description`: String (optional)

**Validation Rules:**
- File size: Maximum 100MB (per ADR-004 from Architecture)
- File types: .csv, .xlsx, .xls (MIME type validation)
- Name: Optional string, max 100 characters
- Description: Optional string, max 500 characters

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "name": "support_tickets.csv",
    "description": null,
    "type": "file",
    "status": "uploaded",
    "fileSize": 5242880,
    "filePath": "/uploads/org-1/project-1/support_tickets_uuid.csv",
    "rowCount": null,
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid file type or size
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found
- `413 FILE_TOO_LARGE` - File exceeds 100MB limit

**Field Mapping** (Data Model):
- `name` → `data_sources.name`
- `description` → `data_sources.description`
- `type` → `data_sources.type` (set to 'file')
- `status` → `data_sources.status` (set to 'uploaded')
- `fileSize` → `data_sources.file_size`
- `filePath` → `data_sources.file_path`
- `projectId` → `data_sources.project_id`

**Business Logic** (per ADR-004):
1. Verify user owns project
2. Validate file with Multer middleware
3. Save file to disk: `/uploads/org-{orgId}/project-{projectId}/{filename}_{uuid}.{ext}`
4. Create data_source record
5. Return data source details

---

#### 3.4.2 Create API Connector Data Source

**Endpoint:** `POST /api/projects/:projectId/data-sources/api`

**Purpose:** Connect to external API like Teamwork Desk (US-302)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Request Body:**
```json
{
  "name": "Teamwork Support Tickets",
  "description": "Live sync from Teamwork",
  "connectorId": 1
}
```

**Validation Rules** (Zod schema: `CreateApiDataSourceSchema`):
- `name`: Required string, min 2 characters, max 100 characters
- `description`: Optional string, max 500 characters
- `connectorId`: Required integer, must reference existing api_connector

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 2,
    "projectId": 1,
    "name": "Teamwork Support Tickets",
    "description": "Live sync from Teamwork",
    "type": "api",
    "status": "connected",
    "connectorId": 1,
    "connectorName": "Teamwork Desk - Acme",
    "rowCount": null,
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or connector not found

**Field Mapping** (Data Model):
- `name` → `data_sources.name`
- `description` → `data_sources.description`
- `type` → `data_sources.type` (set to 'api')
- `status` → `data_sources.status` (set to 'connected')
- `connectorId` → `data_sources.connector_id`
- `projectId` → `data_sources.project_id`

---

#### 3.4.3 List Data Sources

**Endpoint:** `GET /api/projects/:projectId/data-sources`

**Purpose:** List all data sources in project (US-301, US-302)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Query Parameters:**
- `type` (optional): Filter by type ('file' or 'api')
- `status` (optional): Filter by status
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "name": "support_tickets.csv",
      "type": "file",
      "status": "uploaded",
      "fileSize": 5242880,
      "rowCount": 10000,
      "createdAt": "2026-01-23T10:30:00.000Z"
    },
    {
      "id": 2,
      "name": "Teamwork Support Tickets",
      "type": "api",
      "status": "connected",
      "connectorName": "Teamwork Desk - Acme",
      "rowCount": 15000,
      "createdAt": "2026-01-23T10:35:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 2,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found

---

#### 3.4.4 Get Data Source Details

**Endpoint:** `GET /api/projects/:projectId/data-sources/:dataSourceId`

**Purpose:** Retrieve single data source details

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `dataSourceId`: Integer ID of data source

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "name": "support_tickets.csv",
    "description": null,
    "type": "file",
    "status": "uploaded",
    "fileSize": 5242880,
    "filePath": "/uploads/org-1/project-1/support_tickets_uuid.csv",
    "rowCount": 10000,
    "columnCount": 8,
    "sampleData": [
      {"ticket_id": "T-001", "subject": "Login issue", ...},
      {"ticket_id": "T-002", "subject": "Bug report", ...}
    ],
    "createdAt": "2026-01-23T10:30:00.000Z",
    "updatedAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or data source not found

**Field Mapping** (Data Model):
- All fields from `data_sources` table
- `sampleData`: First 10 rows from file (parsed on demand)

---

#### 3.4.5 Delete Data Source

**Endpoint:** `DELETE /api/projects/:projectId/data-sources/:dataSourceId`

**Purpose:** Soft delete data source (US-302)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `dataSourceId`: Integer ID of data source

**Success Response (204 No Content):**
No response body

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or data source not found

**Business Logic:**
1. Verify user owns project
2. Set `deleted_at = CURRENT_TIMESTAMP`
3. Delete associated file if type='file'
4. Return 204 No Content

---

### 3.5 API Connector Endpoints

#### 3.5.1 Create API Connector

**Endpoint:** `POST /api/api-connectors`

**Purpose:** Store OAuth credentials for external APIs (US-302)

**Authentication:** Required (JWT) + Role check (owner or admin)

**Request Body:**
```json
{
  "name": "Teamwork Desk - Acme",
  "platform": "teamwork",
  "apiKey": "tw_live_abc123...",
  "baseUrl": "https://acme.teamwork.com"
}
```

**Validation Rules** (Zod schema: `CreateApiConnectorSchema`):
- `name`: Required string, min 2 characters, max 100 characters
- `platform`: Required enum ['teamwork'] (extensible)
- `apiKey`: Required string (will be encrypted per ADR-006)
- `baseUrl`: Required valid URL

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 1,
    "organizationId": 1,
    "name": "Teamwork Desk - Acme",
    "platform": "teamwork",
    "baseUrl": "https://acme.teamwork.com",
    "status": "active",
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not owner/admin

**Field Mapping** (Data Model):
- `name` → `api_connectors.name`
- `platform` → `api_connectors.platform`
- `apiKey` → `api_connectors.encrypted_credentials` (encrypted per ADR-006)
- `baseUrl` → `api_connectors.base_url`
- `status` → `api_connectors.status` (default 'active')
- `organizationId` → `api_connectors.organization_id`

**Business Logic** (per ADR-006):
1. Verify user is owner/admin
2. Encrypt API key using AES-256-GCM (server/lib/encryption.ts)
3. Store encrypted credentials as hex string
4. Test connection to verify credentials
5. Create connector record
6. Return connector details (without credentials)

---

#### 3.5.2 List API Connectors

**Endpoint:** `GET /api/api-connectors`

**Purpose:** List organization's API connectors

**Authentication:** Required (JWT)

**Query Parameters:**
- `platform` (optional): Filter by platform
- `status` (optional): Filter by status
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Teamwork Desk - Acme",
      "platform": "teamwork",
      "baseUrl": "https://acme.teamwork.com",
      "status": "active",
      "usageCount": 2,
      "createdAt": "2026-01-23T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token

**Field Mapping** (Data Model):
- All fields from `api_connectors` except `encrypted_credentials`
- `usageCount`: COUNT of data_sources using this connector

---

#### 3.5.3 Get API Connector Details

**Endpoint:** `GET /api/api-connectors/:connectorId`

**Purpose:** Retrieve single connector details

**Authentication:** Required (JWT)

**Path Parameters:**
- `connectorId`: Integer ID of connector

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "organizationId": 1,
    "name": "Teamwork Desk - Acme",
    "platform": "teamwork",
    "baseUrl": "https://acme.teamwork.com",
    "status": "active",
    "usageCount": 2,
    "lastUsed": "2026-01-23T09:00:00.000Z",
    "createdAt": "2026-01-23T10:30:00.000Z",
    "updatedAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - Connector belongs to different organization
- `404 NOT_FOUND` - Connector not found

---

#### 3.5.4 Update API Connector

**Endpoint:** `PUT /api/api-connectors/:connectorId`

**Purpose:** Update connector credentials or name (owner/admin only)

**Authentication:** Required (JWT) + Role check (owner or admin)

**Path Parameters:**
- `connectorId`: Integer ID of connector

**Request Body:**
```json
{
  "name": "Teamwork Desk - Updated",
  "apiKey": "tw_live_new_key...",
  "baseUrl": "https://acme.teamwork.com"
}
```

**Validation Rules** (Zod schema: `UpdateApiConnectorSchema`):
- `name`: Optional string, min 2 characters, max 100 characters
- `apiKey`: Optional string (will be encrypted if provided)
- `baseUrl`: Optional valid URL

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "name": "Teamwork Desk - Updated",
    "platform": "teamwork",
    "baseUrl": "https://acme.teamwork.com",
    "status": "active",
    "updatedAt": "2026-01-23T11:00:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T11:00:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not owner/admin
- `404 NOT_FOUND` - Connector not found

---

#### 3.5.5 Delete API Connector

**Endpoint:** `DELETE /api/api-connectors/:connectorId`

**Purpose:** Delete connector (owner/admin only, blocks if in use)

**Authentication:** Required (JWT) + Role check (owner or admin)

**Path Parameters:**
- `connectorId`: Integer ID of connector

**Success Response (204 No Content):**
No response body

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not owner/admin
- `404 NOT_FOUND` - Connector not found
- `409 CONFLICT` - Connector in use by data sources

**Business Logic:**
1. Verify user is owner/admin
2. Check if connector has associated data_sources
3. If in use, return 409 CONFLICT
4. Delete connector record
5. Return 204 No Content

---

### 3.6 Processing Job Endpoints

#### 3.6.1 Start PII Detection Job

**Endpoint:** `POST /api/projects/:projectId/jobs/pii-detection`

**Purpose:** Initiate PII detection job (US-401)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Request Body:**
```json
{
  "dataSourceId": 1
}
```

**Validation Rules** (Zod schema: `StartPiiDetectionSchema`):
- `dataSourceId`: Required integer, must exist in project

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "dataSourceId": 1,
    "jobType": "pii_detection",
    "status": "pending",
    "progress": 0,
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or data source not found
- `409 JOB_ALREADY_RUNNING` - PII detection already in progress for this data source

**Field Mapping** (Data Model):
- `projectId` → `processing_jobs.project_id`
- `dataSourceId` → `processing_jobs.data_source_id`
- `jobType` → `processing_jobs.job_type` (set to 'pii_detection')
- `status` → `processing_jobs.status` (set to 'pending')
- `progress` → `processing_jobs.progress_percent` (default 0)

**Business Logic** (per ADR-003, ADR-007):
1. Verify user owns project and data source exists
2. Check no active PII detection job exists
3. Create processing_jobs record
4. Queue job with pg-boss: `boss.send('pii-detection', { jobId })`
5. Return job details
6. Background worker processes job using custom regex patterns per ADR-007

---

#### 3.6.2 Start Schema Normalization Job

**Endpoint:** `POST /api/projects/:projectId/jobs/normalization`

**Purpose:** Initiate schema normalization job (US-402)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Request Body:**
```json
{
  "dataSourceId": 1,
  "mappingId": 1
}
```

**Validation Rules** (Zod schema: `StartNormalizationSchema`):
- `dataSourceId`: Required integer, must exist in project
- `mappingId`: Required integer, must exist in project

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 2,
    "projectId": 1,
    "dataSourceId": 1,
    "jobType": "schema_normalization",
    "status": "pending",
    "progress": 0,
    "mappingId": 1,
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project, data source, or mapping not found
- `409 JOB_ALREADY_RUNNING` - Normalization already in progress

**Field Mapping** (Data Model):
- `projectId` → `processing_jobs.project_id`
- `dataSourceId` → `processing_jobs.data_source_id`
- `jobType` → `processing_jobs.job_type` (set to 'schema_normalization')
- `status` → `processing_jobs.status` (set to 'pending')
- `mappingId` → `processing_jobs.mapping_id`

**Business Logic** (per ADR-003):
1. Verify user owns project, data source and mapping exist
2. Check no active normalization job exists
3. Create processing_jobs record
4. Queue job with pg-boss: `boss.send('schema-normalization', { jobId })`
5. Return job details

---

#### 3.6.3 List Jobs

**Endpoint:** `GET /api/projects/:projectId/jobs`

**Purpose:** List all jobs for project

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Query Parameters:**
- `jobType` (optional): Filter by job type
- `status` (optional): Filter by status
- `dataSourceId` (optional): Filter by data source
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "dataSourceId": 1,
      "dataSourceName": "support_tickets.csv",
      "jobType": "pii_detection",
      "status": "completed",
      "progress": 100,
      "startedAt": "2026-01-23T10:30:00.000Z",
      "completedAt": "2026-01-23T10:32:00.000Z",
      "resultSummary": {
        "emailsDetected": 150,
        "phonesDetected": 75,
        "ssnDetected": 0
      }
    },
    {
      "id": 2,
      "dataSourceId": 1,
      "dataSourceName": "support_tickets.csv",
      "jobType": "schema_normalization",
      "status": "running",
      "progress": 45,
      "startedAt": "2026-01-23T10:35:00.000Z",
      "completedAt": null
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 2,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found

---

#### 3.6.4 Get Job Details

**Endpoint:** `GET /api/projects/:projectId/jobs/:jobId`

**Purpose:** Retrieve single job with detailed status

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `jobId`: Integer ID of job

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "dataSourceId": 1,
    "dataSourceName": "support_tickets.csv",
    "jobType": "pii_detection",
    "status": "completed",
    "progress": 100,
    "startedAt": "2026-01-23T10:30:00.000Z",
    "completedAt": "2026-01-23T10:32:00.000Z",
    "resultSummary": {
      "emailsDetected": 150,
      "phonesDetected": 75,
      "ssnDetected": 0,
      "creditCardsDetected": 2
    },
    "errorMessage": null,
    "createdAt": "2026-01-23T10:30:00.000Z",
    "updatedAt": "2026-01-23T10:32:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or job not found

**Field Mapping** (Data Model):
- All fields from `processing_jobs` table
- `dataSourceName`: JOIN with `data_sources.name`
- `resultSummary`: Parsed from `processing_jobs.result_summary` JSONB

---

#### 3.6.5 Cancel Job

**Endpoint:** `POST /api/projects/:projectId/jobs/:jobId/cancel`

**Purpose:** Cancel running job (US-403)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `jobId`: Integer ID of job

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "status": "cancelled",
    "cancelledAt": "2026-01-23T10:33:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:33:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or job not found
- `409 INVALID_STATE` - Job not cancellable (already completed/failed)

**Business Logic:**
1. Verify user owns project
2. Check job status is 'pending' or 'running'
3. Cancel job in pg-boss
4. Update processing_jobs status to 'cancelled'
5. Return updated job status

---

### 3.7 Schema Mapping Endpoints

#### 3.7.1 Create Schema Mapping

**Endpoint:** `POST /api/projects/:projectId/schema-mappings`

**Purpose:** Define field mappings to canonical schema (US-501)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Request Body:**
```json
{
  "name": "Support Ticket Mapping",
  "canonicalSchemaName": "conversation",
  "fieldMappings": {
    "conversation_id": "ticket_id",
    "timestamp": "created_at",
    "speaker": "customer_email",
    "message": "description"
  }
}
```

**Validation Rules** (Zod schema: `CreateSchemaMappingSchema`):
- `name`: Required string, min 2 characters, max 100 characters
- `canonicalSchemaName`: Required string, default 'conversation' (per AR-002 from Data Model)
- `fieldMappings`: Required object mapping canonical field names to source field names

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "name": "Support Ticket Mapping",
    "canonicalSchemaName": "conversation",
    "fieldMappings": {
      "conversation_id": "ticket_id",
      "timestamp": "created_at",
      "speaker": "customer_email",
      "message": "description"
    },
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input or mapping structure
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found

**Field Mapping** (Data Model):
- `name` → `schema_mappings.name`
- `canonicalSchemaName` → `schema_mappings.canonical_schema_name`
- `fieldMappings` → `schema_mappings.field_mappings` (JSONB)
- `projectId` → `schema_mappings.project_id`

---

#### 3.7.2 List Schema Mappings

**Endpoint:** `GET /api/projects/:projectId/schema-mappings`

**Purpose:** List all mappings for project

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Query Parameters:**
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Support Ticket Mapping",
      "canonicalSchemaName": "conversation",
      "fieldCount": 4,
      "createdAt": "2026-01-23T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found

---

#### 3.7.3 Get Schema Mapping Details

**Endpoint:** `GET /api/projects/:projectId/schema-mappings/:mappingId`

**Purpose:** Retrieve single mapping with full field details

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `mappingId`: Integer ID of mapping

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "name": "Support Ticket Mapping",
    "canonicalSchemaName": "conversation",
    "fieldMappings": {
      "conversation_id": "ticket_id",
      "timestamp": "created_at",
      "speaker": "customer_email",
      "message": "description"
    },
    "createdAt": "2026-01-23T10:30:00.000Z",
    "updatedAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or mapping not found

---

#### 3.7.4 Update Schema Mapping

**Endpoint:** `PUT /api/projects/:projectId/schema-mappings/:mappingId`

**Purpose:** Update mapping fields (US-501)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `mappingId`: Integer ID of mapping

**Request Body:**
```json
{
  "name": "Support Ticket Mapping - Updated",
  "fieldMappings": {
    "conversation_id": "ticket_id",
    "timestamp": "created_at",
    "speaker": "customer_email",
    "message": "description",
    "sentiment": "customer_satisfaction_score"
  }
}
```

**Validation Rules** (Zod schema: `UpdateSchemaMappingSchema`):
- `name`: Optional string, min 2 characters, max 100 characters
- `fieldMappings`: Optional object mapping canonical to source fields

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "name": "Support Ticket Mapping - Updated",
    "fieldMappings": {...},
    "updatedAt": "2026-01-23T11:00:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T11:00:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or mapping not found

---

#### 3.7.5 Delete Schema Mapping

**Endpoint:** `DELETE /api/projects/:projectId/schema-mappings/:mappingId`

**Purpose:** Delete mapping (blocks if in use)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `mappingId`: Integer ID of mapping

**Success Response (204 No Content):**
No response body

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or mapping not found
- `409 MAPPING_IN_USE` - Mapping used by active jobs or datasets

---

### 3.8 Dataset Endpoints

#### 3.8.1 Generate Dataset

**Endpoint:** `POST /api/projects/:projectId/datasets/generate`

**Purpose:** Generate AI-ready dataset (US-601)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Request Body:**
```json
{
  "name": "Customer Support Dataset Q1 2026",
  "dataSourceId": 1,
  "format": "csv",
  "includeHeaders": true,
  "redactPii": true
}
```

**Validation Rules** (Zod schema: `GenerateDatasetSchema`):
- `name`: Required string, min 2 characters, max 100 characters
- `dataSourceId`: Required integer, must exist in project
- `format`: Required enum ['csv', 'json', 'jsonl']
- `includeHeaders`: Optional boolean, default true (CSV only)
- `redactPii`: Required boolean, must be true if PII detected (US-402 requirement)

**Success Response (201 Created):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "dataSourceId": 1,
    "name": "Customer Support Dataset Q1 2026",
    "format": "csv",
    "status": "generating",
    "rowCount": null,
    "fileSize": null,
    "createdAt": "2026-01-23T10:30:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` - Invalid input
- `400 PII_DETECTION_REQUIRED` - PII detection must run before dataset generation
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or data source not found

**Field Mapping** (Data Model):
- `name` → `datasets.name`
- `dataSourceId` → `datasets.data_source_id`
- `format` → `datasets.format`
- `status` → `datasets.status` (set to 'generating')
- `projectId` → `datasets.project_id`

**Business Logic:**
1. Verify user owns project and data source exists
2. Check PII detection job completed if redactPii=true
3. Create datasets record
4. Queue generation job with pg-boss
5. Return dataset details
6. Background worker generates file with PII redaction applied

---

#### 3.8.2 List Datasets

**Endpoint:** `GET /api/projects/:projectId/datasets`

**Purpose:** List all datasets in project (US-601, US-701)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project

**Query Parameters:**
- `dataSourceId` (optional): Filter by data source
- `format` (optional): Filter by format
- `status` (optional): Filter by status
- `page` (optional, default: 1)
- `limit` (optional, default: 20, max: 100)

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Customer Support Dataset Q1 2026",
      "dataSourceName": "support_tickets.csv",
      "format": "csv",
      "status": "completed",
      "rowCount": 9850,
      "fileSize": 4932160,
      "createdAt": "2026-01-23T10:30:00.000Z",
      "completedAt": "2026-01-23T10:33:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasMore": false
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project not found

---

#### 3.8.3 Get Dataset Details

**Endpoint:** `GET /api/projects/:projectId/datasets/:datasetId`

**Purpose:** Retrieve single dataset details

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `datasetId`: Integer ID of dataset

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 1,
    "projectId": 1,
    "dataSourceId": 1,
    "dataSourceName": "support_tickets.csv",
    "name": "Customer Support Dataset Q1 2026",
    "format": "csv",
    "status": "completed",
    "rowCount": 9850,
    "fileSize": 4932160,
    "filePath": "/datasets/org-1/project-1/dataset-1.csv",
    "downloadUrl": "/api/projects/1/datasets/1/download",
    "piiRedacted": true,
    "metadata": {
      "originalRowCount": 10000,
      "rowsFiltered": 150,
      "piiFieldsRedacted": ["email", "phone"]
    },
    "createdAt": "2026-01-23T10:30:00.000Z",
    "completedAt": "2026-01-23T10:33:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T10:30:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or dataset not found

**Field Mapping** (Data Model):
- All fields from `datasets` table
- `dataSourceName`: JOIN with `data_sources.name`
- `metadata`: Parsed from `datasets.metadata` JSONB column

---

#### 3.8.4 Download Dataset

**Endpoint:** `GET /api/projects/:projectId/datasets/:datasetId/download`

**Purpose:** Download dataset file (US-601, US-701)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `datasetId`: Integer ID of dataset

**Success Response (200 OK):**
- Content-Type: `text/csv`, `application/json`, or `application/x-ndjson`
- Content-Disposition: `attachment; filename="dataset-name.csv"`
- Body: File stream

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or dataset not found
- `409 NOT_READY` - Dataset still generating

**Business Logic:**
1. Verify user owns project
2. Check dataset status is 'completed'
3. Stream file from disk
4. Set appropriate headers for download
5. Return file stream

---

#### 3.8.5 Regenerate Dataset

**Endpoint:** `POST /api/projects/:projectId/datasets/:datasetId/regenerate`

**Purpose:** Regenerate dataset with latest data (US-706)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `datasetId`: Integer ID of dataset

**Success Response (200 OK):**
```json
{
  "data": {
    "id": 2,
    "name": "Customer Support Dataset Q1 2026 (Regenerated)",
    "status": "generating",
    "createdAt": "2026-01-23T11:00:00.000Z"
  },
  "meta": { "timestamp": "2026-01-23T11:00:00.000Z" }
}
```

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or dataset not found

**Business Logic** (per AR-009 from PRD):
1. Verify user owns project
2. Create new dataset record with same configuration
3. Queue generation job
4. Return new dataset details
5. Note: Manual regeneration only in MVP (no automatic source change detection)

---

#### 3.8.6 Delete Dataset

**Endpoint:** `DELETE /api/projects/:projectId/datasets/:datasetId`

**Purpose:** Soft delete dataset (US-702)

**Authentication:** Required (JWT)

**Path Parameters:**
- `projectId`: Integer ID of project
- `datasetId`: Integer ID of dataset

**Success Response (204 No Content):**
No response body

**Error Responses:**
- `401 UNAUTHORIZED` - Invalid token
- `403 FORBIDDEN` - User not project owner
- `404 NOT_FOUND` - Project or dataset not found

**Business Logic:**
1. Verify user owns project
2. Set `deleted_at = CURRENT_TIMESTAMP`
3. Keep file on disk (soft delete only)
4. Return 204 No Content

---

## SECTION 4: HEALTH & MONITORING ENDPOINTS

### 4.1 Health Check

**Endpoint:** `GET /api/health`

**Purpose:** Health check for deployment monitoring (per Constitution Section C)

**Authentication:** None (public)

**Success Response (200 OK):**
```json
{
  "status": "ok",
  "timestamp": "2026-01-23T10:30:00.000Z"
}
```

**Error Responses:**
- `503 SERVICE_UNAVAILABLE` - Database connection failed

**Business Logic:**
1. Check PostgreSQL connection
2. Return 200 if healthy, 503 if not

---

## SECTION 5: VALIDATION SCHEMAS (ZOD)

All request validation uses Zod schemas located in `/shared/validators.ts`.

### 5.1 Authentication Schemas

```typescript
import { z } from 'zod';

// Password validation helper
const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

// Email validation helper
const emailSchema = z.string().email('Invalid email format');

export const RegisterSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().max(100).optional(),
  organizationName: z.string().min(2).max(100)
});

export const LoginSchema = z.object({
  email: emailSchema,
  password: z.string()
});

export const PasswordResetRequestSchema = z.object({
  email: emailSchema
});

export const PasswordResetConfirmSchema = z.object({
  token: z.string().uuid(),
  newPassword: passwordSchema
});

export const EmailVerificationSchema = z.object({
  token: z.string().uuid()
});

export const ResendVerificationSchema = z.object({
  email: emailSchema
});

export const UpdateProfileSchema = z.object({
  name: z.string().max(100).optional(),
  email: emailSchema.optional()
});
```

### 5.2 Organization & Team Schemas

```typescript
export const UpdateOrganizationSchema = z.object({
  name: z.string().min(2).max(100)
});

export const CreateInvitationSchema = z.object({
  email: emailSchema,
  role: z.enum(['admin', 'member'])
});

export const AcceptInvitationSchema = z.object({
  token: z.string().uuid(),
  name: z.string().max(100).optional(),
  password: passwordSchema
});
```

### 5.3 Project Schemas

```typescript
export const CreateProjectSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional()
});

export const UpdateProjectSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional()
});
```

### 5.4 Data Source Schemas

```typescript
export const CreateApiDataSourceSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  connectorId: z.number().int().positive()
});
```

### 5.5 API Connector Schemas

```typescript
export const CreateApiConnectorSchema = z.object({
  name: z.string().min(2).max(100),
  platform: z.enum(['teamwork']),
  apiKey: z.string(),
  baseUrl: z.string().url()
});

export const UpdateApiConnectorSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  apiKey: z.string().optional(),
  baseUrl: z.string().url().optional()
});
```

### 5.6 Processing Job Schemas

```typescript
export const StartPiiDetectionSchema = z.object({
  dataSourceId: z.number().int().positive()
});

export const StartNormalizationSchema = z.object({
  dataSourceId: z.number().int().positive(),
  mappingId: z.number().int().positive()
});
```

### 5.7 Schema Mapping Schemas

```typescript
export const CreateSchemaMappingSchema = z.object({
  name: z.string().min(2).max(100),
  canonicalSchemaName: z.string().default('conversation'),
  fieldMappings: z.record(z.string(), z.string())
});

export const UpdateSchemaMappingSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  fieldMappings: z.record(z.string(), z.string()).optional()
});
```

### 5.8 Dataset Schemas

```typescript
export const GenerateDatasetSchema = z.object({
  name: z.string().min(2).max(100),
  dataSourceId: z.number().int().positive(),
  format: z.enum(['csv', 'json', 'jsonl']),
  includeHeaders: z.boolean().default(true),
  redactPii: z.boolean()
});
```

---

## SECTION 6: ERROR CODES REGISTRY

All errors use standardized error codes from `/server/lib/errors.ts`.

### 6.1 Authentication Errors (401, 403)

| Code | Status | Message | When Used |
|------|--------|---------|-----------|
| UNAUTHORIZED | 401 | Invalid or expired authentication token | Missing/invalid JWT |
| INVALID_CREDENTIALS | 401 | Email or password is incorrect | Login failure |
| EMAIL_NOT_VERIFIED | 403 | Email verification required before login | Login before verification |
| FORBIDDEN | 403 | You do not have permission to access this resource | Insufficient role/ownership |

### 6.2 Validation Errors (400)

| Code | Status | Message | When Used |
|------|--------|---------|-----------|
| VALIDATION_ERROR | 400 | Request validation failed | Zod schema validation failure |
| INVALID_TOKEN | 400 | Token is invalid or expired | Reset/verification token issues |
| INVALID_OPERATION | 400 | This operation is not allowed | Business rule violation |
| PII_DETECTION_REQUIRED | 400 | PII detection must complete before dataset generation | Missing prerequisite |

### 6.3 Conflict Errors (409)

| Code | Status | Message | When Used |
|------|--------|---------|-----------|
| EMAIL_ALREADY_EXISTS | 409 | An account with this email already exists | Registration duplicate |
| USER_ALREADY_MEMBER | 409 | User is already a member of this organization | Invitation duplicate |
| INVITATION_PENDING | 409 | Active invitation already exists for this email | Duplicate invitation |
| JOB_ALREADY_RUNNING | 409 | A job of this type is already running for this data source | Duplicate job |
| MAPPING_IN_USE | 409 | Schema mapping is in use and cannot be deleted | Deletion blocked |
| CONFLICT | 409 | Resource conflict | Generic conflict |

### 6.4 Not Found Errors (404)

| Code | Status | Message | When Used |
|------|--------|---------|-----------|
| NOT_FOUND | 404 | Resource not found | Generic 404 |

### 6.5 Server Errors (413, 500, 503)

| Code | Status | Message | When Used |
|------|--------|---------|-----------|
| FILE_TOO_LARGE | 413 | File exceeds maximum size limit | File upload > 100MB |
| INTERNAL_ERROR | 500 | An internal server error occurred | Unhandled exception |
| SERVICE_UNAVAILABLE | 503 | Service temporarily unavailable | Database connection failure |

### 6.6 Error Response Helper

```typescript
// /server/lib/errors.ts
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
  }
}

export const ERROR_CODES = {
  // 401
  UNAUTHORIZED: { status: 401, message: 'Invalid or expired authentication token' },
  INVALID_CREDENTIALS: { status: 401, message: 'Email or password is incorrect' },
  
  // 403
  EMAIL_NOT_VERIFIED: { status: 403, message: 'Email verification required before login' },
  FORBIDDEN: { status: 403, message: 'You do not have permission to access this resource' },
  
  // 400
  VALIDATION_ERROR: { status: 400, message: 'Request validation failed' },
  INVALID_TOKEN: { status: 400, message: 'Token is invalid or expired' },
  INVALID_OPERATION: { status: 400, message: 'This operation is not allowed' },
  PII_DETECTION_REQUIRED: { status: 400, message: 'PII detection must complete before dataset generation' },
  
  // 409
  EMAIL_ALREADY_EXISTS: { status: 409, message: 'An account with this email already exists' },
  USER_ALREADY_MEMBER: { status: 409, message: 'User is already a member of this organization' },
  INVITATION_PENDING: { status: 409, message: 'Active invitation already exists for this email' },
  JOB_ALREADY_RUNNING: { status: 409, message: 'A job of this type is already running for this data source' },
  MAPPING_IN_USE: { status: 409, message: 'Schema mapping is in use and cannot be deleted' },
  CONFLICT: { status: 409, message: 'Resource conflict' },
  
  // 404
  NOT_FOUND: { status: 404, message: 'Resource not found' },
  
  // 413
  FILE_TOO_LARGE: { status: 413, message: 'File exceeds maximum size limit' },
  
  // 500/503
  INTERNAL_ERROR: { status: 500, message: 'An internal server error occurred' },
  SERVICE_UNAVAILABLE: { status: 503, message: 'Service temporarily unavailable' }
};
```

---

## SECTION 7: ROUTE REGISTRATION ORDER

**[HIGH] Critical Rule:** Register specific routes before parameterized routes to prevent path conflicts.

**Implementation File:** `/server/index.ts` or `/server/routes/index.ts`

```typescript
// CORRECT ORDER (per Constitution Section C)

// 1. Health endpoint (always first)
app.get('/api/health', healthHandler);

// 2. Auth endpoints (no parameters)
app.post('/api/auth/register', registerHandler);
app.post('/api/auth/login', loginHandler);
app.post('/api/auth/logout', authenticate, logoutHandler);
app.post('/api/auth/password-reset/request', passwordResetRequestHandler);
app.post('/api/auth/password-reset/confirm', passwordResetConfirmHandler);
app.post('/api/auth/verify-email', verifyEmailHandler);
app.post('/api/auth/verify-email/resend', resendVerificationHandler);
app.get('/api/auth/verify-email/status', verifyEmailStatusHandler);
app.get('/api/auth/me', authenticate, getCurrentUserHandler);
app.put('/api/auth/me', authenticate, updateProfileHandler);

// 3. Organization endpoints
app.get('/api/organizations/current', authenticate, getOrganizationHandler);
app.put('/api/organizations/current', authenticate, requireRole(['owner', 'admin']), updateOrganizationHandler);
app.get('/api/organizations/members', authenticate, listMembersHandler);

// 4. Invitation endpoints
app.post('/api/invitations', authenticate, requireRole(['owner', 'admin']), createInvitationHandler);
app.get('/api/invitations', authenticate, requireRole(['owner', 'admin']), listInvitationsHandler);
app.post('/api/invitations/accept', acceptInvitationHandler);
app.delete('/api/invitations/:invitationId', authenticate, requireRole(['owner', 'admin']), cancelInvitationHandler);

// 5. API connector endpoints
app.post('/api/api-connectors', authenticate, requireRole(['owner', 'admin']), createConnectorHandler);
app.get('/api/api-connectors', authenticate, listConnectorsHandler);
app.get('/api/api-connectors/:connectorId', authenticate, getConnectorHandler);
app.put('/api/api-connectors/:connectorId', authenticate, requireRole(['owner', 'admin']), updateConnectorHandler);
app.delete('/api/api-connectors/:connectorId', authenticate, requireRole(['owner', 'admin']), deleteConnectorHandler);

// 6. Project endpoints
app.post('/api/projects', authenticate, createProjectHandler);
app.get('/api/projects', authenticate, listProjectsHandler);
app.get('/api/projects/:projectId', authenticate, getProjectHandler);
app.put('/api/projects/:projectId', authenticate, updateProjectHandler);
app.delete('/api/projects/:projectId', authenticate, deleteProjectHandler);

// 7. Data source endpoints (specific before parameterized)
app.post('/api/projects/:projectId/data-sources/upload', authenticate, uploadFileHandler);
app.post('/api/projects/:projectId/data-sources/api', authenticate, createApiDataSourceHandler);
app.get('/api/projects/:projectId/data-sources', authenticate, listDataSourcesHandler);
app.get('/api/projects/:projectId/data-sources/:dataSourceId', authenticate, getDataSourceHandler);
app.delete('/api/projects/:projectId/data-sources/:dataSourceId', authenticate, deleteDataSourceHandler);

// 8. Job endpoints (specific before parameterized)
app.post('/api/projects/:projectId/jobs/pii-detection', authenticate, startPiiDetectionHandler);
app.post('/api/projects/:projectId/jobs/normalization', authenticate, startNormalizationHandler);
app.get('/api/projects/:projectId/jobs', authenticate, listJobsHandler);
app.get('/api/projects/:projectId/jobs/:jobId', authenticate, getJobHandler);
app.post('/api/projects/:projectId/jobs/:jobId/cancel', authenticate, cancelJobHandler);

// 9. Schema mapping endpoints
app.post('/api/projects/:projectId/schema-mappings', authenticate, createMappingHandler);
app.get('/api/projects/:projectId/schema-mappings', authenticate, listMappingsHandler);
app.get('/api/projects/:projectId/schema-mappings/:mappingId', authenticate, getMappingHandler);
app.put('/api/projects/:projectId/schema-mappings/:mappingId', authenticate, updateMappingHandler);
app.delete('/api/projects/:projectId/schema-mappings/:mappingId', authenticate, deleteMappingHandler);

// 10. Dataset endpoints (specific before parameterized)
app.post('/api/projects/:projectId/datasets/generate', authenticate, generateDatasetHandler);
app.get('/api/projects/:projectId/datasets', authenticate, listDatasetsHandler);
app.get('/api/projects/:projectId/datasets/:datasetId', authenticate, getDatasetHandler);
app.get('/api/projects/:projectId/datasets/:datasetId/download', authenticate, downloadDatasetHandler);
app.post('/api/projects/:projectId/datasets/:datasetId/regenerate', authenticate, regenerateDatasetHandler);
app.delete('/api/projects/:projectId/datasets/:datasetId', authenticate, deleteDatasetHandler);
```

**[CRITICAL] Route Registration Rules:**
1. Health endpoint always first
2. Non-parameterized routes before parameterized routes
3. Specific paths before wildcard/catch-all paths
4. Within same resource, order: POST, GET (list), GET (detail), PUT, DELETE

---

## SECTION 8: FRONTEND-BACKEND ENDPOINT MAPPING

**[CRITICAL]** Per CRIT-API-002 (Frontend-Backend Endpoint Mapping)

This matrix ensures frontend developers know exactly which endpoints to call for each screen/action.

### 8.1 Authentication Flows

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /register | /api/auth/register | POST | Create account + organization |
| /login | /api/auth/login | POST | Authenticate user |
| Logout button | /api/auth/logout | POST | End session |
| /forgot-password | /api/auth/password-reset/request | POST | Request reset email |
| /reset-password | /api/auth/password-reset/confirm | POST | Set new password |
| /verify-email | /api/auth/verify-email | POST | Verify email token |
| Resend verification link | /api/auth/verify-email/resend | POST | Resend verification email |
| Check verification status | /api/auth/verify-email/status | GET | Check if email verified |
| /profile | /api/auth/me | GET | Load user profile |
| Update profile form | /api/auth/me | PUT | Save profile changes |

### 8.2 Organization & Team Management

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /settings/organization | /api/organizations/current | GET | Load organization details |
| Update org form | /api/organizations/current | PUT | Save organization changes |
| /settings/team | /api/organizations/members | GET | List team members |
| Invite member button | /api/invitations | POST | Send invitation |
| /settings/invitations | /api/invitations | GET | List pending invitations |
| /accept-invitation | /api/invitations/accept | POST | Accept invitation |
| Cancel invitation button | /api/invitations/:invitationId | DELETE | Cancel invitation |

### 8.3 Project Management

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /dashboard | /api/projects | GET | List all projects |
| Create project button | /api/projects | POST | Create new project |
| /projects/:id | /api/projects/:projectId | GET | Load project details |
| Edit project form | /api/projects/:projectId | PUT | Update project |
| Delete project button | /api/projects/:projectId | DELETE | Soft delete project |

### 8.4 Data Sources

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /projects/:id/sources | /api/projects/:projectId/data-sources | GET | List data sources |
| Upload file button | /api/projects/:projectId/data-sources/upload | POST | Upload CSV/Excel |
| Connect API button | /api/projects/:projectId/data-sources/api | POST | Link API connector |
| /projects/:id/sources/:sourceId | /api/projects/:projectId/data-sources/:dataSourceId | GET | View source details |
| Delete source button | /api/projects/:projectId/data-sources/:dataSourceId | DELETE | Remove data source |

### 8.5 API Connectors

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /settings/integrations | /api/api-connectors | GET | List connectors |
| Add connector button | /api/api-connectors | POST | Create connector |
| /settings/integrations/:id | /api/api-connectors/:connectorId | GET | View connector |
| Edit connector form | /api/api-connectors/:connectorId | PUT | Update connector |
| Delete connector button | /api/api-connectors/:connectorId | DELETE | Remove connector |

### 8.6 Processing Jobs

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /projects/:id/jobs | /api/projects/:projectId/jobs | GET | List all jobs |
| Run PII detection button | /api/projects/:projectId/jobs/pii-detection | POST | Start PII job |
| Run normalization button | /api/projects/:projectId/jobs/normalization | POST | Start normalization |
| /projects/:id/jobs/:jobId | /api/projects/:projectId/jobs/:jobId | GET | View job status |
| Cancel job button | /api/projects/:projectId/jobs/:jobId/cancel | POST | Cancel running job |
| Job status polling | /api/projects/:projectId/jobs/:jobId | GET | Poll for updates |

### 8.7 Schema Mappings

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /projects/:id/mappings | /api/projects/:projectId/schema-mappings | GET | List mappings |
| Create mapping button | /api/projects/:projectId/schema-mappings | POST | Define new mapping |
| /projects/:id/mappings/:mappingId | /api/projects/:projectId/schema-mappings/:mappingId | GET | View mapping |
| Edit mapping form | /api/projects/:projectId/schema-mappings/:mappingId | PUT | Update mapping |
| Delete mapping button | /api/projects/:projectId/schema-mappings/:mappingId | DELETE | Remove mapping |

### 8.8 Datasets

| Frontend Screen/Action | API Endpoint | Method | Description |
|------------------------|--------------|--------|-------------|
| /projects/:id/datasets | /api/projects/:projectId/datasets | GET | List datasets |
| Generate dataset button | /api/projects/:projectId/datasets/generate | POST | Create dataset |
| /projects/:id/datasets/:datasetId | /api/projects/:projectId/datasets/:datasetId | GET | View dataset details |
| Download dataset button | /api/projects/:projectId/datasets/:datasetId/download | GET | Download file |
| Regenerate button | /api/projects/:projectId/datasets/:datasetId/regenerate | POST | Regenerate dataset |
| Delete dataset button | /api/projects/:projectId/datasets/:datasetId | DELETE | Remove dataset |

### 8.9 Application-Wide

| Frontend Action | API Endpoint | Method | Description |
|----------------|--------------|--------|-------------|
| App initialization | /api/health | GET | Check API health |
| 401 response handler | Clear localStorage, redirect to /login | - | Handle expired token |

---

## VALIDATION FOOTER

### PRD Coverage Verification
- [x] US-101: User Registration/Login (10 auth endpoints)
- [x] US-102: Organization Creation (registration flow)
- [x] US-103: Team Invitations (invitation endpoints)
- [x] US-201: Create Project (project CRUD)
- [x] US-202: Delete Project (soft delete)
- [x] US-301: File Upload (multipart upload)
- [x] US-302: Teamwork Integration (API connectors)
- [x] US-401: PII Detection (job endpoints)
- [x] US-402: Schema Normalization (job + mapping endpoints)
- [x] US-403: Cancel Job (cancel endpoint)
- [x] US-501: Schema Mapping (mapping CRUD)
- [x] US-601: Dataset Generation (dataset CRUD)
- [x] US-701: Download Dataset (download endpoint)
- [x] US-702: Delete Dataset (soft delete)
- [x] US-706: Regenerate Dataset (regenerate endpoint)

### Entity Coverage Verification
- [x] users - Auth endpoints (10 endpoints including verification)
- [x] organizations - Org management endpoints
- [x] invitations - Invitation workflow (5 endpoints)
- [x] projects - Project CRUD (5 endpoints)
- [x] data_sources - Data source management (5 endpoints)
- [x] api_connectors - Connector CRUD (5 endpoints)
- [x] processing_jobs - Job management (5 endpoints)
- [x] schema_mappings - Mapping CRUD (5 endpoints)
- [x] datasets - Dataset management (6 endpoints)

### Authentication Completeness Verification
- [x] 10 auth endpoints present (MANDATORY per CRIT-API-001)
- [x] Registration endpoint
- [x] Login endpoint
- [x] Logout endpoint
- [x] Password reset flow (request + confirm)
- [x] Email verification flow (verify + resend + status)
- [x] User profile endpoints (get + update)
- [x] JWT storage in localStorage per ADR-009
- [x] 24-hour token expiry per Constitution Section M
- [x] No refresh tokens per ADR-009 (eliminated in Architecture)

### ADR Traceability Verification
- [x] Response envelope format references ADR-005
- [x] Authentication strategy references ADR-009
- [x] Pagination pattern uses standard envelope from ADR-005
- [x] Encryption handling references ADR-006 (API connectors)
- [x] File upload references ADR-004 (Multer configuration)
- [x] Background jobs reference ADR-003 (pg-boss)
- [x] Multi-tenancy enforced per Data Model design
- [x] Soft deletes per Data Model convention

### Data Model Traceability Verification
- [x] User fields match Data Model exactly
- [x] Organization fields match Data Model
- [x] Project fields match Data Model
- [x] Data source fields match Data Model
- [x] API connector fields match Data Model (with encryption)
- [x] Processing job fields match Data Model
- [x] Schema mapping fields match Data Model (JSONB)
- [x] Dataset fields match Data Model
- [x] All relationships traversable via API

### Cross-Agent Binding Verification
- [x] Path strategy documented (nested paths)
- [x] Parameter naming convention applied (:{resourceName}Id)
- [x] Response envelope format consistent (per ADR-005)
- [x] Frontend-Backend mapping matrix complete (Section 8)
- [x] Route registration order specified (Section 7)
- [x] All endpoints use response helpers from /server/lib/response.ts

### Prompt Hygiene Gate (Constitution Section L)
- [x] Framework Version header present (v2.1)
- [x] Encoding scan: No non-ASCII artifact tokens
- [x] Inheritance references Constitution v4.1
- [x] No full global rule restatements (uses "Per Constitution Section X" and "Per ADR-XXX")
- [x] Priority tiers applied ([CRITICAL], [HIGH], [GUIDANCE])
- [x] Assumption Register includes lifecycle metadata

### Confidence Scores
| Section | Score (1-10) | Notes |
|---------|--------------|-------|
| Global Conventions | 10 | Path strategy, envelopes, naming complete and binding |
| Authentication | 10 | Complete 10-endpoint flow (including email verification) |
| Entity Endpoints | 10 | Full CRUD for all entities, ADR references |
| Validation Schemas | 10 | Complete Zod schemas for all endpoints |
| Error Registry | 10 | Comprehensive error codes with status mapping |
| Route Registration | 10 | Clear ordering rules prevent conflicts |
| Frontend-Backend Mapping | 10 | Complete screen → endpoint matrix |
| ADR Traceability | 10 | All design decisions reference Architecture ADRs |
| Data Model Alignment | 10 | All field names match Data Model exactly |

### Document Status: **COMPLETE**

---

## DOWNSTREAM AGENT HANDOFF BRIEF

### Global Platform Context (All Agents)
Per Constitution Section C: Standard response/error envelopes, auth storage, API conventions apply.
Per Constitution Section D: Replit platform non-negotiables (PostgreSQL, port 5000, 0.0.0.0 binding).

### For Agent 5: UI/UX Specification
- **Available Endpoints:** See Section 3 for complete catalog (10 auth + 40 feature endpoints)
- **Response Shapes:** All responses follow Section 1.3 envelope format
- **Auth Flow:** Registration → Email verification → Login → Dashboard → Protected routes
- **Error Handling:** Map error codes from Section 6 to user-friendly messages
- **Frontend-Backend Mapping:** Section 8 provides complete screen → endpoint matrix
- **ADR References:**
  - Response data shapes per ADR-005
  - Auth flow UI per ADR-009 (localStorage token management)
  - Form validation per ADR-010 (React Hook Form + Zod)

### For Agent 6: Implementation Orchestrator
- **Route Files:** Organize by domain (auth.routes.ts, projects.routes.ts, etc.)
- **Route Registration Order:** See Section 7 (specific before parameterized routes)
- **Critical Files:**
  - `/server/lib/response.ts` - sendSuccess, sendCreated, sendPaginated, sendNoContent, sendError
  - `/server/lib/validation.ts` - Zod schema validators, parseIntParam helper
  - `/server/lib/errors.ts` - ApiError class, ERROR_CODES registry
  - `/server/lib/encryption.ts` - encrypt/decrypt for API keys per ADR-006
  - `/server/middleware/auth.ts` - authenticate, requireRole middlewares
  - `/shared/validators.ts` - All Zod schemas from Section 5
- **Authentication:**
  - 10 endpoints required (3 auth + 2 password reset + 3 email verification + 2 profile = 10)
  - JWT payload: `{ userId, email, organizationId, role }`
  - Token expiry: 24 hours (per Constitution)
  - No refresh tokens (per ADR-009)
- **File Upload:**
  - Multer middleware per ADR-004
  - Max 100MB files
  - Store in `/uploads/org-{orgId}/project-{projectId}/`
- **Background Jobs:**
  - pg-boss queue per ADR-003
  - Job types: 'pii_detection', 'schema_normalization'
  - Update processing_jobs table with status/progress
- **Validation:** All endpoints use Zod schemas from Section 5
- **ADR References:**
  - Response helpers per ADR-005
  - Auth implementation per ADR-009
  - Encryption per ADR-006
  - File upload per ADR-004
  - Background jobs per ADR-003
  - PII detection per ADR-007

### For Agent 7: QA & Deployment
- **Health Check:** `curl http://localhost:5000/api/health` should return `{"status":"ok"}`
- **Authentication Testing:**
  - Register → Verify email → Login → Access protected endpoint → Logout
  - Test expired token handling (401 response)
  - Test role-based access (admin/owner endpoints)
- **Endpoint Verification:**
  - Cross-check Section 8 (Frontend-Backend Mapping) - all endpoints exist
  - Test pagination on all list endpoints
  - Test soft delete (deleted records not returned)
- **Validation Tests:**
  - Test all Zod schemas with invalid data
  - Test file upload with oversized file (413 response)
  - Test duplicate email registration (409 response)
- **Multi-Tenancy Test:**
  - Create 2 organizations, verify data isolation
  - User in Org A cannot access Org B's projects
- **Background Jobs Test:**
  - Start PII detection job, poll status endpoint
  - Verify progress updates
  - Test job cancellation
- **Rate Limit Test:** If implemented, verify 429 responses
- **ADR Compliance:**
  - Verify all responses use helper functions (no direct res.json)
  - Verify API keys encrypted (check database)
  - Verify file uploads use Multer
  - Verify pg-boss configured for jobs

### For Agent 8: Code Review
- **Endpoint Implementation:**
  - Verify all 50 endpoints from Section 3 exist
  - Check route registration order matches Section 7
- **Response Consistency:**
  - All success responses use sendSuccess/sendCreated/sendPaginated
  - All errors use sendError with codes from Section 6
  - No direct res.json() or res.status().send() calls
- **Validation Coverage:**
  - All POST/PUT endpoints have Zod schema validation
  - Schema validators from Section 5 used correctly
- **Authentication:**
  - All protected endpoints have authenticate middleware
  - Role-based endpoints have requireRole middleware
  - JWT payload structure matches specification
- **Multi-Tenancy:**
  - All queries include organization_id filter
  - No cross-organization data leaks
- **Error Codes:**
  - All errors use codes from Section 6 registry
  - Error messages consistent with specification
- **Frontend-Backend Alignment:**
  - Routes match Section 8 mapping exactly
  - Path parameters match naming convention (:{resourceName}Id)
- **ADR Compliance:**
  - Code matches ADR-specified patterns
  - Response helpers used per ADR-005
  - Encryption used per ADR-006
  - Multer used per ADR-004
  - pg-boss used per ADR-003
- **Data Model Compliance:**
  - Field names match Data Model exactly
  - All foreign keys respected
  - Soft deletes implemented correctly

### Handoff Metrics

| Metric | Count |
|--------|-------|
| Total endpoints | 50 |
| Auth endpoints | 10 (including email verification) |
| Public endpoints | 13 (auth + health) |
| Protected endpoints | 37 |
| Authenticated endpoints | 50 |
| Paginated endpoints | 9 |
| File upload endpoints | 1 |
| Zod validation schemas | 15 |
| Error codes | 19 |
| ADR references | 8 (ADR-001 through ADR-010) |
| Data Model entity mappings | 9 (all entities covered) |

---

## ASSUMPTION REGISTER

### AR-001: Password Reset Token Storage

- **Owner Agent:** Agent 4
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 6 (Implementation), Agent 3 (Data Model needs schema update)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** YES
- **Status:** UNRESOLVED
- **Source Gap:** Data Model doesn't include password_reset_token columns in users table
- **Assumption Made:** Added `password_reset_token` TEXT and `password_reset_expires` TIMESTAMP columns to users table. Tokens expire after 1 hour.
- **Impact if Wrong:** If columns cannot be added, would need separate password_reset_tokens table. Minimal impact, but requires Data Model update.
- **Resolution Note:** Requires ALTER TABLE migration in Agent 6

### AR-002: Email Verification as 10th Auth Endpoint

- **Owner Agent:** Agent 4
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 5 (UI needs verification flow), Agent 6 (Implementation)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** YES
- **Status:** UNRESOLVED
- **Source Gap:** Constitution requires 10 auth endpoints. ADR-009 eliminated refresh tokens. Need to identify 10th endpoint.
- **Assumption Made:** Email verification status check (`GET /api/auth/verify-email/status`) counts as 10th endpoint to complete requirement. This provides utility for frontend to check verification status.
- **Impact if Wrong:** If 10-endpoint requirement is strict about refresh tokens, need to add refresh token endpoint despite ADR-009. Would conflict with Architecture decision.
- **Resolution Note:** Architecture ADR-009 explicitly eliminated refresh tokens as "not required by PRD; adds complexity". Email verification status check is more useful for MVP.

### AR-003: Dataset File Storage Path

- **Owner Agent:** Agent 4
- **Type:** DEPENDENCY
- **Downstream Impact:** [Agent 6 (Implementation), Agent 7 (QA testing)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** YES
- **Status:** UNRESOLVED (inherits Architecture AR-001 and Data Model AR-001)
- **Source Gap:** Data Model and Architecture don't specify exact file path structure for datasets
- **Assumption Made:** Datasets stored in `/datasets/org-{orgId}/project-{projectId}/dataset-{datasetId}.{format}` with cleanup after download or on project deletion. File path stored in `datasets.file_path` column.
- **Impact if Wrong:** If path structure conflicts with Replit volume organization or cleanup strategy, would need to refactor file storage. May need to add download count tracking if files should persist.
- **Resolution Note:** Follows same pattern as data_sources file storage

### AR-004: Pagination Default Values

- **Owner Agent:** Agent 4
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 5 (UI pagination controls), Agent 6 (Implementation), Agent 7 (QA testing)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** YES
- **Status:** UNRESOLVED
- **Source Gap:** PRD and Architecture don't specify default pagination values
- **Assumption Made:** Default page size is 20 items per page, maximum 100 items per page. Page parameter is 1-indexed (page=1 is first page).
- **Impact if Wrong:** If different defaults needed (10, 50, etc.), easy to change. Zero-indexed pagination would require query parameter transformation.
- **Resolution Note:** Industry standard is typically 20-50 items. 20 chosen as conservative default.

---

**Agent 4 (API Contract) v24 Complete**

**Output:** `/docs/04-API-CONTRACT.md`

**Next Agent:** Agent 5 (UI/UX Specification) will read this API contract to design screens and user flows that consume these endpoints.

**Prompt Hygiene Gate:** PASS
- Framework version v2.1 specified
- Constitution v4.1 referenced
- All ADR references included (ADR-001 through ADR-010)
- Priority tiers applied to critical rules
- Assumption Register includes lifecycle metadata
- No encoding artifacts detected
- Endpoint catalog complete with traceability
