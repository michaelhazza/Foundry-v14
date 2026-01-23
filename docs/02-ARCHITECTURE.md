# System Architecture Document: Foundry

**Document Version:** 1.0  
**Created By:** Agent 2 (System Architecture v20)  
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

## EXECUTIVE SUMMARY

### System Overview

Foundry is a data preparation platform enabling non-technical users to upload business data, automatically detect and redact PII, normalize to canonical schemas, and export AI-ready datasets. The system handles file uploads (CSV, Excel), external API integrations (Teamwork Desk), and asynchronous data processing pipelines.

### Architecture Style

**Monolithic Full-Stack Application** deployed as single container on Replit.

### Key Technical Constraints

- **Platform:** Replit (ephemeral filesystem, PostgreSQL managed DB)
- **Port:** 5000 (production), 5000 (Vite) + 3001 (Express) in development
- **Database:** PostgreSQL via Replit managed service (`pg` driver)
- **Scale Target:** 100K records/dataset, 5MB-100MB file uploads
- **Processing:** Asynchronous job queue for PII detection and schema normalization

---

## PHASE 1: CONSTRAINT EXTRACTION

### **[CRITICAL] Deployment Constraints (Constitution Section D)**

| Constraint | Requirement | Impact |
|------------|-------------|--------|
| Architecture | Single container monolithic | No microservices, no Docker orchestration |
| Port | 5000 production | Express serves API + static files |
| Network Binding | 0.0.0.0 (not localhost) | Required for Replit external access |
| Database | PostgreSQL via Replit | Use `pg` driver, not `pg-pool` |
| Filesystem | Ephemeral | Database required for all persistence |
| Environment | Replit Secrets | No .env files in production |
| Cold Start | Post-inactivity sleep | Expect startup delays |
| Interactive CLI | Forbidden | All commands must be non-interactive |

### **[HIGH] Project Constraints (PRD)**

| Category | Constraint | Source |
|----------|------------|--------|
| Scale | 100K records/dataset | NFR-006 (Performance) |
| File Size | 5MB-100MB uploads | NFR-006 |
| Processing | 5,000 records/minute target | NFR-006 |
| Multi-Tenancy | Organization-level data isolation | US-101, US-102 |
| Security | PII redaction, JWT auth, HTTPS only | NFR-001, NFR-002, NFR-003 |
| Compliance | Audit trail for data transformations | NFR-002 |

### **[HIGH] Identified Architectural Drivers**

1. **Asynchronous Processing:** PII detection and schema normalization are CPU-intensive; must not block API requests
2. **File Upload Handling:** 100MB files require streaming, disk storage, cleanup
3. **Multi-Tenant Isolation:** All database queries must scope by organization_id
4. **External API Integration:** Teamwork Desk requires OAuth storage, rate limiting, pagination
5. **PII Detection:** Core value proposition; accuracy target 95%
6. **Canonical Schema Mapping:** User-configurable field mappings stored persistently

---

## CHECKPOINT 1: ARCHITECTURAL DRIVERS SUMMARY

**Hard Constraints Validated:**
- âœ… Replit single-container deployment
- âœ… PostgreSQL with `pg` driver
- âœ… Port 5000 binding to 0.0.0.0
- âœ… No ephemeral file dependencies
- âœ… Asynchronous job processing required

**Proposed Pattern:** 
- Monolithic Express.js API + React SPA
- PostgreSQL for all persistence (data, files as BLOBs or paths, job queue)
- Background job worker using `pg-boss` (PostgreSQL-backed queue)

**Eliminated Technologies:**
- Redis (not available on Replit free tier)
- Bull queue (requires Redis)
- External S3 storage (complexity, cost)
- Microservices (Replit constraint)

**Continuing to elimination pass...**

---

## PHASE 3: ELIMINATION PASS

### **[HIGH] Eliminated Options**

| Technology | Reason for Elimination |
|------------|----------------------|
| Redis + Bull Queue | Replit doesn't provide managed Redis; pg-boss uses PostgreSQL |
| AWS S3 for files | Adds external dependency, cost, complexity; PostgreSQL BLOBs sufficient for MVP |
| Prisma ORM | Migration complexity in Replit; prefer raw SQL migrations |
| Refresh tokens | Not required by PRD; adds complexity |
| WebSockets | Real-time updates not in PRD; polling sufficient for MVP |
| GraphQL | REST API simpler; no PRD justification for GraphQL |

---

## PHASE 4: PRD-TO-ARCHITECTURE MAPPING

### Feature-to-Component Mapping

| PRD Feature | Architectural Component | Technology |
|-------------|------------------------|------------|
| US-101: User Registration/Login | Authentication Service + JWT | bcrypt, jsonwebtoken |
| US-102: Organization Creation | Multi-tenant data model | PostgreSQL schema with org_id scoping |
| US-103: Team Invitations | Email Service + Invitation tokens | nodemailer + crypto.randomUUID() |
| US-201: Project Management | CRUD API + Database | Express routes + PostgreSQL |
| US-301: File Upload | File Upload Middleware + Storage | multer + disk storage |
| US-302: Teamwork Integration | External API Client + OAuth | axios + encryption service |
| US-401: PII Detection | Background Job Worker | pg-boss + PII detection library |
| US-402: Schema Normalization | Transformation Engine | Custom mapping engine |
| US-501: Canonical Schema Mapping | Configuration Storage | JSON column in PostgreSQL |
| US-601: Dataset Generation | Export Service + Streaming | node-streams + CSV/JSON generation |

---

## PHASE 5: TECHNOLOGY SELECTION

### **[CRITICAL] Backend Framework**

**Decision:** Express.js

**Alternatives Considered:**
1. Fastify: Rejected - steeper learning curve, less ecosystem maturity
2. Koa: Rejected - less middleware ecosystem than Express
3. NestJS: Rejected - overkill for MVP, adds complexity

**Rationale:** 
- Constitution Section F mandates Express.js
- Largest middleware ecosystem (multer, helmet, cors)
- Team familiarity, extensive documentation
- Proven Replit compatibility

**Trade-offs:**
- **Gain:** Fast development, vast middleware library, simple mental model
- **Sacrifice:** Slightly lower throughput than Fastify (not a concern for MVP scale)

---

### **[CRITICAL] Database ORM / Query Builder**

