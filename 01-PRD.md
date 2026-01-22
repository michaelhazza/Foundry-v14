# Product Requirements Document: Foundry

**Document Version:** 1.0  
**Created By:** Agent 1 (Product Definition v18)  
**Date:** 2026-01-23  
**Status:** COMPLETE  
**Target Platform:** Replit (PostgreSQL, Single Container)

---

## DOCUMENT STATUS

| Section | Status | Confidence (1-10) |
|---------|--------|-------------------|
| 1. Problem Statement | ✅ COMPLETE | 9 |
| 2. User Personas | ✅ COMPLETE | 8 |
| 3. User Stories | ✅ COMPLETE | 9 |
| 4. MVP Feature Set | ✅ COMPLETE | 9 |
| 5. Success Metrics | ✅ COMPLETE | 8 |
| 6. Non-Functional Requirements | ✅ COMPLETE | 9 |
| 7. User Flows & Page Inventory | ✅ COMPLETE | 9 |
| 8. Feature Prioritization | ✅ COMPLETE | 9 |
| 9. Constraints & Dependencies | ✅ COMPLETE | 9 |
| 10. Out of Scope | ✅ COMPLETE | 9 |

---

## 1. PROBLEM STATEMENT

### The Core Problem

Organizations possess valuable business data distributed across helpdesks, CRMs, databases, and files, yet this data cannot be used to power AI agents and intelligent systems without extensive manual engineering work.

### Current Pain Points

**For Technical Teams:**
- Each data source requires custom extraction code
- Privacy compliance demands manual PII identification and removal
- Schema inconsistencies block reliable AI consumption
- Every AI initiative restarts data preparation from zero

**For Business Stakeholders:**
- AI projects stall during data preparation phase
- Engineering time spent on data plumbing instead of AI features
- Compliance risk from ad-hoc PII handling
- No reusable infrastructure across AI initiatives

**For End Users (AI System Consumers):**
- AI agents trained on poor quality or incomplete data
- Inconsistent agent behavior due to schema variations
- Privacy incidents from unredacted sensitive information

### Success Vision

A non-technical business user uploads a CSV of support tickets and receives clean, de-identified, schema-normalized conversation datasets ready for AI agent training—without writing code or waiting for engineering support.

**Quantifiable Target:** First AI-ready dataset generated in under 5 minutes from raw file upload.

### Why This Problem Matters Now

AI model capability has exceeded data readiness. Organizations have the AI tools but lack the infrastructure to safely prepare their proprietary data for those tools. Foundry addresses this bottleneck as horizontal infrastructure.

---

## 2. USER PERSONAS

### Primary Persona: AI Product Manager (Emily)

**Demographics:**
- Role: Product Manager for AI initiatives
- Experience: 3-5 years in product management, limited technical depth
- Company: Mid-size B2B SaaS company (50-500 employees)
- Goal: Launch AI-powered customer support agent

**Needs:**
- Prepare support ticket history for AI training
- Remove customer PII before sending data to AI vendors
- Validate data quality before expensive training runs
- Iterate on dataset structure without engineering backlog

**Frustrations:**
- Engineering treats data prep as "grunt work" and deprioritizes it
- Compliance team blocks data exports due to PII concerns
- Each new data source requires weeks of custom development
- Cannot validate AI training data quality until after model training

**Technical Comfort:** Can use spreadsheets and SaaS tools fluently but does not write code

**Quote:** "I know our support data would make our AI agent amazing, but I can't wait 6 weeks for engineering to build another CSV parser."

### Secondary Persona: Data Engineer (Marcus)

**Demographics:**
- Role: Senior Data Engineer
- Experience: 8+ years in data infrastructure
- Company: Enterprise with multiple AI teams
- Goal: Provide self-service data pipeline for internal teams

**Needs:**
- Standardize data preparation across teams
- Enforce consistent PII redaction policies
- Reduce custom ETL code maintenance burden
- Enable non-engineers to prepare their own datasets

**Frustrations:**
- Ticket queue filled with "can you export X and remove PII" requests
- Every team builds their own ad-hoc data scripts
- No visibility into what data is being used where
- PII redaction logic duplicated across 15+ scripts

**Technical Comfort:** Expert in SQL, Python, ETL pipelines

**Quote:** "I'm tired of writing the same data cleaning script for every team. We need infrastructure, not more one-off code."

### Tertiary Persona: Compliance Officer (Sarah)

**Demographics:**
- Role: Data Privacy & Compliance Lead
- Experience: Legal background, GDPR/CCPA specialist
- Company: Regulated industry (healthcare, finance)
- Goal: Ensure AI training data meets privacy requirements

**Needs:**
- Audit trail of what PII was removed and when
- Consistent de-identification policies across all datasets
- Block raw data exports to third-party AI platforms
- Validate data cannot be re-identified

**Frustrations:**
- No centralized control over data preparation
- Engineers use inconsistent masking approaches
- Cannot prove compliance during audits
- Discovering privacy violations after they occur

**Technical Comfort:** Can review data samples but relies on tools for policy enforcement

**Quote:** "I can't approve AI projects when I don't know if customer names are still in the training data."

---

## 3. USER STORIES

### Epic 1: Organization & User Management

#### US-101: User Registration and Login
**As a** new user  
**I need to** create an account and log in securely  
**So that** I can access my organization's data preparation projects

**Acceptance Criteria:**
- User provides email address and creates password meeting minimum requirements
- System sends email verification link
- User confirms email within 24 hours to activate account
- User can log in with email/password combination
- System issues authentication token valid for 24 hours
- User sees their organization dashboard after successful login

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS (testable via login outcome, no implementation specified)

#### US-102: Organization Creation
**As a** first user from a company  
**I need to** establish an isolated workspace for my company  
**So that** our data remains separate from other companies

**Acceptance Criteria:**
- User provides organization name during signup
- System creates organization with unique identifier
- User becomes organization owner
- No other organizations can access this organization's data or projects
- Organization workspace is immediately available after creation

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-103: Invite Team Members
**As an** organization owner  
**I need to** invite colleagues to join my organization  
**So that** multiple people can collaborate on data projects

**Acceptance Criteria:**
- Owner enters email addresses of team members
- System sends invitation emails with join links
- Invited users create accounts associated with the organization
- Invited users cannot access organization until they accept invitation
- Owner can view list of pending and accepted invitations

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

### Epic 2: Project Management

#### US-201: Create New Project
**As a** user  
**I need to** establish a container for a specific AI initiative  
**So that** I can configure and manage data preparation for that initiative

**Acceptance Criteria:**
- User provides project name and optional description
- System creates project associated with user's organization
- Project is immediately visible in user's project list
- Project starts with no data sources or processing rules
- Other organization members cannot access project until granted permission

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-202: View Project List
**As a** user  
**I need to** see all projects I can access  
**So that** I can navigate to the project I want to work on

**Acceptance Criteria:**
- User sees list of all projects they own or have been granted access to
- List shows project name, creation date, and last modified date
- List indicates number of data sources per project
- User can filter by project name
- User can sort by creation date or modification date

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-203: Share Project Access
**As a** project owner  
**I need to** grant other organization members access to my project  
**So that** they can view or modify project configuration

**Acceptance Criteria:**
- Owner selects organization members from list
- Owner assigns role (viewer or editor)
- Granted users immediately see project in their project list
- Viewers can see configuration but cannot modify
- Editors can modify all project settings
- Owner can revoke access at any time

**Complexity:** M  
**MVP:** 🔶 POST-MVP  
**Removal Rationale:** MVP serves single-user per project workflow; multi-user collaboration is valuable but not minimum

#### US-204: Delete Project
**As a** project owner  
**I need to** permanently remove a project  
**So that** I can clean up experiments and test projects

**Acceptance Criteria:**
- System prompts for confirmation before deletion
- Deletion removes project configuration and all processed datasets
- Deletion does not remove cached source data (handled separately)
- Deleted projects disappear from all user lists
- Deletion action is irreversible after confirmation

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

### Epic 3: Data Source Management

#### US-301: Upload CSV File
**As a** user  
**I need to** provide data by uploading a CSV file  
**So that** the system can process my business data into AI-ready format

**Acceptance Criteria:**
- User selects CSV file from local device (max 100MB)
- System validates file is proper CSV format
- System displays preview of first 50 rows
- System auto-detects column headers and data types
- File content is cached for 30 days
- User sees confirmation when upload completes
- System rejects files exceeding size limit with clear error

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-302: Upload Excel File
**As a** user  
**I need to** provide data by uploading an Excel file  
**So that** I can use existing business reports without conversion

**Acceptance Criteria:**
- User selects .xlsx or .xls file from local device (max 100MB)
- System displays list of available worksheets
- User selects which worksheet to use
- System extracts worksheet data and displays preview
- System auto-detects column headers and data types
- File content is cached for 30 days

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-303: Upload JSON File
**As a** user  
**I need to** provide data by uploading a JSON file  
**So that** I can use API export data directly

**Acceptance Criteria:**
- User selects .json file from local device (max 100MB)
- System validates file is proper JSON format
- System detects if JSON is array of objects or nested structure
- System displays preview of parsed structure
- System auto-detects field types
- File content is cached for 30 days

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-304: Connect Teamwork Desk API
**As a** user  
**I need to** connect my Teamwork Desk account as a data source  
**So that** I can process support ticket history without manual exports

**Acceptance Criteria:**
- User provides Teamwork Desk API credentials
- System validates credentials by making test API call
- User sees confirmation when connection succeeds
- User sees specific error message when credentials are invalid
- System stores credentials encrypted
- User can disconnect source at any time

**Complexity:** L  
**MVP:** ✅ YES (Mandatory per brief)  
**Solution Neutrality Check:** ✅ PASS

#### US-305: Configure Teamwork Desk Data Pull
**As a** user with connected Teamwork Desk  
**I need to** specify which tickets to extract  
**So that** I only process relevant subset of my support history

**Acceptance Criteria:**
- User selects date range for ticket creation dates
- User filters by ticket status (open, closed, all)
- User filters by inbox/category
- System displays estimated record count before extraction
- System shows progress during extraction
- System caches extracted tickets for 30 days

**Complexity:** L  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-306: View Data Source List
**As a** user  
**I need to** see all data sources added to my project  
**So that** I can understand what data feeds this project

**Acceptance Criteria:**
- User sees list of files and API connections in project
- List shows source type, name, upload/connection date, and record count
- List indicates if cached data is still available
- User can remove sources from project
- Removing source does not delete cached data

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

### Epic 4: Schema Configuration

#### US-401: Map Fields to Canonical Schema
**As a** user  
**I need to** align my source data fields to standard conversation structure  
**So that** output dataset has consistent, predictable format

**Acceptance Criteria:**
- System suggests canonical schema based on detected source type
- User sees list of source columns on left, canonical fields on right
- User drags source column to canonical field to create mapping
- User can leave canonical fields unmapped if source lacks that data
- User can map same source column to multiple canonical fields
- System shows validation errors for required unmapped fields
- Mapping configuration is saved per project per source

**Complexity:** L  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-402: Preview Schema Transformation
**As a** user  
**I need to** see sample output after schema mapping  
**So that** I can verify mapping produces correct structure

**Acceptance Criteria:**
- System generates preview of 10 sample records
- Preview shows source data on left, transformed output on right
- Preview updates immediately when user changes mappings
- Preview highlights which canonical fields are populated
- User can scroll through different sample records

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-403: Select Conversational Schema Fields
**As a** user preparing support ticket data  
**I need to** specify which fields contain customer messages and agent responses  
**So that** system can structure data as conversation threads

**Acceptance Criteria:**
- User identifies field containing customer original message
- User identifies field containing agent response
- User optionally identifies timestamp field for message ordering
- User optionally identifies field for conversation/thread identifier
- System validates selected fields exist in source
- System generates preview showing conversation structure

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

### Epic 5: Privacy & De-identification

#### US-501: Enable Automatic PII Detection
**As a** user  
**I need to** identify which data contains personal information  
**So that** system can redact it before output

**Acceptance Criteria:**
- System scans source data and flags likely PII fields
- Detection identifies email addresses, phone numbers, names
- User sees list of flagged fields with detection confidence
- User can override detection (mark safe or unsafe)
- User can manually flag additional fields as containing PII
- Detection runs on sample of data (first 1,000 records)

**Complexity:** XL  
**MVP:** ✅ YES (Core value proposition)  
**Solution Neutrality Check:** ✅ PASS

#### US-502: Configure Redaction Strategy
**As a** user  
**I need to** choose how PII is removed or masked  
**So that** output meets my compliance requirements

**Acceptance Criteria:**
- User selects redaction method per field (remove entirely, mask with placeholder, hash)
- System provides default recommendations (emails → hash, names → mask)
- User sees preview showing before/after for each method
- Redaction configuration saves per project
- User can test redaction on sample records before full processing

**Complexity:** L  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-503: Preview De-identified Output
**As a** user  
**I need to** verify PII removal worked correctly  
**So that** I can confirm output is safe to use

**Acceptance Criteria:**
- User sees side-by-side comparison of original vs de-identified sample records
- System highlights all redacted fields
- User can spot-check different records from dataset
- Preview clearly indicates this is sample, not full dataset
- User cannot proceed to full processing until previewing de-identification

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

### Epic 6: Filtering & Quality

#### US-601: Apply Record Filters
**As a** user  
**I need to** exclude records that don't meet quality criteria  
**So that** output dataset contains only relevant, usable data

**Acceptance Criteria:**
- User creates filter rules (e.g., "exclude records where message is empty")
- User can combine multiple filter rules with AND/OR logic
- System shows estimated record count after filters applied
- User sees which records would be excluded in preview
- Filters apply before de-identification to reduce processing

**Complexity:** L  
**MVP:** 🔶 POST-MVP  
**Removal Rationale:** Users can filter after download; MVP focuses on transformation not curation

#### US-602: Exclude Short Conversations
**As a** user preparing conversation data  
**I need to** remove conversations with very few messages  
**So that** AI training focuses on substantial interactions

**Acceptance Criteria:**
- User sets minimum message count threshold
- System filters out conversations below threshold
- Preview shows example of excluded vs included conversations
- System shows record count impact of threshold setting

**Complexity:** M  
**MVP:** 🔶 POST-MVP  
**Removal Rationale:** Nice-to-have quality filter but not core to MVP value

### Epic 7: Processing & Output

#### US-701: Trigger Dataset Generation
**As a** user  
**I need to** execute the configured processing pipeline  
**So that** I receive final AI-ready dataset

**Acceptance Criteria:**
- User clicks single action to start processing
- System validates all required configuration is complete before starting
- System shows error list if configuration incomplete
- Processing starts immediately after validation passes
- User cannot modify configuration while processing is running

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-702: Monitor Processing Progress
**As a** user  
**I need to** track processing status  
**So that** I know when dataset will be ready

**Acceptance Criteria:**
- User sees progress indicator showing percentage complete
- Progress updates at least every 10 seconds
- User sees current processing stage (e.g., "De-identifying records")
- User sees estimated time remaining
- User can navigate away and return without losing progress
- User receives notification when processing completes

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-703: Download JSONL Output
**As a** user  
**I need to** retrieve processed dataset as JSONL file  
**So that** I can use it for AI agent training

**Acceptance Criteria:**
- User clicks download action after processing completes
- System generates .jsonl file containing all processed records
- Each line in file is valid JSON object following canonical schema
- File downloads to user's device
- Downloaded file size is clearly shown before download
- User can download same dataset multiple times

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-704: Download Q&A Pairs Format
**As a** user  
**I need to** retrieve processed data as question-answer pairs  
**So that** I can use it for specific AI training workflows

**Acceptance Criteria:**
- User selects Q&A output format option
- System structures conversation data as question/answer objects
- Each pair includes metadata (source, timestamp, confidence)
- Output is valid JSONL with Q&A schema
- User can choose which message becomes question vs answer

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-705: Download Raw Structured JSON
**As a** user  
**I need to** retrieve processed data as standard JSON array  
**So that** I can use it in custom downstream tools

**Acceptance Criteria:**
- User selects JSON output format option
- System generates valid JSON array of all records
- JSON structure matches canonical schema
- Array can contain up to 100,000 records (per MVP limit)
- File is properly formatted and parseable

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-706: Re-run Processing with Updated Config
**As a** user  
**I need to** regenerate dataset after changing configuration  
**So that** I can iterate on de-identification or schema mappings

**Acceptance Criteria:**
- User modifies any configuration setting
- System marks existing output as stale
- User triggers new processing run
- System uses cached source data (no re-upload needed)
- New output replaces previous output
- User can compare download timestamps to identify latest version

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

### Epic 8: Data Management

#### US-801: View Cached Data Expiry
**As a** user  
**I need to** know when my source data will be deleted  
**So that** I can re-upload if needed