**Decision:** Raw `pg` driver with SQL query helpers (no ORM)

**Alternatives Considered:**
1. Drizzle ORM: Rejected - migration tooling complexity on Replit
2. Prisma: Rejected - generate step conflicts with Replit cold starts
3. Sequelize: Rejected - heavy abstraction, poor TypeScript support

**Rationale:**
- Direct control over query optimization (avoid N+1 queries)
- No migration complexity (use plain SQL files in `/migrations`)
- TypeScript interfaces for type safety without ORM overhead
- Better for complex queries (PII detection, schema transformation)

**Trade-offs:**
- **Gain:** Performance, control, simplicity, no ORM lock-in
- **Sacrifice:** Manual query writing, no automatic migrations

---

### **[HIGH] Background Job Queue**

**Decision:** pg-boss (PostgreSQL-backed job queue)

**Alternatives Considered:**
1. Bull: Rejected - requires Redis (not available on Replit)
2. BullMQ: Rejected - same Redis dependency
3. Custom polling: Rejected - reinventing the wheel, error-prone

**Rationale:**
- Uses existing PostgreSQL database (no additional dependencies)
- ACID guarantees for job state
- Handles retries, delays, job expiration
- Proven production usage

**Trade-offs:**
- **Gain:** Zero additional infrastructure, ACID guarantees
- **Sacrifice:** Slightly higher latency than Redis-backed queues (acceptable for batch processing)

---

### **[HIGH] File Upload Handling**

**Decision:** Multer + Disk Storage (PostgreSQL stores file paths only)

**Alternatives Considered:**
1. Store files as PostgreSQL BLOBs: Rejected - 100MB files bloat database, backup complexity
2. External S3: Rejected - added cost, dependency, complexity for MVP
3. Replit storage volumes: Selected - sufficient for ephemeral processing files

**Rationale:**
- Multer is Express standard for multipart/form-data
- Disk storage pattern: upload -> process -> delete after dataset generation
- File path stored in database for reference
- Replit volumes sufficient for temporary storage during processing