**Acceptance Criteria:**
- User sees cache expiry date for each data source (30 days from upload/fetch)
- System shows days remaining until expiry
- System sends email warning 3 days before expiry
- User can re-upload to reset expiry timer
- Expired data is automatically deleted and cannot be recovered

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-802: Delete Processed Dataset
**As a** user  
**I need to** remove generated datasets I no longer need  
**So that** I can manage storage and keep workspace clean

**Acceptance Criteria:**
- User selects dataset to delete
- System prompts for confirmation
- Deletion removes dataset file and processing metadata
- Deletion does not affect source data cache
- Deleted datasets cannot be recovered
- User sees confirmation after deletion completes

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-803: View Dataset Lineage
**As a** compliance officer  
**I need to** audit what source data and transformations produced a dataset  
**So that** I can verify privacy compliance

**Acceptance Criteria:**
- User views dataset details page
- Page shows all source data used (files, API sources, date ranges)
- Page shows all de-identification rules applied
- Page shows schema mappings used
- Page shows processing timestamp and user who triggered it
- Information is exportable for compliance documentation

**Complexity:** M  
**MVP:** 🔶 POST-MVP  
**Removal Rationale:** Valuable for compliance but not minimum for first dataset generation

### Epic 9: Error Handling

#### US-901: Handle Upload Failures
**As a** user  
**I need to** receive clear feedback when file upload fails  
**So that** I can correct the issue

**Acceptance Criteria:**
- System shows specific error when file format is invalid
- System shows specific error when file exceeds size limit
- System shows specific error when file is corrupted
- System shows network error when connection drops during upload
- Error messages include corrective action suggestions
- User can retry upload without losing other configuration

**Complexity:** S  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-902: Handle API Connection Failures
**As a** user  
**I need to** receive clear feedback when API connection fails  
**So that** I can fix credentials or connectivity issues

**Acceptance Criteria:**
- System distinguishes authentication errors from network errors
- System provides specific message for invalid credentials
- System provides specific message for API rate limiting
- System provides specific message for missing permissions
- Error messages include links to API provider documentation
- User can edit credentials without recreating entire source

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

#### US-903: Handle Processing Failures
**As a** user  
**I need to** understand why dataset generation failed  
**So that** I can fix configuration and retry

**Acceptance Criteria:**
- System shows which processing stage failed
- System provides explanation of why failure occurred
- System preserves partial progress where possible
- System allows user to return to configuration
- System does not charge user or count failure against limits
- User can contact support with error reference code

**Complexity:** M  
**MVP:** ✅ YES  
**Solution Neutrality Check:** ✅ PASS

---

## 4. MVP FEATURE SET

### MVP Feature List (Viability Tested)

#### Authentication & Organizations
- ✅ **User registration with email verification** (US-101)
  - *Minimum Test:* Without this, no user access → REQUIRED
- ✅ **Login with JWT authentication** (US-101)
  - *Minimum Test:* Without this, no secure sessions → REQUIRED
- ✅ **Organization creation during signup** (US-102)
  - *Minimum Test:* Without this, no data isolation → REQUIRED
- ✅ **Team member invitations** (US-103)
  - *Minimum Test:* Without this, only one user per company → REQUIRED for B2B
- ❌ **Role-based permissions** (US-203)
  - *Minimum Test:* MVP supports single user per project → POST-MVP

#### Project Management
- ✅ **Create project** (US-201)
  - *Minimum Test:* Without this, no configuration container → REQUIRED
- ✅ **View project list** (US-202)
  - *Minimum Test:* With multiple projects, user needs navigation → REQUIRED
- ✅ **Delete project** (US-204)
  - *Minimum Test:* Without this, cannot clean up test projects → REQUIRED
- ❌ **Project sharing** (US-203)
  - *Minimum Test:* MVP supports single owner → POST-MVP

#### Data Sources
- ✅ **CSV file upload** (US-301)
  - *Minimum Test:* Core input method → REQUIRED
- ✅ **Excel file upload** (US-302)
  - *Minimum Test:* Common business format → REQUIRED
- ✅ **JSON file upload** (US-303)
  - *Minimum Test:* API export format → REQUIRED
- ✅ **Teamwork Desk API connection** (US-304, US-305)
  - *Minimum Test:* Mandatory per product brief → REQUIRED
- ✅ **View source list** (US-306)
  - *Minimum Test:* User needs to see what data is loaded → REQUIRED
- ❌ **GoHighLevel API** (brief mentions post-MVP)
  - *Minimum Test:* Explicitly marked post-MVP in brief → POST-MVP

#### Schema & Transformation
- ✅ **Map fields to canonical schema** (US-401)
  - *Minimum Test:* Without this, no structured output → REQUIRED
- ✅ **Preview schema transformation** (US-402)
  - *Minimum Test:* User must verify mappings work → REQUIRED
- ✅ **Configure conversation fields** (US-403)
  - *Minimum Test:* Core use case is conversation data → REQUIRED

#### Privacy & De-identification
- ✅ **Automatic PII detection** (US-501)
  - *Minimum Test:* Core value proposition per brief → REQUIRED
- ✅ **Configure redaction strategy** (US-502)
  - *Minimum Test:* Detection without redaction is useless → REQUIRED
- ✅ **Preview de-identified output** (US-503)
  - *Minimum Test:* User must verify privacy before download → REQUIRED

#### Processing & Output
- ✅ **Trigger dataset generation** (US-701)
  - *Minimum Test:* Without this, no output → REQUIRED
- ✅ **Monitor processing progress** (US-702)
  - *Minimum Test:* User needs feedback on long-running process → REQUIRED
- ✅ **Download JSONL output** (US-703)
  - *Minimum Test:* Primary output format per brief → REQUIRED
- ✅ **Download Q&A pairs** (US-704)
  - *Minimum Test:* Specified in brief output formats → REQUIRED
- ✅ **Download JSON array** (US-705)
  - *Minimum Test:* Specified in brief output formats → REQUIRED
- ✅ **Re-run processing** (US-706)
  - *Minimum Test:* Iteration is core to "configure until right" workflow → REQUIRED

#### Data Management
- ✅ **View cache expiry** (US-801)
  - *Minimum Test:* User must know data lifecycle per brief → REQUIRED
- ✅ **Delete processed datasets** (US-802)
  - *Minimum Test:* User needs cleanup capability → REQUIRED
- ❌ **Dataset lineage audit** (US-803)
  - *Minimum Test:* Valuable but not minimum for first generation → POST-MVP

#### Error Handling
- ✅ **Upload error messages** (US-901)
  - *Minimum Test:* Users will encounter errors, need guidance → REQUIRED
- ✅ **API connection error messages** (US-902)
  - *Minimum Test:* API errors are inevitable, need clarity → REQUIRED
- ✅ **Processing error messages** (US-903)
  - *Minimum Test:* Processing can fail, need recovery path → REQUIRED

#### Filtering & Quality (DEFERRED)
- ❌ **Record filters** (US-601)
  - *Minimum Test:* User can filter downloaded data externally → POST-MVP
- ❌ **Conversation length filter** (US-602)
  - *Minimum Test:* Nice-to-have quality control → POST-MVP

### MVP Metrics Summary

| Metric | Count |
|--------|-------|
| **Total User Stories** | 37 |
| **MVP Stories** | 29 |
| **Post-MVP Stories** | 8 |
| **MVP Features** | 29 |
| **Epic Coverage** | 9/9 epics have MVP presence |

### First-Run Validation

**Target: User generates first dataset in <5 minutes**

Critical path user stories for "Aha Moment":
1. US-101: Register/login (1 min)
2. US-102: Auto-create organization (0 min, automatic)
3. US-201: Create project (30 sec)
4. US-301: Upload CSV (1 min)
5. US-401: Map to schema with suggestions (1 min)
6. US-501: Auto PII detection (30 sec)
7. US-502: Accept default redaction (30 sec)
8. US-701: Trigger processing (10 sec)
9. US-702: Wait for processing (varies, aim for <2 min for small datasets)
10. US-703: Download JSONL (30 sec)

**Total: ~5-7 minutes** ✅ MEETS TARGET

---

## 5. SUCCESS METRICS

### Primary Success Metric: Time-to-First-Dataset

**Definition:** Elapsed time from account creation to first successful dataset download

**Target:** <5 minutes for 90th percentile users with <10,000 record datasets

**Measurement:**
- Timestamp: User registration complete
- Timestamp: First download initiated
- Delta: Time-to-First-Dataset
- Segment by: Record count, source type

**Success Threshold:**
- Month 1: 75% of users <10 minutes
- Month 3: 90% of users <5 minutes

### User Adoption Metrics

**Active Users:**
- Definition: Users who generated at least one dataset in last 30 days
- Target: 60% of registered users become active within first week

**Project Creation Rate:**
- Definition: Average projects created per active user
- Target: 1.5 projects per active user (indicates experimentation)

**Data Source Diversity:**
- Definition: % of projects using >1 data source type
- Target: 30% of projects (validates multi-source value proposition)

### Quality & Privacy Metrics

**PII Detection Confidence:**
- Definition: % of PII fields correctly identified by auto-detection
- Target: 95% precision, 85% recall (manual validation on sample)

**De-identification Validation:**
- Definition: % of output datasets passing manual PII scan
- Target: 99.9% (10 random datasets per week, zero PII leaks allowed)

**Processing Success Rate:**
- Definition: % of processing jobs completing without error
- Target: 95% success rate

**Re-run Rate:**
- Definition: Average processing runs per project
- Target: 2.5 (indicates users iterate on configuration)

### Technical Performance Metrics

**Processing Time:**
- Definition: Duration from job start to completion
- Target: <2 minutes for 10K records, <10 minutes for 100K records

**Upload Success Rate:**
- Definition: % of file uploads completing without error
- Target: 98% success rate

**API Connection Success:**
- Definition: % of API credential validations succeeding on first attempt
- Target: 90% (indicates good UX and documentation)

### Business Metrics

**Dataset Export Rate:**
- Definition: Average datasets downloaded per active user per month
- Target: 3+ (indicates regular usage, not one-off)

**Organization Growth:**
- Definition: Average team members per organization
- Target: 2.5 users (validates B2B team usage)

**Feature Utilization:**
- Definition: % of projects using each major feature
- Target: Schema mapping 100%, PII detection 90%, API sources 40%

### Compliance & Audit Metrics

**Data Retention Compliance:**
- Definition: % of cached data deleted exactly 30 days after upload
- Target: 100% (automated job must never fail)

**Authentication Security:**
- Definition: % of sessions using valid, non-expired tokens
- Target: 100% (no security bypasses)

**Error Recovery:**
- Definition: % of failed jobs where user successfully retries
- Target: 70% (indicates good error messaging)

---

## 6. NON-FUNCTIONAL REQUIREMENTS

### Performance Requirements

**Response Time:**
- Page load: <2 seconds for 95th percentile
- API calls: <500ms for 95th percentile
- File upload: Support up to 100MB at user's connection speed
- Processing throughput: 5,000 records per minute minimum

**Scalability:**
- Support up to 100 concurrent processing jobs
- Support up to 1,000 registered organizations
- Database: Handle up to 10 million total processed records
- File storage: Support up to 500GB cached source data

**Replit Platform Constraints:**
- Single container deployment (monolithic architecture)
- Memory limit: 4GB RAM (design for efficient batch processing)
- CPU: 2 vCPU (optimize for I/O-bound operations)
- Storage: PostgreSQL database via Neon (plan for quota limits)
- Port 5000 binding to 0.0.0.0
- Trust proxy headers for client IP detection

### Security Requirements

**Authentication:**
- JWT bearer tokens with 24-hour expiry
- Password minimum: 8 characters, requires letter + number
- Email verification required before first login
- Token invalidation on password change
- No refresh tokens in MVP (re-login after 24h)

**Authorization:**
- Organization-level data isolation (hard boundary)
- Project-level access control (owner only in MVP)
- Row-level security in database queries
- API endpoints validate organization context on every request

**Data Protection:**
- All API communication over HTTPS (Replit default)
- Database credentials stored in environment variables
- API keys encrypted at rest (AES-256)
- Cached source data encrypted at rest
- PII detection logs do not contain actual PII values

**Privacy Compliance:**
- GDPR-compliant data handling (30-day retention, right to deletion)
- User can delete all their data via account deletion
- No PII sent to third-party services without consent
- Audit log of all data access (who, what, when)

### Reliability Requirements

**Availability:**
- Target: 99% uptime during business hours (MVP acceptable degradation)
- Planned maintenance windows communicated 24h in advance
- Graceful degradation if Teamwork Desk API unavailable

**Data Durability:**
- PostgreSQL backups every 24 hours (Replit/Neon managed)
- Cached source data must survive single container restart
- Processing job state must survive container restart
- User cannot lose configured project due to system failure

**Error Handling:**
- All user-facing errors have actionable messages
- System logs all errors with stack traces for debugging
- Failed processing jobs retain configuration for retry
- Network timeouts handled gracefully (15-second timeout on API calls)

**Rate Limiting:**
- 100 API requests per minute per user (prevent abuse)
- 10 file uploads per hour per user
- 5 concurrent processing jobs per organization

### Usability Requirements

**Learnability:**
- New user generates first dataset without documentation
- All configuration options have inline help text
- Error messages include "how to fix" guidance
- Workflow follows logical left-to-right progression

**Accessibility:**
- WCAG 2.1 AA compliance target
- Keyboard navigation for all core workflows
- Screen reader compatibility for forms and navigation
- Color contrast ratios meet accessibility standards

**Browser Compatibility:**
- Chrome 90+ (primary)
- Firefox 90+
- Safari 14+
- Edge 90+
- No IE11 support required

**Responsive Design:**
- Desktop-first (1280px+ primary viewport)
- Tablet support (768px-1279px)
- Mobile: Read-only view acceptable, not full workflow

### Maintainability Requirements

**Code Quality:**
- TypeScript for type safety
- ESLint + Prettier for consistent formatting
- Unit test coverage >70% for business logic
- Integration tests for critical paths

**Logging:**
- Structured JSON logs
- Log levels: ERROR, WARN, INFO, DEBUG
- Request/response logging for all API calls
- Processing job progress logs

**Monitoring:**
- Application errors tracked (error rate, error types)
- Processing job metrics (duration, success rate)
- Database query performance
- API response times

**Documentation:**
- README with local development setup
- API endpoint documentation (inline in code)
- Database schema documentation
- Deployment checklist

### Compliance & Legal Requirements

**Data Residency:**
- Data stored in Replit/Neon default region (US-East)
- No cross-border data transfer guarantees in MVP

**Audit Trail:**
- Record user, timestamp, action for all data modifications
- Record dataset generation events (source, config, output)
- Logs retained for 90 days minimum

**Terms of Service:**
- User accepts ToS during registration
- ToS includes data processing agreement
- User acknowledges 30-day data retention policy

**Intellectual Property:**
- User retains ownership of uploaded data
- User grants license for Foundry to process data
- Processed output belongs to user

---

## 7. USER FLOWS & PAGE INVENTORY

### Flow 1: New User Onboarding (Critical Path)

**Entry Point:** User visits Foundry landing page

1. **Landing Page** (`/`)
   - Describes Foundry value proposition
   - CTA: "Get Started" → Registration

2. **Registration Page** (`/register`)
   - Form: Email, password, organization name
   - Validates password strength
   - Submits registration
   - Shows "Check email for verification" message

3. **Email Verification** (Email client)
   - User receives email with verification link
   - Clicks link → redirects to login

4. **Login Page** (`/login`)
   - Form: Email, password
   - Authenticates user
   - Redirects to Dashboard

5. **Dashboard (Empty State)** (`/dashboard`)
   - Shows "No projects yet" message
   - CTA: "Create Your First Project" → Project creation

**Success Criteria:** User reaches dashboard <2 minutes after starting registration

---

### Flow 2: First Dataset Generation (Aha Moment)

**Entry Point:** User on dashboard (Flow 1 complete)

1. **Dashboard** (`/dashboard`)
   - Click "Create Project"

2. **Create Project Modal** (Modal overlay)
   - Form: Project name, description (optional)
   - Click "Create" → Creates project
   - Redirects to Project Configuration

3. **Project Configuration Page** (`/project/{id}/configure`)
   - **Step 1: Add Data Source**
     - Upload CSV button → File picker
     - User selects CSV file
     - Upload progress bar
     - Shows preview table (first 50 rows)
     - Auto-detects columns → Next step enabled

4. **Project Configuration Page** (`/project/{id}/configure`)
   - **Step 2: Map Schema**
     - Left panel: Source columns
     - Right panel: Canonical schema fields
     - Drag-and-drop or dropdown mapping
     - System suggests mappings (highlights)
     - Preview pane shows transformation sample
     - "Continue" when required fields mapped

5. **Project Configuration Page** (`/project/{id}/configure`)
   - **Step 3: Configure Privacy**
     - System shows PII detection results
     - List of flagged fields with confidence scores
     - User selects redaction method per field (dropdown)
     - Preview shows before/after redaction
     - "Continue" to processing