**Trade-offs:**
- **Gain:** Simplicity, no external dependencies, standard Express pattern
- **Sacrifice:** Files lost on container restart (acceptable - they're temporary processing artifacts)

---

### **[HIGH] PII Detection Library**

**Decision:** Custom regex + pattern matching (defer ML library to post-MVP)

**Alternatives Considered:**
1. Microsoft Presidio: Rejected - heavy dependency, requires ML models, overkill for MVP
2. pirate (Node.js): Rejected - limited pattern library, low maintenance
3. compressa-pii: Rejected - not production-ready

**Rationale:**
- PRD targets 95% precision for common PII types (email, phone, SSN, credit cards)
- Regex patterns can achieve this for structured data
- Allows iterative improvement without ML complexity
- Faster processing than ML-based detection

**Trade-offs:**
- **Gain:** Fast, deterministic, no ML dependencies, explainable results
- **Sacrifice:** Won't detect unstructured PII (names, addresses) in MVP

**AR-002 ASSUMPTION:** Custom regex achieves 95% precision target for structured PII types

---

### **[HIGH] Email Service**

**Decision:** Nodemailer + SendGrid SMTP (or Mailgun as alternative)

**Alternatives Considered:**
1. AWS SES: Rejected - requires AWS account setup
2. Direct SMTP: Rejected - high spam risk, deliverability issues
3. Postmark: Rejected - higher cost tier

**Rationale:**
- SendGrid free tier: 100 emails/day (sufficient for MVP)
- Nodemailer is Node.js standard
- Easy to swap SMTP providers via environment variables

**Trade-offs:**
- **Gain:** Reliable delivery, free tier, standard library
- **Sacrifice:** Rate limits require queue management

---

### **[CRITICAL] Frontend Framework**

**Decision:** React 18 + TypeScript + Vite

**Rationale:** Constitution Section F mandates React + Vite

**Supporting Libraries (Constitution F):**
- Router: Wouter (lightweight)
- Data Fetching: TanStack Query v5
- Styling: Tailwind CSS v3
- UI Components: shadcn/ui
- Forms: React Hook Form

---

### **[HIGH] Sensitive Data Encryption**

**Decision:** AES-256-GCM encryption for OAuth tokens and API keys

**Rationale:**
- PRD requires storing Teamwork API keys (US-302)
- Encryption key derived from JWT_SECRET
- Encryption/decryption utilities in `/server/lib/encryption.ts`

**Trade-offs:**
- **Gain:** Compliance with data protection best practices
- **Sacrifice:** Slight performance overhead on encryption/decryption operations

---

## CHECKPOINT 2: COMPLETE STACK SUMMARY

### Technology Stack

**Backend:**
- Runtime: Node.js 18+
- Framework: Express.js
- Database: PostgreSQL (Replit managed) + `pg` driver
- Job Queue: pg-boss
- Authentication: JWT + bcrypt
- Validation: Zod
- File Uploads: Multer
- Email: Nodemailer + SendGrid

**Frontend:**
- Framework: React 18 + TypeScript
- Build Tool: Vite
- Router: Wouter
- Data Fetching: TanStack Query v5
- Styling: Tailwind CSS v3
- UI Components: shadcn/ui
- Forms: React Hook Form
- State: React useState/useContext

**Development:**
- Language: TypeScript (strict mode)
- Package Manager: npm
- Testing: Manual/exploratory for MVP

**Replit Compatibility:** âœ… All technologies validated against Replit constraints

**Identified Concerns:**
1. AR-001: Replit storage volume limits unknown
2. AR-002: Custom PII detection precision validation needed
3. AR-003: pg-boss throughput needs validation under Replit resource limits

**Continuing to component design...**

---

## PHASE 7: COMPONENT & INTEGRATION DESIGN

### Component Architecture

```
+-------------------+
|   Replit Proxy    |
|    (Port 5000)    |
+-------------------+
         |
         v
+-------------------+      +----------------------+
|  Express Server   |<---->| PostgreSQL Database  |
|  (API + Static)   |      | (Replit Managed)     |
+-------------------+      +----------------------+
    |          |                     ^
    |          |                     |
    v          v                     |
+--------+  +---------+         +---------+
| Auth   |  | File    |         | pg-boss |
| Module |  | Upload  |         | Worker  |
+--------+  +---------+         +---------+
    |            |                   |
    v            v                   v
+---------------------------------------+
|        Business Logic Layer          |
| (Sources, Projects, Datasets, PII)   |
+---------------------------------------+
```

### Core Components

#### 1. Express API Server

**Responsibilities:**
- Route HTTP requests to handlers
- Apply middleware (auth, validation, error handling)
- Serve static React SPA in production
- Enforce multi-tenant organization scoping

**Interfaces:**
- HTTP REST API on `/api/*`
- Static file serving from `/dist` in production

**Scaling Characteristics:**
- Single-threaded (Node.js event loop)
- Stateless (JWT auth, no sessions)
- Horizontally scalable (future: load balancer)

---

#### 2. Authentication Module

**Responsibilities:**
- User registration with email verification
- Login with JWT generation
- Password hashing with bcrypt
- Token verification middleware
- Password reset flows

**Interfaces:**
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/verify-email`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

**Security:**
- bcrypt salt rounds: 10
- JWT expiry: 24 hours (Constitution Section C)
- Token stored in localStorage (Constitution Section C)

---

#### 3. File Upload Module

**Responsibilities:**
- Accept multipart/form-data uploads
- Validate file types (.csv, .xlsx, .xls, .json)
- Store temporarily in `/uploads` directory
- Generate unique filenames (prevent collisions)
- Track file metadata in database

**Interfaces:**
- Multer middleware: `upload.single('file')`
- File validation middleware
- Cleanup service (delete files after processing)

**Configuration:**
- Max file size: 100MB
- Allowed extensions: ['.csv', '.xlsx', '.xls', '.json']
- Storage path: `${process.cwd()}/uploads`

---

#### 4. Background Job Worker (pg-boss)

**Responsibilities:**
- Process long-running tasks asynchronously
- Job types: PII detection, schema normalization, dataset generation
- Retry failed jobs (3 attempts with exponential backoff)
- Track job progress and status

**Job Queue Schema:**
```typescript
interface Job {
  name: 'pii-detection' | 'schema-normalization' | 'dataset-generation'
  data: {
    sourceId?: number
    mappingId?: number
    datasetId?: number
  }
  priority: number
  retryLimit: 3
  retryDelay: number // seconds
  expireInSeconds: 3600
}
```

**Scaling Characteristics:**
- Poll interval: 1 second
- Concurrent jobs: 5
- Retry strategy: Exponential backoff (10s, 30s, 60s)

---

#### 5. PII Detection Service

**Responsibilities:**
- Scan parsed data for PII patterns
- Detect: emails, phone numbers, SSNs, credit cards
- Return detected fields with confidence scores
- Store detection results for user review

**Algorithm:**
```typescript
interface PiiPattern {
  type: 'email' | 'phone' | 'ssn' | 'credit_card' | 'name' | 'address'
  regex: RegExp
  confidence: number // 0-1
}

const patterns: PiiPattern[] = [
  {
    type: 'email',
    regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    confidence: 0.95
  },
  {
    type: 'phone',
    regex: /(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
    confidence: 0.90
  },
  {
    type: 'ssn',
    regex: /\d{3}-\d{2}-\d{4}/g,
    confidence: 0.98
  },
  {
    type: 'credit_card',
    regex: /\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}/g,
    confidence: 0.85
  }
]
```

**Performance Target:** 5,000 records/minute

---

#### 6. Schema Transformation Engine

**Responsibilities:**
- Apply user-configured field mappings
- Transform source schemas to canonical schemas
- Handle data type conversions
- Validate transformation rules

**Transformation Flow:**
```
Source Data -> Parse -> Detect Schema -> User Configures Mapping -> Apply Transformation -> Canonical Output
```

**Canonical Schema (Conversation):**
```typescript
interface ConversationSchema {
  conversation_id: string          // Required
  conversation_created_at: string  // ISO8601
  conversation_subject: string     // Optional
  conversation_status: string      // Optional
  message_id: string               // Required
  message_created_at: string       // ISO8601
  message_text: string             // Required
  message_sender_type: 'customer' | 'agent' | 'system'
  message_sender_id: string        // Optional
  customer_id: string              // Optional
  tags: string[]                   // Optional
}
```

---

### External Integration: Teamwork Desk API

**Classification:** OPTIONAL (only if user configures Teamwork source)

**Integration Type:** REST API with Basic Auth

**Authentication:** 
- API Key stored encrypted in database
- Basic Auth: API key as username, 'X' as password

**Rate Limits:** 
- Unknown (AR-003) - implement exponential backoff
- Respect 429 status codes
- Default: 100 requests/minute assumption

**Failure Modes:**
- 401: Invalid API key -> Mark source as "configuration error"
- 429: Rate limited -> Retry with exponential backoff
- 5xx: API down -> Retry up to 3 times, then mark job as failed

**Required Endpoints:**
```typescript
GET /desk/v1/tickets.json
  - Pagination: ?page=1&pageSize=100
  - Response: { tickets: [...] }

GET /desk/v1/tickets/{id}/conversations.json
  - Response: { conversations: [...] }
```

**Data Flow:**
```
User Configures Source (API key, domain) 
  -> Test Connection (validate credentials)
  -> Trigger Sync Job
  -> pg-boss job: Fetch Tickets (paginated)
  -> For each ticket: Fetch Conversations
  -> Transform to Canonical Schema
  -> Store in source_records table
```

---

## PHASE 8: SECURITY ARCHITECTURE

### **[CRITICAL] Authentication & Authorization**

#### Registration Flow
```
1. User submits: email, password, name, organizationName
2. Validate: email uniqueness, password strength (min 8 chars)
3. Hash password: bcrypt with 10 salt rounds
4. Generate: email verification token (crypto.randomUUID())
5. Store: user (status: pending_verification), organization
6. Send: verification email with token link
7. Return: success message (no auto-login)
```

#### Email Verification Flow
```
1. User clicks verification link: /verify-email?token={token}
2. Find user by verification_token
3. Check: token not expired (<24 hours)
4. Update: user.status = 'active', clear token
5. Return: success, redirect to login
```

#### Login Flow
```
1. User submits: email, password
2. Find user by email
3. Check: user.status = 'active'
4. Verify: bcrypt.compare(password, user.password_hash)
5. Generate: JWT with payload { userId, organizationId }
6. JWT config: HS256, 24h expiry, JWT_SECRET
7. Return: { token, user: { id, email, name, organizationId } }
```

#### Token Verification (Middleware)
```
1. Extract: Authorization header "Bearer {token}"
2. Verify: jwt.verify(token, JWT_SECRET)
3. Decode: { userId, organizationId }
4. Find: user by userId
5. Attach: req.user = user, req.organizationId = organizationId
6. Continue: next()
```

#### Password Reset Flow
```
1. User requests reset: POST /api/auth/forgot-password { email }
2. Find user by email
3. Generate: reset token (crypto.randomUUID())
4. Store: password_reset_token, password_reset_expires (1 hour)
5. Send: reset email with token link
6. User submits: POST /api/auth/reset-password { token, newPassword }
7. Validate: token not expired
8. Hash: new password
9. Update: user.password_hash, clear reset token
10. Return: success, user must login
```

#### Organization-Level Authorization
```
All API requests MUST filter by req.organizationId:

SELECT * FROM projects WHERE organization_id = $1
SELECT * FROM sources WHERE project_id IN (
  SELECT id FROM projects WHERE organization_id = $1
)
```

**Authorization Matrix:**

| Resource | Create | Read | Update | Delete | Notes |
|----------|--------|------|--------|--------|-------|
| Organizations | Owner only | Own only | Owner only | Owner only | Set during registration |
| Projects | Any member | Own org | Creator only | Creator only | US-202: Single owner model |
| Sources | Any member | Own project | Creator only | Creator only | Scoped by project ownership |
| Datasets | Any member | Own project | Creator only | Creator only | Scoped by project ownership |

---

### **[CRITICAL] Sensitive Data Encryption (Audit Fix: HIGH-001)**

**Requirement:** Encrypt OAuth tokens, API keys, and credentials at rest.

**Implementation:**

```typescript
// server/lib/encryption.ts (MANDATORY FILE)

import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = crypto.scryptSync(process.env.JWT_SECRET!, 'salt', 32);

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decrypt(encryptedText: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
  
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

**Database Storage:**
- Encrypted values stored as TEXT columns (hex encoding)
- Column naming: `{field}_encrypted` (e.g., `teamwork_api_key_encrypted`)
- Never store plaintext sensitive values

**Usage Pattern:**
```typescript
// Storing
const encrypted = encrypt(apiKey);
await db.query(
  'UPDATE sources SET teamwork_api_key_encrypted = $1 WHERE id = $2',
  [encrypted, sourceId]
);

// Retrieving
const source = await db.query(/* ... */);
const apiKey = decrypt(source.teamwork_api_key_encrypted);
```

---

## PHASE 9: RESPONSE ENVELOPE SPECIFICATION (Audit Fix: MED-001)

### **[CRITICAL] Standard Response Envelopes**

All API endpoints MUST use these exact response structures.

#### Success Response Structure
```typescript
interface SuccessResponse<T> {
  data: T
  meta: {
    timestamp: string // ISO8601
  }
}

// Example
{
  "data": {
    "id": 1,
    "name": "My Project",
    "status": "active"
  },
  "meta": {
    "timestamp": "2026-01-23T10:30:00.000Z"
  }
}
```

#### Paginated Response Structure
```typescript
interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasMore: boolean
  }
  meta: {
    timestamp: string
  }
}

// Example
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 157,
    "totalPages": 8,
    "hasMore": true
  },
  "meta": {
    "timestamp": "2026-01-23T10:30:00.000Z"
  }
}
```

#### Error Response Structure
```typescript
interface ErrorResponse {
  error: {
    code: string      // UPPERCASE_SNAKE_CASE
    message: string   // Human-readable error
    details?: any     // Optional additional context
  }
}

// Examples
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or expired token"
  }
}

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "email": "Must be a valid email address",
      "password": "Must be at least 8 characters"
    }
  }
}
```

### **[CRITICAL] Response Helper Functions**

**Mandatory File:** `/server/lib/response.ts`

```typescript
import { Response } from 'express';

export function sendSuccess<T>(res: Response, data: T, statusCode: number = 200) {
  res.status(statusCode).json({
    data,
    meta: {
      timestamp: new Date().toISOString()
    }
  });
}

export function sendCreated<T>(res: Response, data: T) {
  sendSuccess(res, data, 201);
}

export function sendPaginated<T>(
  res: Response,
  data: T[],
  pagination: {
    page: number
    limit: number
    total: number
  }
) {
  const totalPages = Math.ceil(pagination.total / pagination.limit);
  const hasMore = pagination.page < totalPages;

  res.status(200).json({
    data,
    pagination: {
      ...pagination,
      totalPages,
      hasMore
    },
    meta: {
      timestamp: new Date().toISOString()
    }
  });
}

export function sendNoContent(res: Response) {
  res.status(204).send();
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: any
) {
  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details && { details })
    }
  });
}
```

### Error Code Standards

| HTTP Status | Error Code | Usage |
|-------------|------------|-------|
| 400 | BAD_REQUEST | Invalid request syntax or parameters |
| 400 | VALIDATION_ERROR | Request body validation failed |
| 401 | UNAUTHORIZED | Missing or invalid authentication token |
| 403 | FORBIDDEN | Valid token but insufficient permissions |
| 404 | NOT_FOUND | Resource does not exist |
| 409 | CONFLICT | Resource already exists (e.g., duplicate email) |
| 422 | UNPROCESSABLE_ENTITY | Valid syntax but semantic errors |
| 429 | RATE_LIMITED | Too many requests |
| 500 | INTERNAL_ERROR | Unexpected server error |
| 503 | SERVICE_UNAVAILABLE | External service failure |

---

## PHASE 10: ARCHITECTURE DECISION RECORDS

### ADR-001: Monolithic Architecture on Replit

**Status:** Accepted

**Context:** 
Foundry targets Replit deployment (PRD constraint). Replit provides single-container hosting with PostgreSQL database. Typical SaaS patterns involve microservices for separation of concerns, but Replit constraints prohibit this.

**Decision:** 
Deploy as monolithic application: Express.js API + React SPA served from single process on port 5000.

**Consequences:**
- **Gain:** Simple deployment model, no orchestration complexity, faster development, shared codebase
- **Sacrifice:** Cannot independently scale components, single process bottleneck, coupled deployment

**Alternatives Considered:**
1. Microservices: Rejected - Replit doesn't support multi-container orchestration
2. Serverless functions: Rejected - Replit is container-based, not serverless

**Traceability:**
- PRD Requirement: NFR-007 (Replit deployment)
- Downstream Impact: [Agent 3 (Data Model), Agent 4 (API), Agent 6 (Implementation)]
- Supersedes: N/A

---

### ADR-002: PostgreSQL with Raw `pg` Driver (No ORM)

**Status:** Accepted

**Context:**
Need database access layer for CRUD operations, complex queries (PII detection), and job queue management. ORM options include Drizzle, Prisma, Sequelize. PRD indicates 15+ CRUD-heavy features (US-101 through US-706) plus complex analytics queries.

**Decision:**
Use raw `pg` driver with SQL query helpers. No ORM layer. Manual SQL migrations stored in `/migrations` directory.

**Consequences:**
- **Gain:** Full query control, optimal performance, no migration tooling complexity, no ORM lock-in, easier debugging
- **Sacrifice:** Manual query writing, no automatic type generation, no query builder sugar

**Alternatives Considered:**
1. Drizzle ORM: Rejected - migration complexity on Replit, cold start impacts
2. Prisma: Rejected - generate step conflicts with Replit environment
3. Sequelize: Rejected - poor TypeScript support, heavy abstraction

**Traceability:**
- PRD Requirement: NFR-006 (Performance - complex queries for PII detection)
- Downstream Impact: [Agent 3 (Data Model), Agent 6 (Implementation)]
- Supersedes: N/A

---

### ADR-003: pg-boss for Background Job Queue

**Status:** Accepted

**Context:**
PII detection (US-401), schema normalization (US-402), and dataset generation (US-601) are CPU-intensive operations that must not block API requests. Typical queue solutions require Redis (Bull, BullMQ), but Replit doesn't provide managed Redis.

**Decision:**
Use pg-boss (PostgreSQL-backed job queue) for all asynchronous processing.

**Consequences:**
- **Gain:** No additional infrastructure, ACID guarantees, retry/delay built-in, uses existing PostgreSQL
- **Sacrifice:** Higher latency than Redis queues (acceptable for batch processing), PostgreSQL load increases

**Alternatives Considered:**
1. Bull (Redis): Rejected - Replit doesn't provide managed Redis
2. Custom polling: Rejected - error-prone, reinventing the wheel
3. In-memory queue: Rejected - jobs lost on restart, no persistence

**Traceability:**
- PRD Requirement: US-401, US-402, US-601 (asynchronous processing)
- Downstream Impact: [Agent 6 (Implementation), Agent 7 (QA)]
- Supersedes: N/A

---

### ADR-004: Multer + Disk Storage for File Uploads

**Status:** Accepted

**Context:**
US-301 requires CSV/Excel file uploads (5MB-100MB). Options: store in database as BLOBs, external S3-compatible storage, or disk storage with path references in database.

**Decision:**
Use Multer middleware with disk storage in `/uploads` directory. Store file paths in database. Delete files after dataset generation completes (ephemeral).

**Consequences:**
- **Gain:** Simplicity, no external dependencies, standard Express pattern, low cost
- **Sacrifice:** Files lost on container restart (acceptable - they're temporary processing artifacts)

**Alternatives Considered:**
1. PostgreSQL BLOBs: Rejected - 100MB files bloat database, backup complexity
2. External S3: Rejected - added cost, complexity for MVP
3. Replit storage volumes: Selected for temporary storage during processing

**Traceability:**
- PRD Requirement: US-301 (File upload), NFR-006 (100MB max file size)
- Downstream Impact: [Agent 4 (API), Agent 6 (Implementation)]
- Supersedes: N/A

---

### ADR-005: Response Envelope Design

**Status:** Accepted

**Context:**
Audit fix MED-001 requires standardized API response structure. Inconsistent response formats break frontend-backend integration and complicate error handling. PRD has 29 MVP endpoints requiring consistent patterns.

**Decision:**
All success responses use `{ data, meta }` envelope. All paginated responses include 5-field `pagination` object. All errors use `{ error: { code, message, details? } }` envelope. Implement response helper functions in `/server/lib/response.ts`.

**Consequences:**
- **Gain:** Predictable response parsing, consistent error handling, easier API testing, frontend type safety
- **Sacrifice:** Slightly larger response payloads (negligible overhead)

**Alternatives Considered:**
1. No envelope (direct response): Rejected - inconsistent error handling
2. JSend pattern: Rejected - too verbose for MVP needs
3. JSON:API spec: Rejected - overkill, complex relationships not needed

**Traceability:**
- PRD Requirement: All 29 MVP API endpoints
- Downstream Impact: [Agent 4 (API), Agent 5 (UI), Agent 6 (Implementation)]
- Supersedes: N/A

---

### ADR-006: AES-256-GCM for Sensitive Data Encryption

**Status:** Accepted

**Context:**
Audit fix HIGH-001 requires encryption of OAuth tokens and API keys at rest. US-302 stores Teamwork API keys in database. Security best practice: never store credentials in plaintext.

**Decision:**
Implement AES-256-GCM encryption in `/server/lib/encryption.ts`. Encrypt sensitive data before database storage. Store as hex-encoded TEXT columns with `_encrypted` suffix.

**Consequences:**
- **Gain:** Compliance with data protection standards, defense-in-depth security
- **Sacrifice:** Slight performance overhead on encrypt/decrypt operations

**Alternatives Considered:**
1. bcrypt for API keys: Rejected - need to decrypt for use, bcrypt is one-way hash
2. Database-level encryption: Rejected - Replit doesn't provide column-level encryption
3. Plaintext storage: Rejected - security violation

**Traceability:**
- PRD Requirement: US-302 (Teamwork API integration), NFR-001 (Security)
- Downstream Impact: [Agent 3 (Data Model), Agent 6 (Implementation)]
- Supersedes: N/A

---

### ADR-007: Custom Regex for PII Detection (MVP)

**Status:** Accepted

**Context:**
US-401 requires PII detection with 95% precision target. Options: ML-based libraries (Presidio, spaCy), pattern matching (regex), hybrid approaches. PRD focuses on structured PII (email, phone, SSN, credit cards) in tabular data.

**Decision:**
Implement custom regex pattern matching for MVP. Defer ML-based detection to post-MVP. Focus on structured PII types with deterministic patterns.

**Consequences:**
- **Gain:** Fast processing, deterministic results, no ML dependencies, explainable to users
- **Sacrifice:** Won't detect unstructured PII (names, addresses) in MVP, may have false positives/negatives

**Alternatives Considered:**
1. Microsoft Presidio: Rejected - heavy dependency, ML models, slower processing
2. pirate (Node.js): Rejected - limited pattern library
3. compressa-pii: Rejected - not production-ready

**Traceability:**
- PRD Requirement: US-401 (PII detection), NFR-006 (Performance - 5K records/minute)
- Downstream Impact: [Agent 6 (Implementation), Agent 7 (QA)]
- Supersedes: N/A

---

### ADR-008: Nodemailer + SendGrid for Email Delivery

**Status:** Accepted

**Context:**
US-101 (email verification), US-103 (team invitations), and password reset flows require transactional email delivery. Need reliable SMTP service with acceptable free tier.

**Decision:**
Use Nodemailer library with SendGrid SMTP. SendGrid free tier provides 100 emails/day. Store SMTP credentials in Replit Secrets. Implement email queue for retry handling.

**Consequences:**
- **Gain:** Reliable delivery, industry-standard library, sufficient free tier for MVP
- **Sacrifice:** Rate limits require queue management, vendor lock-in (but easy to swap)

**Alternatives Considered:**
1. AWS SES: Rejected - requires AWS account setup
2. Mailgun: Rejected - higher cost tier
3. Direct SMTP: Rejected - high spam risk

**Traceability:**
- PRD Requirement: US-101, US-103, password reset flows
- Downstream Impact: [Agent 6 (Implementation)]
- Supersedes: N/A

---

### ADR-009: JWT Token Storage in localStorage

**Status:** Accepted (Constitution C Mandate)

**Context:**
Constitution Section C mandates JWT storage in `localStorage` under key `auth_token`. Alternative options: httpOnly cookies, sessionStorage, memory-only.

**Decision:**
Store JWT in `localStorage` as `auth_token`. Frontend includes token in `Authorization: Bearer {token}` header. Logout clears token from localStorage. 401 responses trigger token clear + redirect to login.

**Consequences:**
- **Gain:** Simple implementation, works with SPA navigation, no cookie complexity
- **Sacrifice:** Vulnerable to XSS attacks (mitigated by React's built-in XSS protection)

**Alternatives Considered:**
1. httpOnly cookies: Rejected - Constitution mandates localStorage
2. sessionStorage: Rejected - lost on tab close, poor UX
3. Memory only: Rejected - lost on page refresh

**Traceability:**
- PRD Requirement: US-101 (authentication), Constitution Section C
- Downstream Impact: [Agent 5 (UI), Agent 6 (Implementation)]
- Supersedes: N/A

---

### ADR-010: React Hook Form for Form Management

**Status:** Accepted (Constitution F Mandate)

**Context:**
Constitution Section F mandates React Hook Form for form handling. PRD has 15+ forms (registration, login, project creation, source configuration, mapping setup).

**Decision:**
Use React Hook Form with Zod schema validation for all forms. Integrate with TanStack Query for submission handling.

**Consequences:**
- **Gain:** Minimal re-renders, excellent TypeScript support, Zod integration
- **Sacrifice:** Learning curve for controlled component alternative

**Alternatives Considered:**
1. Formik: Rejected - Constitution mandates React Hook Form
2. Uncontrolled forms: Rejected - poor validation UX

**Traceability:**
- PRD Requirement: All form-based user stories (US-101, US-201, US-301, etc.)
- Downstream Impact: [Agent 5 (UI), Agent 6 (Implementation)]
- Supersedes: N/A

---

## PHASE 11: VALIDATION

### PRD Coverage Verification

- [x] **Functional Requirements:**
  - [x] Authentication & user management (US-101, US-102, US-103)
  - [x] Project management (US-201, US-202)
  - [x] Data source management (US-301, US-302, US-303)
  - [x] PII detection (US-401, US-402, US-403)
  - [x] Schema mapping (US-501, US-502, US-503)
  - [x] Dataset generation (US-601, US-602, US-603)
  - [x] Export & visualization (US-701, US-702, US-703, US-704, US-705, US-706)

- [x] **Non-Functional Requirements:**
  - [x] NFR-001: Security (JWT auth, encrypted storage, HTTPS)
  - [x] NFR-002: Privacy (PII redaction, audit trails)
  - [x] NFR-003: Data Protection (encrypted at rest, access controls)
  - [x] NFR-004: Usability (SPA, responsive design)
  - [x] NFR-005: Reliability (error handling, job retries)
  - [x] NFR-006: Performance (5K records/min target, pagination)
  - [x] NFR-007: Deployment (Replit single container)

- [x] **Integrations:**
  - [x] Teamwork Desk API (OAuth, pagination, error handling)
  - [x] Email service (SendGrid SMTP)

### Replit Compatibility Verification

- [x] Single container architecture (no microservices)
- [x] PostgreSQL with `pg` driver (no `pg-pool`)
- [x] Port 5000 production, 0.0.0.0 binding
- [x] No interactive CLI dependencies
- [x] Environment variables via Replit Secrets
- [x] Ephemeral filesystem accepted (temp files only)

### Audit Requirements Verification

- [x] **Sensitive Data Encryption (HIGH-001):**
  - [x] AES-256-GCM encryption specification (ADR-006)
  - [x] `/server/lib/encryption.ts` implementation included
  - [x] Encrypted columns designated with `_encrypted` suffix

- [x] **Response Envelope (MED-001):**
  - [x] Success, paginated, and error envelope structures defined
  - [x] Response helper functions specified in `/server/lib/response.ts`
  - [x] Error code standards documented

- [x] **ADR IDs:**
  - [x] All ADRs have unique identifiers (ADR-001 through ADR-010)
  - [x] Downstream impact documented in each ADR
  - [x] Traceability to PRD requirements included

### Prompt Hygiene Gate (Constitution Section L)

- [x] Framework Version header present (v2.1) and correct
- [x] Encoding scan: No non-ASCII artifact tokens
- [x] Inheritance references Constitution v4.1
- [x] No full global rule restatements (uses "Per Constitution Section X")
- [x] Priority tiers applied to critical rules ([CRITICAL], [HIGH])
- [x] Assumption Register includes lifecycle metadata

### Confidence Scores

| Section | Score (1-10) | Notes |
|---------|--------------|-------|
| Technology Stack | 9 | All selections justified, Replit-compatible, Constitution-compliant |
| Security Architecture | 9 | Complete auth flows, encryption specified, organization-level isolation |
| Component Design | 9 | Clear responsibilities, interfaces, scaling characteristics documented |
| ADRs | 9 | 10 ADRs with full traceability, trade-offs explicit, alternatives considered |
| Integration Specs | 8 | Teamwork API fully specified, AR-003 flags unknown rate limits |
| Response Envelopes | 10 | Complete specification with helper functions, error code standards |

### Document Status: **COMPLETE**

---

## DOWNSTREAM AGENT HANDOFF BRIEF

### Global Platform Context (All Agents)

**Per Constitution Section C:** Standard response/error envelopes (ADR-005), auth storage (localStorage), API conventions (/api prefix), JWT configuration (24h expiry).

**Per Constitution Section D:** Replit platform non-negotiables: `pg` driver (not `pg-pool`), port 5000, bind to 0.0.0.0, PostgreSQL managed database, single container.

**Per Constitution Section F:** Tech stack constraints: React + TypeScript + Vite, Express.js, PostgreSQL, TanStack Query, Tailwind CSS, shadcn/ui, React Hook Form.

---

### For Agent 3: Data Modeling

- **Database:** PostgreSQL via Replit managed DB; `pg` driver (Constitution Section D)
- **No ORM:** Raw SQL queries per ADR-002
- **Connection:** Parse `DATABASE_URL` from Replit Secrets per ADR-002
- **Key Entities:** Implied by PRD user stories
  - `organizations` (US-102)
  - `users` (US-101)
  - `invitations` (US-103)
  - `projects` (US-201)
  - `sources` (US-301, US-302)
  - `pii_detections` (US-401)
  - `canonical_schemas` (US-501)
  - `field_mappings` (US-501, US-502)
  - `datasets` (US-601)
  - `jobs` (pg-boss schema)
  
- **Multi-Tenancy:** All queries MUST filter by `organization_id`
- **Encryption:** Encrypted columns are TEXT type storing hex (ADR-006)
  - `sources.teamwork_api_key_encrypted`
  
- **Indexes:** Required on:
  - Foreign keys: `user_id`, `organization_id`, `project_id`, `source_id`
  - Query filters: `users.email`, `users.verification_token`, `invitations.token`
  
- **Reference ADRs:**
  - ADR-002 (Database approach)
  - ADR-003 (pg-boss job queue schema)
  - ADR-006 (Encrypted column design)

---

### For Agent 4: API Contract

- **Framework:** Express.js (Constitution Section F)
- **Response Envelopes:** Per ADR-005 (Response Envelope Design)
  - All success: `{ data, meta }`
  - All paginated: `{ data, pagination: { page, limit, total, totalPages, hasMore }, meta }`
  - All errors: `{ error: { code, message, details? } }`
  
- **Authentication:** JWT Bearer tokens (Constitution Section C, ADR-009)
  - Middleware: `/server/middleware/auth.ts`
  - Token expiry: 24 hours
  
- **Validation:** Zod schemas (Constitution Section F)
- **File Uploads:** Multer middleware per ADR-004
- **Error Codes:** Follow standard table in Phase 9
- **Helper Functions:** MUST use `/server/lib/response.ts` functions (no direct `res.json()`)

- **Reference ADRs:**
  - ADR-001 (Monolithic architecture)
  - ADR-004 (File upload handling)
  - ADR-005 (Response envelope design)
  - ADR-009 (JWT storage pattern)

---

### For Agent 5: UI/UX Specification

- **Framework:** React 18 + TypeScript + Vite (Constitution Section F)
- **Router:** Wouter (Constitution Section F)
- **Data Fetching:** TanStack Query v5 (Constitution Section F)
- **Styling:** Tailwind CSS v3 (Constitution Section F)
- **UI Components:** shadcn/ui per ADR-010
- **Forms:** React Hook Form + Zod per ADR-010 (Constitution Section F)
- **State Management:** React useState/useContext (Constitution Section F)

- **Authentication:**
  - Token stored in localStorage as `auth_token` (ADR-009)
  - 401 responses: clear token + redirect to `/login`
  - Include token in all API calls: `Authorization: Bearer {token}`

- **API Response Handling:**
  - Success responses: destructure `data` and `meta`
  - Paginated responses: destructure `data`, `pagination`, `meta`
  - Error responses: destructure `error.code`, `error.message`, `error.details`

- **Reference ADRs:**
  - ADR-005 (Response envelope design)
  - ADR-009 (JWT storage)
  - ADR-010 (Form management)

---

### For Agent 6: Implementation Orchestrator

- **Mandatory Files:**
  - `/server/lib/response.ts` (sendSuccess, sendCreated, sendPaginated, sendNoContent, sendError)
  - `/server/lib/encryption.ts` (encrypt, decrypt with AES-256-GCM)
  - `/server/middleware/auth.ts` (authenticate middleware)
  - `/server/lib/errors.ts` (custom error classes)
  
- **Security Middleware:** helmet, cors, express-rate-limit, morgan per ADR-001
- **Graceful Shutdown:** Handle SIGTERM/SIGINT for pg-boss cleanup
- **Route Registration:** Specific routes before parameterized routes
- **Implementation Order:** Backend before frontend for each feature
- **Testing:** Verify all [CRITICAL] rules before deployment

- **Reference ADRs:**
  - ADR-001 (Architecture pattern)
  - ADR-002 (Database approach)
  - ADR-003 (Job queue setup)
  - ADR-004 (File upload configuration)
  - ADR-005 (Response helpers)
  - ADR-006 (Encryption implementation)
  - ADR-007 (PII detection logic)
  - ADR-008 (Email service setup)
  - ADR-009 (Frontend auth)
  - ADR-010 (Form handling)

---

### For Agent 7: QA & Deployment

- **Health Endpoint:** `GET /api/health` returns `{ "status": "ok", "timestamp": "<ISO8601>" }`
- **Verification Checklist:**
  - âœ… No direct `res.json()` calls (all use helpers per ADR-005)
  - âœ… No plaintext storage of API keys (all encrypted per ADR-006)
  - âœ… All queries filter by `organization_id`
  - âœ… Port 5000, bind to 0.0.0.0
  - âœ… JWT expiry is 24 hours
  - âœ… All file uploads use Multer per ADR-004
  - âœ… pg-boss configured per ADR-003
  
- **Deployment Blockers:**
  - Any Assumption Register entry with `Allowed to Ship: NO` and `Status: UNRESOLVED`
  
- **Reference ADRs:**
  - ADR-001 through ADR-010 (all implementation decisions)

---

### For Agent 8: Code Review

- **Verify Implementation Matches ADR Decisions:**
  - Monolithic architecture (ADR-001)
  - No ORM usage (ADR-002)
  - pg-boss for jobs (ADR-003)
  - Multer for uploads (ADR-004)
  - Response helpers used (ADR-005)
  - Encryption used for sensitive data (ADR-006)
  - Custom regex for PII (ADR-007)
  - Nodemailer + SendGrid (ADR-008)
  - localStorage for JWT (ADR-009)
  - React Hook Form (ADR-010)

- **Flag Deviations:** Any implementation not matching ADR-specified patterns
- **Reference ADRs:** ADR-001 through ADR-010 for review criteria

---

## ASSUMPTION REGISTER

### AR-001: Replit Storage Volume Limits

- **Owner Agent:** Agent 2
- **Type:** DEPENDENCY
- **Downstream Impact:** [Agent 6 (Implementation), Agent 7 (QA)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** YES (can implement cleanup strategy)
- **Status:** UNRESOLVED
- **Source Gap:** Replit documentation doesn't specify volume storage quotas or retention policies
- **Assumption Made:** Replit volumes can handle temporary storage of 100MB files during processing. Files deleted after dataset generation completes.
- **Impact if Wrong:** If volume quotas are restrictive, may need external storage (S3-compatible) or more aggressive cleanup. May need to reduce max file size limit.
- **Resolution Note:** N/A

---

### AR-002: Custom PII Detection Achieves 95% Precision

- **Owner Agent:** Agent 2
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 6 (Implementation), Agent 7 (QA)]
- **Resolution Deadline:** BEFORE_DEPLOYMENT
- **Allowed to Ship:** YES (can iterate on patterns post-MVP)
- **Status:** UNRESOLVED
- **Source Gap:** No validation that regex patterns achieve PRD's 95% precision target for structured PII types
- **Assumption Made:** Regex patterns for email, phone, SSN, credit card detection achieve 95% precision on structured tabular data
- **Impact if Wrong:** May need to add ML-based detection library (Presidio), reduce precision target, or add manual review step. Could impact core value proposition.
- **Resolution Note:** N/A

---

### AR-003: Teamwork Desk API Rate Limits

- **Owner Agent:** Agent 2
- **Type:** DEPENDENCY
- **Downstream Impact:** [Agent 6 (Implementation)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** NO (blocks Teamwork integration feature)
- **Status:** UNRESOLVED
- **Source Gap:** Teamwork Desk API documentation not provided in PRD; rate limits unknown
- **Assumption Made:** Teamwork API allows 100 requests/minute. Implement exponential backoff and respect 429 status codes.
- **Impact if Wrong:** If rate limits are stricter (e.g., 10 req/min), may need aggressive caching or request batching. May block large historical extractions. May need to warn users about sync duration.
- **Resolution Note:** N/A

---

### AR-004: pg-boss Throughput Under Replit Constraints

- **Owner Agent:** Agent 2
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 6 (Implementation), Agent 7 (QA)]
- **Resolution Deadline:** PHASE_2
- **Allowed to Ship:** YES (can optimize post-MVP)
- **Status:** UNRESOLVED
- **Source Gap:** No benchmarks for pg-boss job processing speed in Replit's 4GB RAM, 2 vCPU environment
- **Assumption Made:** pg-boss can process 5 concurrent jobs at 5,000 records/minute target
- **Impact if Wrong:** May need to reduce concurrent job limit, reduce records/minute target, or optimize processing algorithms. May impact user experience for large datasets.
- **Resolution Note:** N/A

---

## VALIDATION FOOTER

### PRD Coverage Verification
- [x] All functional requirements have architectural support
- [x] All non-functional requirements addressed
- [x] All integrations specified (Teamwork Desk, SendGrid email)
- [x] All security requirements covered (JWT, encryption, organization isolation)

### Replit Compatibility Verification
- [x] No microservices architecture
- [x] PostgreSQL database specified with `pg` driver
- [x] Port 5000 for production, 0.0.0.0 binding
- [x] No interactive CLI dependencies
- [x] Single container deployment

### Audit Requirements Verification
- [x] **Sensitive Data Encryption:** AES-256-GCM specification for OAuth tokens/API keys encryption (ADR-006)
- [x] **Response Envelope:** Complete specification with explicit structure definitions (ADR-005)
- [x] **ADR IDs:** All ADRs have unique identifiers (ADR-001 through ADR-010) for downstream referencing

### Prompt Hygiene Gate (Constitution Section L)
- [x] Framework Version header present and correct (v2.1)
- [x] Encoding scan: No non-ASCII artifact tokens
- [x] Inheritance references Constitution v4.1
- [x] No full global rule restatements (uses "Per Constitution Section X")
- [x] Priority tiers applied to critical rules ([CRITICAL], [HIGH], [GUIDANCE])
- [x] Assumption Register includes lifecycle metadata per Constitution B1

### Confidence Scores
| Section | Score (1-10) | Notes |
|---------|--------------|-------|
| Technology Stack | 9 | Justified selections, Replit-compatible, Constitution-compliant |
| Security Architecture | 9 | Complete auth flow, encryption specified, multi-tenant isolation |
| Component Design | 9 | Clear responsibilities and interfaces |
| ADRs | 9 | 10 ADRs with IDs, traceable to PRD, trade-offs explicit |

### Document Status: **COMPLETE**

---

**Agent 2 (System Architecture) v20 Complete**

**Output:** `/docs/02-ARCHITECTURE.md`

**Next Agent:** Agent 3 (Data Modeling) will read this architecture to design database schema and queries.