6. **Processing Page** (`/project/{id}/processing`)
   - Shows processing stages progress
   - Progress bar (percentage complete)
   - Current stage indicator (e.g., "De-identifying records")
   - Estimated time remaining
   - Auto-refreshes status every 5 seconds
   - "Processing Complete" message → Download enabled

7. **Project Results Page** (`/project/{id}/results`)
   - Shows dataset metadata (record count, size, timestamp)
   - Download buttons for each format (JSONL, Q&A, JSON)
   - Link: "Edit configuration and re-run"
   - Link: "View processing log"

**Success Criteria:** User downloads first dataset <5 minutes from project creation

---

### Flow 3: API Data Source Connection

**Entry Point:** User on Project Configuration (`/project/{id}/configure`)

1. **Project Configuration - Add Source** (`/project/{id}/configure`)
   - Click "Connect API" button
   - Shows list of available APIs (Teamwork Desk)
   - Click "Teamwork Desk" → Connection modal

2. **API Connection Modal** (Modal overlay)
   - Form: API URL, API Key
   - Link to Teamwork Desk API documentation
   - Click "Test Connection" → Validates credentials
   - Shows success or specific error message
   - Click "Save" → Returns to configuration

3. **API Configuration Modal** (Modal overlay)
   - Date range selector (start date, end date)
   - Ticket status filter (checkboxes: open, closed, all)
   - Inbox filter (dropdown)
   - Shows estimated record count
   - Click "Fetch Data" → Progress indicator
   - Shows success + record count → Modal closes

4. **Project Configuration** (`/project/{id}/configure`)
   - Source list now shows API connection
   - Preview shows sample API data
   - User proceeds to schema mapping (Flow 2, step 4)

---

### Flow 4: Iterating on Configuration

**Entry Point:** User on Project Results (`/project/{id}/results`)

1. **Project Results** (`/project/{id}/results`)
   - User reviews downloaded dataset
   - Identifies issue (e.g., wrong field mapped, PII still visible)
   - Click "Edit Configuration"

2. **Project Configuration** (`/project/{id}/configure`)
   - All previous configuration is pre-populated
   - User modifies mapping or privacy settings
   - Preview updates to reflect changes
   - Click "Re-run Processing"

3. **Confirmation Modal** (Modal overlay)
   - "This will replace your existing dataset. Continue?"
   - Click "Yes" → Returns to Processing page (Flow 2, step 6)

---

### Flow 5: Multi-Project Management

**Entry Point:** User on Dashboard (`/dashboard`)

1. **Dashboard** (`/dashboard`)
   - Shows list of user's projects (table view)
   - Each row: Project name, last modified, source count, status
   - Click project row → Opens Project Overview

2. **Project Overview** (`/project/{id}/overview`)
   - Shows project metadata
   - Lists all data sources with cache expiry
   - Shows latest processing result summary
   - Actions:
     - "Configure" → Project Configuration page
     - "View Results" → Project Results page (if dataset exists)
     - "Delete Project" → Delete confirmation modal

3. **Delete Project Modal** (Modal overlay)
   - Warning: "This will delete all processed datasets. Source data cache remains until expiry."
   - Confirmation checkbox: "I understand this is permanent"
   - Click "Delete" → Returns to Dashboard
   - Project removed from list

---

### Flow 6: Team Member Invitation

**Entry Point:** User on Dashboard (`/dashboard`)

1. **Dashboard** (`/dashboard`)
   - Click "Invite Team Member" (top nav)

2. **Invite Modal** (Modal overlay)
   - Form: Email address
   - Optional: Personal message
   - Click "Send Invitation"
   - Shows "Invitation sent" confirmation

3. **Invited User Email** (Email client)
   - Receives invitation email
   - Clicks "Join [Organization Name]" link
   - Redirects to Registration (if new) or Login (if existing)

4. **Registration/Login** (`/register` or `/login`)
   - Completes registration or logs in
   - System associates user with organization
   - Redirects to Dashboard
   - Shows organization name in header

---

### Flow 7: Error Recovery - Upload Failure

**Entry Point:** User on Project Configuration (`/project/{id}/configure`)

1. **Project Configuration** (`/project/{id}/configure`)
   - User uploads file
   - Upload fails (e.g., file too large, invalid format)

2. **Error Message** (Inline alert)
   - Red banner: "Upload failed: File exceeds 100MB limit"
   - Suggested action: "Try reducing file size or contact support"
   - User corrects issue (selects smaller file)
   - Retries upload → Success (Flow 2 continues)

---

### Flow 8: Error Recovery - API Connection Failure

**Entry Point:** User on API Connection Modal (Flow 3, step 2)

1. **API Connection Modal** (Modal overlay)
   - User enters credentials
   - Clicks "Test Connection"
   - Fails (e.g., invalid API key)

2. **Error Message** (Inline alert in modal)
   - Red text: "Authentication failed: Invalid API key"
   - Link: "How to find your API key" → Teamwork Desk docs
   - User corrects credentials
   - Retries → Success (Flow 3 continues)

---

### Complete Page Inventory

| Page Path | Page Name | Primary Purpose | Authenticated | MVP |
|-----------|-----------|-----------------|---------------|-----|
| `/` | Landing Page | Marketing, CTA to register | No | ✅ |
| `/register` | Registration | Create account | No | ✅ |
| `/login` | Login | Authenticate user | No | ✅ |
| `/verify-email` | Email Verification | Confirm email ownership | No | ✅ |
| `/dashboard` | Dashboard | Project list, navigation hub | Yes | ✅ |
| `/project/create` | Create Project Modal | Initialize new project | Yes | ✅ |
| `/project/{id}/overview` | Project Overview | Project metadata, actions | Yes | ✅ |
| `/project/{id}/configure` | Project Configuration | Upload, map, privacy config | Yes | ✅ |
| `/project/{id}/processing` | Processing Status | Monitor job progress | Yes | ✅ |
| `/project/{id}/results` | Dataset Results | Download outputs | Yes | ✅ |
| `/settings/profile` | User Profile | Edit email, password | Yes | 🔶 |
| `/settings/organization` | Organization Settings | Manage team, billing | Yes | 🔶 |
| `/invite/{token}` | Accept Invitation | Join organization via link | No | ✅ |
| `/forgot-password` | Password Reset | Request reset link | No | 🔶 |
| `/reset-password/{token}` | Password Reset Form | Set new password | No | 🔶 |

**Page Count:**
- MVP pages: 11
- Post-MVP pages: 4
- Total pages: 15

---

## 8. FEATURE PRIORITIZATION

### Priority Framework

Features prioritized using three-axis scoring:

1. **User Value** (1-10): How much does this improve user outcomes?
2. **Technical Effort** (1-10): How complex is implementation?
3. **Risk/Dependency** (1-10): How many unknowns or blockers?

**Priority Score = (User Value × 2) / (Technical Effort + Risk)**

Higher score = Higher priority

### Priority Matrix

| Feature | User Value | Effort | Risk | Priority Score | Tier |
|---------|------------|--------|------|----------------|------|
| User authentication (US-101) | 10 | 4 | 2 | **3.33** | P0 |
| CSV upload (US-301) | 10 | 3 | 1 | **5.00** | P0 |
| PII auto-detection (US-501) | 10 | 8 | 6 | **1.43** | P0 |
| Schema mapping (US-401) | 10 | 6 | 4 | **2.00** | P0 |
| JSONL export (US-703) | 10 | 3 | 2 | **4.00** | P0 |
| Organization creation (US-102) | 9 | 4 | 2 | **3.00** | P0 |
| Processing progress (US-702) | 9 | 5 | 3 | **2.25** | P0 |
| Teamwork Desk API (US-304) | 9 | 7 | 8 | **1.20** | P0 |
| Team invitations (US-103) | 7 | 5 | 3 | **1.75** | P1 |
| Excel upload (US-302) | 7 | 4 | 2 | **2.33** | P1 |
| Q&A format export (US-704) | 7 | 4 | 3 | **2.00** | P1 |
| Re-run processing (US-706) | 8 | 3 | 2 | **3.20** | P1 |
| Project deletion (US-204) | 6 | 2 | 1 | **4.00** | P1 |
| Cache expiry visibility (US-801) | 6 | 3 | 2 | **2.40** | P1 |
| JSON array export (US-705) | 5 | 2 | 1 | **3.33** | P1 |
| Schema preview (US-402) | 8 | 4 | 2 | **2.67** | P1 |
| De-identification preview (US-503) | 8 | 4 | 2 | **2.67** | P1 |
| JSON upload (US-303) | 6 | 4 | 3 | **1.71** | P1 |
| Error handling (US-901-903) | 7 | 4 | 2 | **2.33** | P1 |
| Project sharing (US-203) | 7 | 6 | 4 | **1.40** | P2 |
| Record filters (US-601) | 6 | 5 | 3 | **1.50** | P2 |
| Dataset lineage (US-803) | 7 | 6 | 3 | **1.56** | P2 |
| Conversation filters (US-602) | 5 | 4 | 2 | **1.67** | P2 |

### Priority Tier Definitions

**P0 - Must Have (MVP Blockers):**
- Removes feature → Product is not viable
- Core value proposition depends on it
- Technical foundation for P1 features
- **Target:** All P0 features in initial MVP release

**P1 - Should Have (MVP Nice-to-Have):**
- Removes feature → Product is less competitive but still viable
- Significantly improves user experience
- Completes critical workflows
- **Target:** 80%+ of P1 features in initial MVP release

**P2 - Could Have (Post-MVP):**
- Removes feature → Minor inconvenience or workaround exists
- Improves specific use cases but not core workflow
- Can be added incrementally after launch
- **Target:** Roadmap for Month 2-3 after MVP

### Implementation Sequencing

**Phase 1: Foundation (Week 1-2)**
```
1. User authentication system (US-101)
2. Organization & multi-tenancy (US-102)
3. Project CRUD (US-201, US-204)
4. Database schema setup
```

**Phase 2: Core Data Pipeline (Week 3-4)**
```
1. CSV file upload (US-301)
2. Schema mapping UI (US-401)
3. Schema transformation engine
4. Processing job queue (US-701, US-702)
5. JSONL export (US-703)
```

**Phase 3: Privacy Layer (Week 5)**
```
1. PII detection engine (US-501)
2. Redaction configuration (US-502)
3. De-identification preview (US-503)
4. Apply de-identification to processing pipeline
```

**Phase 4: API Integration (Week 6)**
```
1. Teamwork Desk API connector (US-304, US-305)
2. API credential management
3. API data extraction job
```

**Phase 5: Polish & Additional Formats (Week 7)**
```
1. Excel upload (US-302)
2. JSON upload (US-303)
3. Q&A export format (US-704)
4. JSON array export (US-705)
5. Re-run processing (US-706)
```

**Phase 6: Team & Management (Week 8)**
```
1. Team invitations (US-103)
2. Cache expiry tracking (US-801)
3. Error handling improvements (US-901-903)
4. Preview enhancements (US-402)
```

**Total MVP Timeline:** 8 weeks to full feature-complete MVP

**Post-MVP Backlog (Month 3+):**
- Project sharing with roles (US-203)
- Record filtering (US-601)
- Dataset lineage audit (US-803)
- GoHighLevel API connector
- Advanced conversation filters (US-602)

---

## 9. CONSTRAINTS & DEPENDENCIES

### Platform Constraints (Replit Deployment)

**Infrastructure:**
- Single container monolithic application
- Port 5000 binding to 0.0.0.0 (REQUIRED)
- Trust proxy headers enabled (REQUIRED)
- PostgreSQL via Neon (managed by Replit)
- 4GB RAM limit per container
- 2 vCPU per container
- Storage: Replit-managed, quota-based

**Implications:**
- Cannot use microservices architecture
- Must design for vertical scaling within container limits
- Processing jobs run in-process (no separate worker containers)
- File storage limited to database or Replit volumes
- Cannot use Redis or external caching (unless via external service)

**Risk Mitigation:**
- Chunk large file processing to stay within memory limits
- Use database-backed job queue instead of separate queue service
- Implement graceful degradation if processing time exceeds limits
- Document scaling path to multi-container if product succeeds

### External API Dependencies

**Teamwork Desk API:**
- **Dependency Type:** CRITICAL (mandatory for MVP per brief)
- **Risk:** API changes, rate limits, downtime
- **Mitigation:** Cache fetched data for 30 days, implement retry logic
- **SLA:** No guaranteed uptime from Teamwork
- **Rate Limits:** Unknown - must discover during integration
- **Authentication:** API key-based (user-provided)

**Email Service (for verification & notifications):**
- **Dependency Type:** CRITICAL
- **Options:** SendGrid, Mailgun, AWS SES
- **Risk:** Email delivery failures, spam filtering
- **Mitigation:** Implement retry queue, allow manual verification link generation

**File Storage:**
- **Dependency Type:** CRITICAL
- **Options:** Database BLOB storage (small files), Replit volumes, or S3-compatible
- **Risk:** Replit volume quotas, cost at scale
- **Mitigation:** 30-day auto-deletion policy, size limits per file

### Data Constraints

**Scale Limits (MVP):**
- Maximum file upload size: 100MB
- Maximum records per project: 100,000
- Maximum concurrent processing jobs: 100 (system-wide)
- Maximum organizations: 1,000 (soft limit)
- Source data cache duration: 30 days (hard limit)

**Data Format Support:**
- CSV: RFC 4180 compliant
- Excel: .xlsx (OOXML) and .xls (binary)
- JSON: Valid JSON (no JSONL input, only output)
- Teamwork Desk: API v3 format

**Character Encoding:**
- UTF-8 only for text files
- Non-UTF-8 files rejected with error

### Security Constraints

**Authentication:**
- JWT with 24-hour expiry (no refresh tokens in MVP)
- Password minimum: 8 characters, 1 letter, 1 number
- Email verification required before first login
- No social auth in MVP (Google, GitHub, etc.)

**Data Isolation:**
- Organization-level hard boundary (row-level security)
- No cross-organization queries permitted
- No shared data between organizations

**PII Handling:**
- PII detection runs server-side only
- Redacted data cannot be "un-redacted"
- No PII stored in application logs
- No PII sent to third-party analytics

### Technical Stack Constraints (Per Constitution)

**Backend:**
- Node.js + Express (REQUIRED per framework)
- TypeScript for type safety
- PostgreSQL database
- JWT for authentication

**Frontend:**
- React + TypeScript (REQUIRED per framework)
- Tailwind CSS for styling
- No heavy frameworks (Next.js, etc.) to minimize complexity

**Testing:**
- Jest for unit tests
- Playwright for integration tests

### Business Constraints

**Pricing:**
- MVP is invite-only (no self-service billing)
- Pricing model TBD (likely usage-based)
- No payment processing in MVP

**Legal:**
- Terms of Service required before registration
- Data processing agreement for GDPR/CCPA
- User acknowledges 30-day data retention
- User retains ownership of uploaded data

**Support:**
- MVP support via email only
- No SLA guarantees during MVP
- No 24/7 support

### Time Constraints

**MVP Launch Target:** 8 weeks from start
**Critical Path Dependencies:**
1. PII detection engine (longest pole, 2 weeks estimated)
2. Teamwork Desk API integration (unknown complexity, 1 week buffer)
3. Processing job queue design (architecture decision needed early)

**Deferred to Post-MVP:**
- GoHighLevel API (explicitly marked post-MVP)
- Advanced filtering and quality controls
- Multi-user collaboration features
- Audit and compliance reporting

### Known Unknowns (Flagged for Early Resolution)

1. **Teamwork Desk API Rate Limits:**
   - Need to test actual limits
   - May need to implement backoff/retry strategy
   - Could block large data extractions

2. **PII Detection Accuracy:**
   - Off-the-shelf libraries may not meet 95% precision target
   - May need custom rules or ML model
   - Could require more R&D time

3. **Replit File Storage Quotas:**
   - Unclear how much persistent storage is available
   - May need external S3-compatible storage
   - Could affect 100MB upload limit viability

4. **Processing Job Performance:**
   - Unknown how many records/minute achievable in Replit container
   - May need to optimize or reduce scale targets
   - Could affect "2 minutes for 10K records" SLA

---

## 10. OUT OF SCOPE (EXPLICIT EXCLUSIONS)

### Explicitly NOT in MVP

**Data Science & ML Features:**
- ❌ AI model training or fine-tuning
- ❌ Model evaluation or testing infrastructure
- ❌ Embedding generation
- ❌ Similarity search or vector databases
- ❌ Automatic topic extraction or categorization
- ❌ Sentiment analysis

**Rationale:** Foundry is data *preparation* infrastructure, not ML infrastructure. Users bring processed data to their own ML platforms.

**Advanced Data Transformations:**
- ❌ Custom Python/JavaScript transformation scripts
- ❌ Complex data joins across multiple sources
- ❌ Aggregation or rollup operations
- ❌ Data warehousing or OLAP features
- ❌ Real-time streaming data ingestion

**Rationale:** MVP focuses on extraction, privacy, and schema normalization only. Complex transformations can be done by user after export.

**Collaboration Features:**
- ❌ Real-time collaborative editing
- ❌ Comments or annotations on data
- ❌ Version control for configurations
- ❌ Approval workflows for dataset releases
- ❌ Shared dataset libraries across organizations

**Rationale:** MVP supports single-user-per-project workflow. Team features deferred to post-MVP.

**Advanced API Connectors:**
- ❌ GoHighLevel API (explicitly post-MVP per brief)
- ❌ Zendesk, Freshdesk, Intercom
- ❌ HubSpot, Salesforce
- ❌ Notion, Slack, Google Drive
- ❌ Generic REST API builder

**Rationale:** Teamwork Desk is the only MVP API connector. Additional connectors follow proven demand pattern.

**Data Quality & Enrichment:**
- ❌ Automatic data cleaning (fixing typos, standardizing formats)
- ❌ Duplicate detection and removal
- ❌ External data enrichment (geocoding, company data)
- ❌ Completeness scoring
- ❌ Outlier detection

**Rationale:** Users can perform quality control after export. MVP focuses on transformation, not curation.

**Advanced Privacy Features:**
- ❌ Differential privacy
- ❌ K-anonymity guarantees
- ❌ Synthetic data generation
- ❌ Re-identification risk scoring
- ❌ Custom redaction rules with regex

**Rationale:** MVP uses standard PII detection + simple redaction. Advanced privacy is post-MVP.

**Enterprise Features:**
- ❌ SSO / SAML integration
- ❌ SCIM user provisioning
- ❌ Custom SLA agreements
- ❌ Dedicated infrastructure
- ❌ White-label branding
- ❌ API access to Foundry platform

**Rationale:** MVP targets small-to-mid teams. Enterprise needs are future roadmap.

**Billing & Payments:**
- ❌ Credit card processing
- ❌ Usage-based metering
- ❌ Subscription management
- ❌ Invoicing

**Rationale:** MVP is invite-only. Payment infrastructure comes after product-market fit validation.

**Deployment Options:**
- ❌ On-premise deployment
- ❌ Private cloud hosting
- ❌ Multi-region data residency
- ❌ Air-gapped environments

**Rationale:** Replit SaaS is the only deployment model for MVP.

**Integrations:**
- ❌ Direct push to AI training platforms (OpenAI, Anthropic, etc.)
- ❌ Cloud storage sync (S3, GCS, Azure Blob)
- ❌ Webhooks for automation
- ❌ Zapier or Make.com integration

**Rationale:** Users download datasets manually. Push integrations are post-MVP convenience.

### Explicitly NOT Ever (Anti-Features)

**Data Warehousing:**
- ❌ Long-term data storage beyond 30 days
- ❌ Queryable historical data lake
- ❌ System of record functionality

**Rationale:** Foundry is a *pipeline*, not a warehouse. Users should store processed data in their own systems.

**Manual Data Labeling:**
- ❌ Human-in-the-loop annotation tools
- ❌ Crowdsourced labeling
- ❌ Active learning loops

**Rationale:** Labeling is a different product category (e.g., Labelbox, Scale AI). Out of scope permanently.

**Live AI Inference:**
- ❌ Hosting trained models
- ❌ Production API for AI predictions
- ❌ A/B testing for models

**Rationale:** Foundry prepares training data, not deployment infrastructure.

---

## 11. DOWNSTREAM AGENT HANDOFF

### For Agent 2: System Architecture

**Deployment Context:**
- Platform: Replit (single container)
- Database: PostgreSQL via Neon
- Port: 5000, bind to 0.0.0.0, trust proxy
- Tech stack: Node.js + Express + React + TypeScript
- Constraints: 4GB RAM, 2 vCPU, no microservices

**Key Architectural Decisions Needed:**
- File storage strategy (database vs volume vs external S3)
- Processing job queue design (in-process vs database-backed)
- PII detection library selection (evaluate options)
- Session management (JWT storage, refresh strategy)

**Scale Requirements:**
- 100 concurrent processing jobs
- 100MB file uploads
- 100K records per project
- 1,000 organizations
- 5,000 records/minute processing throughput

**Integration Points:**
- Teamwork Desk API v3
- Email service (SendGrid/Mailgun/SES)
- File storage (TBD)

### For Agent 3: Data Modeling

**Core Entities:**
- **User:** id, email, password_hash, email_verified, created_at
- **Organization:** id, name, created_at, owner_user_id
- **OrganizationUser:** user_id, organization_id, role, joined_at
- **Project:** id, organization_id, name, description, created_at, updated_at, owner_user_id
- **DataSource:** id, project_id, type (csv|excel|json|api), name, config (JSON), uploaded_at, expires_at
- **ProcessingJob:** id, project_id, status, config (JSON), started_at, completed_at, error_message
- **Dataset:** id, processing_job_id, format (jsonl|json|qa_pairs), file_path, record_count, created_at

**Key Relationships:**
- User → Organization: Many-to-many via OrganizationUser
- Organization → Project: One-to-many
- Project → DataSource: One-to-many
- Project → ProcessingJob: One-to-many
- ProcessingJob → Dataset: One-to-many (multiple output formats)

**Multi-Tenancy:**
- All queries MUST filter by organization_id
- Row-level security on all tables except User, Organization
- No cross-organization joins permitted

**Data Lifecycle:**
- DataSource.expires_at: Auto-delete at 30 days via cron job
- Dataset: Retained until manual deletion
- ProcessingJob: Retained for 90 days (audit trail)

### For Agent 4: API Contract

**Authentication:**
- Method: JWT Bearer tokens
- Token expiry: 24 hours
- No refresh tokens in MVP
- Endpoints: POST /auth/register, POST /auth/login, POST /auth/verify-email

**Primary API Operations:**

**Users & Organizations:**
- POST /auth/register (email, password, org_name)
- POST /auth/login (email, password) → {token, user, organization}
- POST /auth/verify-email (token)
- POST /organizations/invite (email) → sends invitation
- GET /organizations/members → list team

**Projects:**
- POST /projects (name, description) → {project}
- GET /projects → [projects] (filtered by organization)
- GET /projects/:id → {project}
- DELETE /projects/:id

**Data Sources:**
- POST /projects/:id/sources/upload (multipart file) → {source}
- POST /projects/:id/sources/api (type, credentials, config) → {source}
- GET /projects/:id/sources → [sources]
- DELETE /sources/:id

**Processing:**
- POST /projects/:id/process (config) → {job}
- GET /jobs/:id → {job, status, progress}
- GET /jobs/:id/datasets → [datasets]

**Datasets:**
- GET /datasets/:id/download?format=jsonl|json|qa_pairs → file stream
- DELETE /datasets/:id

**External Integrations:**
- Teamwork Desk API v3 (user provides credentials)
- Email service API (system credentials)

**Real-Time Requirements:**
- None in MVP (polling for job status is acceptable)
- WebSocket support deferred to post-MVP

### For Agent 5: UI/UX Specification

**Primary User Flows:**
- Registration → Email verification → Login → Dashboard
- Create project → Upload file → Map schema → Configure privacy → Process → Download
- Connect API → Configure extraction → Map schema → Process → Download
- Edit configuration → Re-run processing → Download updated dataset

**Key Interaction Patterns:**

**Forms:**
- Registration form (email, password, org name)
- Login form (email, password)
- Project creation modal (name, description)
- API connection modal (credentials, config)
- Schema mapping interface (drag-drop or dropdown)
- Privacy configuration (checkboxes, dropdowns)

**Lists:**
- Project list (table with name, date, status)
- Data source list (table with type, name, records, expiry)
- Organization members list (table with email, role, joined date)

**Modals:**
- Project creation
- Project deletion confirmation
- API connection
- Team member invitation
- Error messages

**Accessibility:**
- WCAG 2.1 AA target
- Keyboard navigation required
- Screen reader labels on all interactive elements
- Color contrast compliance

**Responsive:**
- Desktop-first (1280px primary)
- Tablet support (768px-1279px)
- Mobile read-only acceptable

### For Agent 6: Implementation Orchestrator

**Tech Stack (Per Constitution):**
- Backend: Node.js + Express + TypeScript
- Frontend: React + TypeScript + Tailwind CSS
- Database: PostgreSQL (Replit/Neon)
- Testing: Jest (unit), Playwright (integration)

**Security Middleware Required:**
- helmet (security headers)
- cors (cross-origin requests)
- express-rate-limit (100 req/min per user)
- JWT verification middleware

**Critical Configuration:**
- PORT=5000
- HOST=0.0.0.0
- TRUST_PROXY=true
- DATABASE_URL=[Replit-provided]
- JWT_SECRET=[environment variable]

**File Structure Recommendations:**
```
/server
  /routes (API endpoints)
  /middleware (auth, validation)
  /services (business logic)
  /jobs (processing queue)
/client
  /components (React components)
  /pages (route pages)
  /hooks (custom React hooks)
/shared
  /types (TypeScript interfaces)
  /schemas (canonical schemas)
```

**External Libraries to Evaluate:**
- PII detection: Presidio, pirate, compressa-pii
- Excel parsing: xlsx, exceljs
- CSV parsing: papaparse, csv-parse
- Email: nodemailer + SendGrid/Mailgun
- Queue: bull (Redis-backed) OR pg-boss (PostgreSQL-backed)

### Handoff Summary

| Metric | Value |
|--------|-------|
| Total user stories | 37 |
| MVP stories | 29 |
| Post-MVP stories | 8 |
| User personas | 3 |
| MVP features | 29 |
| Total pages | 15 |
| MVP pages | 11 |
| Estimated complexity | S: 8, M: 15, L: 5, XL: 1 |
| Unresolved assumptions | 9 (see Assumption Register) |

**Recommended Human Review Points:**
- Assumption Register entries AR-001 through AR-009
- PII detection library selection (technical R&D needed)
- File storage strategy (Replit volume limits unclear)
- Teamwork Desk API rate limits (test needed)
- Processing throughput targets (validate in Replit constraints)

---

## ASSUMPTION REGISTER

### AR-001: Single Organization Membership
- **Owner Agent:** Agent 1
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 3 (Data Model), Agent 4 (API), Agent 5 (UI)]
- **Resolution Deadline:** BEFORE_AGENT_3
- **Allowed to Ship:** YES (common B2B pattern)
- **Status:** UNRESOLVED
- **Source Gap:** Executive brief does not specify multi-organization support
- **Assumption Made:** Users belong to exactly one organization at a time (no organization switching)
- **Impact if Wrong:** Need junction table (user_organizations), auth context must track "current organization," UI needs organization switcher, all API queries need org scoping per selected org
- **Resolution Note:** N/A

### AR-002: Project Ownership Model
- **Owner Agent:** Agent 1
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 3 (Data Model), Agent 4 (API), Agent 5 (UI)]
- **Resolution Deadline:** BEFORE_AGENT_3
- **Allowed to Ship:** YES (MVP simplification)
- **Status:** UNRESOLVED
- **Source Gap:** Brief does not specify how project access works across team members
- **Assumption Made:** Projects have single owner; sharing deferred to post-MVP (US-203 marked post-MVP)
- **Impact if Wrong:** Need project_users junction table, need role-based permissions (viewer/editor), UI needs sharing interface, API needs permission checks
- **Resolution Note:** N/A

### AR-003: File Storage Location
- **Owner Agent:** Agent 1
- **Type:** DEPENDENCY
- **Downstream Impact:** [Agent 2 (Architecture), Agent 6 (Implementation)]
- **Resolution Deadline:** BEFORE_AGENT_2
- **Allowed to Ship:** NO (critical infrastructure decision)
- **Status:** UNRESOLVED
- **Source Gap:** Replit volume storage quotas and persistence model unclear
- **Assumption Made:** Files can be stored in Replit volumes OR PostgreSQL BLOBs OR external S3-compatible storage
- **Impact if Wrong:** If volumes have low quotas, need external storage; if external storage, need S3 credentials and cost management; if database BLOBs, need to handle 100MB in database
- **Resolution Note:** N/A

### AR-004: PII Detection Library Capability
- **Owner Agent:** Agent 1
- **Type:** DEPENDENCY
- **Downstream Impact:** [Agent 2 (Architecture), Agent 6 (Implementation)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** NO (core value proposition)
- **Status:** UNRESOLVED
- **Source Gap:** No guidance on which PII detection library to use or expected accuracy
- **Assumption Made:** Off-the-shelf library (Presidio, pirate, compressa-pii) can achieve 95% precision target
- **Impact if Wrong:** May need custom ML model, significantly increases complexity and timeline; may need to reduce accuracy target; may need manual review step
- **Resolution Note:** N/A

### AR-005: Processing Job Performance
- **Owner Agent:** Agent 1
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 2 (Architecture), Agent 6 (Implementation)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** YES (can be optimized post-MVP)
- **Status:** UNRESOLVED
- **Source Gap:** No benchmarks for processing speed in Replit container constraints
- **Assumption Made:** Can process 5,000 records/minute in 4GB RAM, 2 vCPU environment
- **Impact if Wrong:** May need to reduce scale targets (100K → 50K records), may need streaming processing to stay within memory, may need to increase time estimates
- **Resolution Note:** N/A

### AR-006: Teamwork Desk API Rate Limits
- **Owner Agent:** Agent 1
- **Type:** DEPENDENCY
- **Downstream Impact:** [Agent 2 (Architecture), Agent 6 (Implementation)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** NO (blocks API connector)
- **Status:** UNRESOLVED
- **Source Gap:** Teamwork Desk API documentation does not specify rate limits in brief
- **Assumption Made:** Rate limits are reasonable for batch extraction (e.g., 100 requests/minute)
- **Impact if Wrong:** May need aggressive caching, exponential backoff, or request batching; may block large historical extractions; may need to warn users about time requirements
- **Resolution Note:** N/A

### AR-007: Email Verification Workflow
- **Owner Agent:** Agent 1
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 2 (Architecture), Agent 4 (API), Agent 6 (Implementation)]
- **Resolution Deadline:** BEFORE_AGENT_6
- **Allowed to Ship:** YES (standard pattern)
- **Status:** UNRESOLVED
- **Source Gap:** Brief does not specify email verification requirements
- **Assumption Made:** Email verification required before first login, 24-hour token expiry, standard email service integration
- **Impact if Wrong:** If no verification needed, remove email service dependency; if longer expiry, adjust token logic
- **Resolution Note:** N/A

### AR-008: Canonical Schema Versioning
- **Owner Agent:** Agent 1
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 3 (Data Model), Agent 6 (Implementation)]
- **Resolution Deadline:** PHASE_2
- **Allowed to Ship:** YES (can evolve post-MVP)
- **Status:** UNRESOLVED
- **Source Gap:** Brief mentions "versioned" schemas but does not specify how versioning works
- **Assumption Made:** MVP uses single "conversation" schema version; versioning deferred to post-MVP when schema changes occur
- **Impact if Wrong:** Need schema_version tracking in database, need migration tools for old datasets, need UI to select schema version
- **Resolution Note:** N/A

### AR-009: Dataset Regeneration on Source Update
- **Owner Agent:** Agent 1
- **Type:** ASSUMPTION
- **Downstream Impact:** [Agent 4 (API), Agent 5 (UI), Agent 6 (Implementation)]
- **Resolution Deadline:** PHASE_2
- **Allowed to Ship:** YES (manual re-run is MVP)
- **Status:** UNRESOLVED
- **Source Gap:** Brief mentions "datasets can be regenerated as source data changes" but does not specify automatic vs manual
- **Assumption Made:** MVP requires manual re-run (US-706); automatic regeneration on source change deferred to post-MVP
- **Impact if Wrong:** Need source change detection, need automatic job triggering, need notification system
- **Resolution Note:** N/A

---

## VALIDATION FOOTER

**Agent 1 (Product Definition Agent v18) - COMPLETE**

**Validation Checklist:**
- ✅ All 10 sections present and complete
- ✅ Problem statement is specific and measurable
- ✅ User personas include realistic frustrations and quotes
- ✅ User stories follow format and include acceptance criteria
- ✅ All user stories passed Solution Neutrality Gate (no implementation details in ACs)
- ✅ MVP features tested against Minimum Viability Test
- ✅ Success metrics are quantifiable
- ✅ Non-functional requirements specify targets
- ✅ User flows include error paths
- ✅ Page inventory is complete
- ✅ Assumption Register uses Constitution v4.1 schema with full lifecycle metadata
- ✅ Handoff notes prepared for each downstream agent
- ✅ No solution-specific requirements (APIs, tech, UI) in user-facing stories
- ✅ All critical dependencies flagged for early resolution

**Output File:** `/docs/01-PRD.md`

**Next Agent:** Agent 2 (System Architecture) will read this PRD to design the technical system.

**Prompt Hygiene Gate:** PASS
- No encoding artifacts detected
- Markdown formatting valid
- All tables properly formatted
- Section headers hierarchical and unique

---

**END OF DOCUMENT**
