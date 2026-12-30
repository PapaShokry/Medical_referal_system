# **ERC Medical Referral System — Complete Spec-Driven Development Package (v1.0)**

*Egyptian Red Crescent (ERC) — Health & Care Department · Gaza Crisis Response Medical Points*  
This document contains the complete, not shortened, 6-file Spec-Driven Development (SDD) engineering specification for the ERC Medical Referral System. It provides the single source of truth for engineering teams and AI coding agents to implement the application without ambiguity, replacing manual spreadsheet tracking with a unified PostgreSQL-backed web platform.

## **Master File Hierarchy & Cross-Citation Map**

* **specs/00\_SYSTEM\_MAP.md \[SPEC-00\]:** System Scope, Operational Context, Plain-English Dictionary, Repository Tree, Roles & Tech Stack.  
* **specs/01\_WORKFLOW\_AND\_RULES.md \[SPEC-01\]:** Clinical Acuity, 20-Row State Machine (S01–S20), Multi-Booking Rules, and 14 Given/When/Then Acceptance Scenarios.  
* **specs/02\_DATA\_BLUEPRINT.md \[SPEC-02\]:** Complete PostgreSQL Relational Schema (10 Tables), Constraints, Indexes, and Live gspread Lookup Contract.  
* **specs/03\_SCREENS\_AND\_ACTIONS.md \[SPEC-03\]:** 7 UI Screens, 14-Col SharePoint & 10-Col Email Exports, WhatsApp Engine, Missing Data Tab & Stratification Analytics.  
* **specs/04\_TECH\_AND\_SECURITY.md \[SPEC-04\]:** Architecture, Row-Level Security (RLS), Signed Storage, 5-Minute Locks, Audit Logging & Cairo Timezone Handling.  
* **specs/05\_BUILD\_ROADMAP.md \[SPEC-05\]:** 28 Implementation Tasks (T-01..T-28), Verification Matrix, and 20-Patient Pilot Protocol.

# **File 1: specs/00\_SYSTEM\_MAP.md — System Map, Scope & Plain-English Reference (\[SPEC-00\])**

## **1\. Purpose & Operational Context**

This system is a bilingual (English LTR and Arabic RTL) medical coordination platform purpose-built for the Egyptian Red Crescent (ERC) Health & Care Department supporting Palestinian casualties in Egypt. It manages the entire lifecycle of medical referrals: clinical report intake, external agency booking, patient notification, appointment reminders, and post-service quality follow-up.  
**Replacement of Legacy Spreadsheet:** The platform replaces the error-prone, fragmented tabs in \`referal\_master\_sheet\` (specifically *Referal\_ERC*, *Follow\_UP*, *Unmatched\_Referrals*, and *MsdPhone*) with a centralized relational database while preserving a secure, read-only integration to the live Google Sheet tab **\`بيانات التواصل الصحي\`**.

## **2\. Plain-English Dictionary with Citation Tags**

* **Patient Profile \[DATA-01\]:** The permanent demographic record of an individual person (name, ID number, date of birth, gender, accommodation centre, building, room, primary/secondary phone numbers, and custom fields). A patient retains one profile across multiple medical episodes.  
* **Referral Ticket \[DATA-02\]:** A discrete medical referral episode belonging to a patient. Initiated either from an ERC clinical report (\`erc\_report\`) or from an external agency notification received without an initial ERC report (\`external\_agency\_no\_report\`).  
* **Clinical Acuity \[RULE-01\]:** The medical triage level assigned by the physician: Emergency (\`حالة طارئة\`, same-day target), Urgent (\`حالة عاجلة\`, \~7 days target), or Routine (\`حالة روتينية\`, standard scheduling).  
* **Requested Service \[DATA-03\]:** An individual diagnostic, therapeutic, or surgical intervention requested within a referral. Each service is individually verified upon follow-up.  
* **Hospital Booking \[DATA-04\]:** A scheduled appointment returned by a partner hospital or agency (facility name, location,  specialty, booked appointment date/time, and the contacting person).  
* **Work Queue \[RULE-02\]:** A distinct operational stage where cases await specific volunteer action (e.g., Ready to Send, Awaiting Booking, Awaiting Patient Notification, Appointment Reminders, Follow-Up, Waiting for New Date, Closed).  
* **Resident Registry Lookup \[DATA-08\]:** An on-demand server-side search querying the live Google Sheet tab \`بيانات التواصل الصحي\` via \`gspread\` using service account credentials to safely match missing phone numbers, IDs, and room allocations.  
* **Contact Lock Lease \[SEC-03\]:** A 5-minute renewable lease applied to a patient when a volunteer initiates contact, preventing concurrent duplicate outreach across active tickets.  
* **Safe Replay / Idempotency \[TECH-03\]:** Unique execution identifiers ensuring repeated CSV imports, exports, or network resubmissions do not create duplicate records or regress verified progress.  
* **Append-Only Audit Log \[SEC-04\]:** An immutable record capturing every entity modification, previous/new state, actor identity, timestamp, and mandatory written justifications for state overrides.

## **3\. Repository Structure & Tech Stack**

The application codebase is structured as a modern full-stack monorepo:

* **specs/:** SDD markdown files (\`00\_SYSTEM\_MAP.md\` through \`05\_BUILD\_ROADMAP.md\`).  
* **src/:** React 18 \+ TypeScript \+ Vite frontend, utilizing Tailwind CSS for bidirectional styling (\`dir="ltr"\` / \`dir="rtl"\`).  
* **api/:** Vercel serverless functions handling Google Sheets registry lookups and export generation.  
* **supabase/:** Database migrations, RLS policies, stored functions, and SQL validation tests.

**Team Roles & Permissions \[SEC-01\]:** All operational volunteers possess equal core permissions across intake, outreach, exports, and analytics to maximize agility during crisis operations. Individual authentication ensures exact attribution on all audit entries. System Leads manage user provisioning and review supervisor-flagged cases.  
**Required Environment Variables (.env):**

* \`VITE\_SUPABASE\_URL\` & \`VITE\_SUPABASE\_ANON\_KEY\`: Public client connection keys, guarded by Postgres RLS.  
* \`DATABASE\_URL\`: Secure pooled PostgreSQL connection string for server-side operations.  
* \`GOOGLE\_SERVICE\_ACCOUNT\_JSON\`: Encrypted service account credentials used exclusively in serverless routes.  
* \`RESIDENT\_SHEET\_ID\` & \`RESIDENT\_TAB\_NAME="بيانات التواصل الصحي"\`: Target Google Sheet parameters.

# **File 2: specs/01\_WORKFLOW\_AND\_RULES.md — Operational Workflow, Queue Rules & Acceptance Scenarios (\[SPEC-01\])**

## **1\. Clinical Acuity & Sorting Formula (\[RULE-01\])**

Every referral captures clinical acuity directly from the ERC medical form:

* **Emergency (حالة طارئة — Red Badge):** Pinned to the top of all queues. Target completion: Same calendar day (Cairo time).  
* **Urgent (حالة عاجلة — Amber Badge):** Secondary priority. Target completion: Within 7 calendar days.  
* **Routine (حالة روتينية — Blue Badge):** Standard queue order. Processed systematically.

**Multi-Level Sorting Hierarchy:** (1) Acuity (\`emergency\` \> \`urgent\` \> \`routine\`), (2) Due status (items with \`due\_at \<= now()\` prioritized), (3) Queue-specific tie-breakers (\`booked\_date ASCending\` in notification queue; fewest daily outreach attempts in reminder queue; \`created\_at ASCedning\` in intake/booking queues).

## **2\. The 20-Row Case State Machine (\[RULE-02\])**

Every referral resides in exactly one active queue. The state transitions are governed by strict business logic:

* **S01 — Standard Intake:** Saves intake form from digitalizing of the report and volunteer add all data or search for past profile; advances to \`ready\_to\_send\`.  
* **S02 — Retroactive Emergency:** Logs case coordinated offline via WhatsApp; captures true historical date; transitions directly to active or follow-up queue.  
* **S03 — External Agency Intake:** Imports booking without prior ERC report (\`source \= external\_agency\_no\_report\`); advances to \`awaiting\_notification\`.  
* **S04 — Export Generation:** Generates 14-col SharePoint or 10-col Email export; referral remains in \`ready\_to\_send\`.  
* **S05 — Mark Batch Sent:** Confirms batch submission to external agency; transitions cases to \`awaiting\_booking\`.  
* **S06 — Commit Booking:** Saves hospital and appointment date; transitions case to \`awaiting\_notification\` (due immediately).  
* **S07 — wa.me Link Open:** Opens pre-filled WhatsApp link in external tab; state remains unchanged.  
* **S08 — Mark WhatsApp Sent:** Records sent message; schedules reminder for tomorrow (Cairo calendar); remains in \`awaiting\_notification\`.  
* **S09 — Failed Call Attempt \[Q2-RESOLVED\]:** Logs unsuccessful call/field attempt; remains due in \`awaiting\_notification\`; records notes on needed follow-up; sets optional \`retry\_date\`.  
* **S10 — Patient Confirms Notification:** Captures confirming person's name and relation; advances to \`appointment\_reminders\` with reminder due on appointment date.  
* **S11 — Appointment-Day Unreached:** Logs call/WhatsApp attempt; combines multiple channels on same day as a single daily attempt; remains due in \`appointment\_reminders\`.  
* **S12 — Attended & Service Completed:** Logs verified patient attendance; captures per-service status; records complaints and mandatory next follow-up date; moves to \`follow\_up\`.  
* **S13 — Did Not Attend / Cancelled:** Records missed appointment and clinical rationale; routes to \`follow\_up\` or \`waiting\_new\_date\`.  
* **S14 — Postponed With New Date:** Archives previous date in booking history; updates appointment date; moves back to \`awaiting\_notification\` (due immediately).  
* **S15 — Postponed Without Date:** Logs delay reason; transitions case to \`waiting\_new\_date\` with periodic agency check reminder.  
* **S16 — Agency Check Outcome:** Logs agency status update; keeps in \`waiting\_new\_date\` or advances to \`awaiting\_notification\` upon receiving date.  
* **S17 — Quality Follow-Up Check:** Logs post-care health status; enforces mandatory \`next\_followup\_date\` if additional care is required; remains in \`follow\_up\`.  
* **S18 — Emergency Queue Transfer:** Reassigns queue location with mandatory clinical justification; recalculates due dates.  
* **S19 — Close Referral:** Requires closure reason; preserves pending service records; transitions case to \`closed\`.  
* **S20 — Reopen Referral:** Restores closed case to target active queue with written justification and newly assigned due date.

## **3\. Multi-Service & Multi-Booking Architecture (\[RULE-03\] / \[Q1-RESOLVED\])**

A referral may contain multiple distinct requested services (e.g., Cardiology Consultation \+ Orthopedic Surgery). Volunteers must verify each service individually during follow-up. Furthermore, if an external agency issues multiple bookings for a single referral, both bookings remain attached to the referral ticket, with the earliest pending booking pinned at the top. The Patient Profile displays a high-visibility badge whenever multiple active referrals exist.

## **4\. 14 Acceptance Test Scenarios (Given / When / Then)**

* **AT-01 (Acuity Pinning):** Given 1 Routine, 1 Urgent, and 1 Emergency case in Ready to Send, when a volunteer opens the queue, the Emergency case appears first, followed by Urgent, then Routine.  
* **AT-02 (Historical Snapshot):** Given a returning patient whose accommodation changed from Building 45 to Building 105, when creating a new referral, the new referral reflects Building 105 while the previous referral preserves Building 45 in its historical snapshot.  
* **AT-03 (Registry Lookup):** Given a patient missing a phone number, when clicking Search \`بيانات التواصل الصحي\`, the backend returns matching records from Google Sheets and populates the field upon confirmation without overwriting existing verified data.  
* **AT-04 (14-Col SharePoint Export):** Given 3 selected referrals, when generating the SharePoint CSV, the system outputs exactly 14 columns formatted in UTF-8 BOM, omitting \`إرفاق قرار التغطية\`.  
* **AT-05 (External Agency Patient Intake):** Given an imported row for a patient lacking an initial ERC report, when committed, the system creates the profile and places the referral directly into Awaiting Patient Notification.  
* **AT-06 (Safe Replay & Idempotency):** Given an agency spreadsheet re-imported after bookings have already been confirmed, when committed, zero duplicate rows are created and confirmed statuses remain untouched.  
* **AT-07 (WhatsApp Engine):** Given a booking for phone \`01037191584\`, when clicking Open WhatsApp, a \`https\://wa.me/201037191584\` link is generated with encoded text. The case status only updates when the user clicks Mark WhatsApp Sent.  
* **AT-08 (Failed Call Attempt):** Given an unreached patient, when a volunteer logs an unanswered call with note "Phone off, retry tomorrow", the case remains due in Awaiting Notification with attempts incremented by 1\.  
* **AT-09 (Multi-Channel Attempt Count):** Given an outreach event combining a phone call and a WhatsApp message on the same day, when saved, today's team attempt count increments by 1 rather than 2\.  
* **AT-10 (Partial Service Completion):** Given a referral with 2 requested services, when Service 1 is marked Completed and Service 2 remains Pending, the referral moves to Follow-Up with Service 2 visibly flagged as pending.  
* **AT-11 (Contact Lease Concurrency):** Given Volunteer A starts contact on Patient X, when Volunteer B opens Patient X, Volunteer B sees an active lock banner and cannot submit contact logs until the 5-minute lease expires.  
* **AT-12 (Supervisor Review & Missing Data):** Given an uncertain referral flagged for review, it appears immediately in the Supervisor Review queue; all profiles missing critical fields appear in the Missing Data tab.  
* **AT-13 (Postponement Date History):** Given an appointment postponed with a new date, the previous hospital date is recorded in \`booking\_revisions\` and the referral is flagged as due immediately for patient re-notification.  
* **AT-14 (Mandatory Closure Reason):** Given an attempt to close a referral with pending services, the system blocks closure until a written explanation is supplied for the uncompleted services.

# **File 3: specs/02\_DATA\_BLUEPRINT.md — Data Blueprint, PostgreSQL Schema & gspread Integration (\[SPEC-02\])**

## **1\. Complete PostgreSQL Relational Schema (\[DATA-SCHEMA\])**

The database structure consists of 10 fully normalized tables with foreign keys, constraints, and performance indexes:

* **1\. volunteer\_profiles:** \`id UUID PRIMARY KEY\`, \`full\_name TEXT NOT NULL\`, \`email TEXT NOT NULL UNIQUE\`, \`phone TEXT\`, \`role TEXT DEFAULT 'volunteer'\`, \`is\_active BOOLEAN DEFAULT TRUE\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`.  
* **2\. patients:** \`id UUID PRIMARY KEY DEFAULT gen\_random\_uuid()\`, \`full\_name TEXT NOT NULL\`, \`id\_number TEXT\`, \`gender TEXT CHECK (gender IN ('male', 'female'))\`, \`date\_of\_birth DATE\`, \`age\_years INT\`, \`phone\_primary TEXT\`, \`phone\_secondary TEXT\`, \`accommodation\_centre TEXT NOT NULL\`, \`building\_block TEXT\`, \`apartment\_room TEXT\`, \`custom\_fields JSONB DEFAULT '{}'::jsonb\`, \`normalized\_name TEXT GENERATED ALWAYS AS (lower(regexp\_replace(full\_name, '\\s+', ' ', 'g'))) STORED\`, \`version INT DEFAULT 1\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`, \`updated\_at TIMESTAMPTZ DEFAULT now()\`.  
* **3\. referrals:** \`id UUID PRIMARY KEY DEFAULT gen\_random\_uuid()\`, \`patient\_id UUID REFERENCES patients(id) ON DELETE RESTRICT\`, \`source TEXT CHECK (source IN ('erc\_report', 'external\_agency\_no\_report')) NOT NULL\`, \`acuity TEXT CHECK (acuity IN ('emergency', 'urgent', 'routine')) NOT NULL\`, \`acuity\_reason TEXT\`, \`diagnosis TEXT NOT NULL\`, \`retroactive\_contact\_at TIMESTAMPTZ\`, \`queue TEXT NOT NULL DEFAULT 'ready\_to\_send'\`, \`due\_at TIMESTAMPTZ\`, \`flagged\_for\_review BOOLEAN DEFAULT FALSE\`, \`flag\_note TEXT\`, \`flag\_resolved\_by UUID REFERENCES volunteer\_profiles(id)\`, \`intake\_snapshot JSONB NOT NULL\`, \`version INT DEFAULT 1\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`, \`updated\_at TIMESTAMPTZ DEFAULT now()\`.  
* **4\. report\_attachments:** \`id UUID PRIMARY KEY DEFAULT gen\_random\_uuid()\`, \`referral\_id UUID REFERENCES referrals(id) ON DELETE CASCADE\`, \`storage\_path TEXT NOT NULL\`, \`mime\_type TEXT NOT NULL\`, \`sha256\_hash TEXT NOT NULL\`, \`uploaded\_by UUID REFERENCES volunteer\_profiles(id)\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`.  
* **5\. requested\_services:** \`id UUID PRIMARY KEY DEFAULT gen\_random\_uuid()\`, \`referral\_id UUID REFERENCES referrals(id) ON DELETE CASCADE\`, \`specialty TEXT NOT NULL\`, \`sub\_specialty TEXT\`, \`procedure\_label TEXT NOT NULL\`, \`verification\_status TEXT CHECK (verification\_status IN ('pending', 'completed', 'cancelled')) DEFAULT 'pending'\`, \`verified\_by UUID REFERENCES volunteer\_profiles(id)\`, \`verified\_at TIMESTAMPTZ\`.  
* **6\. bookings:** \`id UUID PRIMARY KEY DEFAULT gen\_random\_uuid()\`, \`referral\_id UUID REFERENCES referrals(id) ON DELETE CASCADE\`, \`hospital\_name TEXT NOT NULL\`, \`specialty TEXT NOT NULL\`, \`booked\_procedure TEXT\`, \`booked\_date TIMESTAMPTZ NOT NULL\`, \`status TEXT CHECK (status IN ('unnotified', 'sent', 'confirmed', 'attended', 'postponed', 'cancelled')) DEFAULT 'unnotified'\`, \`external\_ref TEXT\`, \`revision\_count INT DEFAULT 0\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`.  
* **7\. booking\_revisions:** \`id UUID PRIMARY KEY DEFAULT gen\_random\_uuid()\`, \`booking\_id UUID REFERENCES bookings(id) ON DELETE CASCADE\`, \`previous\_hospital TEXT NOT NULL\`, \`previous\_date TIMESTAMPTZ NOT NULL\`, \`new\_hospital TEXT NOT NULL\`, \`new\_date TIMESTAMPTZ NOT NULL\`, \`reason TEXT NOT NULL\`, \`revised\_by UUID REFERENCES volunteer\_profiles(id)\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`.  
* **8\. contact\_logs:** \`id UUID PRIMARY KEY DEFAULT gen\_random\_uuid()\`, \`patient\_id UUID REFERENCES patients(id) ON DELETE RESTRICT\`, \`referral\_id UUID REFERENCES referrals(id) ON DELETE RESTRICT\`, \`booking\_id UUID REFERENCES bookings(id)\`, \`phase TEXT CHECK (phase IN ('notification', 'reminder', 'followup')) NOT NULL\`, \`channels TEXT\[\] NOT NULL\`, \`narrative TEXT NOT NULL\`, \`retry\_date DATE\`, \`confirmed\_by\_name TEXT\`, \`confirmed\_by\_relation TEXT\`, \`attendance\_status TEXT CHECK (attendance\_status IN ('attended', 'did\_not\_attend', 'postponed'))\`, \`service\_completeness TEXT CHECK (service\_completeness IN ('complete', 'partial', 'none'))\`, \`has\_complaint BOOLEAN DEFAULT FALSE\`, \`complaint\_details TEXT\`, \`next\_followup\_date DATE\`, \`needs\_scheduling BOOLEAN DEFAULT FALSE\`, \`idempotency\_key UUID UNIQUE NOT NULL\`, \`logged\_by UUID REFERENCES volunteer\_profiles(id)\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`.  
* **9\. contact\_locks:** \`patient\_id UUID PRIMARY KEY REFERENCES patients(id) ON DELETE CASCADE\`, \`lease\_token UUID NOT NULL\`, \`held\_by UUID REFERENCES volunteer\_profiles(id) NOT NULL\`, \`acquired\_at TIMESTAMPTZ DEFAULT now()\`, \`expires\_at TIMESTAMPTZ NOT NULL\`.  
* **10\. Batches & Audit Logs:** \`export\_batches\` (\`id UUID PRIMARY KEY\`, \`format TEXT\`, \`total\_rows INT\`, \`exported\_by UUID\`, \`sent\_confirmed\_at TIMESTAMPTZ\`), \`import\_batches\` (\`id UUID PRIMARY KEY\`, \`filename TEXT\`, \`total\_rows INT\`, \`committed\_rows INT\`), \`import\_rows\` (\`id UUID PRIMARY KEY\`, \`batch\_id UUID REFERENCES import\_batches(id)\`, \`raw\_data JSONB\`, \`match\_status TEXT\`, \`patient\_id UUID\`), and \`audit\_logs\` (\`id BIGSERIAL PRIMARY KEY\`, \`table\_name TEXT\`, \`record\_id UUID\`, \`action TEXT\`, \`old\_values JSONB\`, \`new\_values JSONB\`, \`reason TEXT\`, \`actor\_id UUID\`, \`created\_at TIMESTAMPTZ DEFAULT now()\`).

**Key Performance Indexes:** Composite index on \`referrals(queue, acuity, due\_at)\`; indexes on \`patients(id\_number)\`, \`patients(phone\_primary)\`, \`bookings(referral\_id, booked\_date)\`, and \`contact\_logs(patient\_id, created\_at DESC)\`.

## **2\. Live Google Sheets Lookup Contract (\[DATA-GSPREAD\])**

The secure endpoint \`/api/registry-lookup\` queries \`بيانات التواصل الصحي\` via \`gspread\`:

* **Request Payload:**\`{ "query": "Ahmed Mohamed", "search\_type": "name" \| "id" \| "phone" }\`  
* **Sheet Column Mapping:** Column A (\`الاسم الرباعي\`), Column B (\`رقم الهوية\`), Column C (\`الجنس\`), Column D (\`تاريخ الميلاد\`), Column E (\`العمر\`), Column F (\`رقم واتساب مصري\`), Column G (\`رقم تواصل مصري\`), Column H (\`نوع المستفيد\`), Column I (\`مركز الإقامة\`), Column J (\`رقم العمارة\`), Column K (\`رقم الشقة\`).  
* **Response Payload:**\`{ "matches": \[ { "full\_name": "...", "id\_number": "...", "phone\_whatsapp": "...", "phone\_calls": "...", "centre": "...", "building": "...", "room": "..." } \] }\`  
* **UI Application:** Allows 1-click population of missing fields directly into intake or patient edit forms without overwriting confirmed data.

# **File 4: specs/03\_SCREENS\_AND\_ACTIONS.md — Screens, Export Tables, WhatsApp Templates & Analytics (\[SPEC-03\])**

## **1\. Screen-by-Screen UI Blueprint**

* **Screen 1 — Active Queues Board:** Tabbed queue navigation, priority badges, search input, and dedicated Supervisor Review filter toggle.  
* **Screen 2 — Patient Profile & Referral Details:** Master demographics, custom fields manager, multi-referral alert banner, earliest booking card, per-service checkboxes, and report scan viewer.  
* **Screen 3 — Intake & Retroactive Emergency Form:** Patient search, live \`بيانات التواصل الصحي\` lookup, multi-procedure repeater, scan uploader, and retroactive emergency offline-coordination toggle.  
* **Screen 4 — Agency Handoff Workspace:** Export generator (14-column SharePoint CSV and 10-column Email HTML table) with missing-field alerts; agency CSV import mapper with safe replay preview.  
* **Screen 5 — Outreach & Quality Follow-Up Drawer:** 5-minute lease lock indicator, customizable WhatsApp template generator with automated \`+20\` prefixing, failed-call logger with retry calendar, and follow-up survey.  
* **Screen 6 — Missing Patient Data Tab \[SCREEN-MISSING\]:** Filterable table showing all records missing phone, ID, building, or room; 1-click registry lookup; 1-click CSV export for field teams.  
* **Screen 7 — Analytics & Stratification Dashboard \[SCREEN-ANALYTICS\]:** Real-time KPI summary (Total, Pending, Completed, % Completeness, Complaints Count) and stratifications by Accommodation Centre, Hospital, Specialty, and Diagnosis.

## **2\. Export Specifications**

**14-Column SharePoint Export (Excluding إرفاق قرار التغطية):** 1\. \`الاسم الرباعي\`, 2\. \`رقم الهوية\`, 3\. \`الجنس\`, 4\. \`العمر\`, 5\. \`مركز الإقامة\`, 6\. \`رقم العمارة\`, 7\. \`رقم الشقة\`, 8\. \`رقم واتساب\`, 9\. \`رقم هاتف إضافي\`, 10\. \`التشخيص الطبي\`, 11\. \`الخدمة المطلوبة\`, 12\. \`درجة الخطورة\`, 13\. \`تاريخ التقرير الطبي\`, 14\. \`ملاحظات الإحالة\`.  
**10-Column Compact Email Table Export:** 1\. \`م\`, 2\. \`الاسم\`, 3\. \`الهوية\`, 4\. \`العمر/الجنس\`, 5\. \`مركز الإقامة\`, 6\. \`أرقام التواصل\`, 7\. \`التشخيص\`, 8\. \`الخدمة المطلوبة\`, 9\. \`درجة الخطورة\`, 10\. \`ملاحظات\`.

## **3\. WhatsApp Template Engine & Normalization**

Egyptian phone numbers are normalized by stripping leading zeros, spaces, and dashes, and prepending \`20\` (e.g., \`01037191584\` becomes \`201037191584\`). Links open via \`https\://wa.me/\<normalized\_number\>?text=\<encoded\_message\>\`. Messages populate placeholders (\`{{patient\_name}}\`, \`{{hospital\_name}}\`, \`{{appointment\_date}}\`, \`{{appointment\_time}}\`, \`{{specialty}}\`, \`{{instructions}}\`, and \`{{patient\_form\_link}}\`).

# **File 5: specs/04\_TECH\_AND\_SECURITY.md — Technical Architecture, Security & Vercel Deployment (\[SPEC-04\])**

## **1\. Security Architecture & Row-Level Security (\[SEC-01\])**

Public self-signup is disabled in Supabase Auth. Accounts are provisioned exclusively by the System Lead. Anonymous access is strictly revoked on all database tables. Row-Level Security policies ensure all authenticated active volunteers have read/write access to operational records while stamping their authenticated UID into audit logs.

## **2\. Storage, Locks & Auditing (\[SEC-02\], \[SEC-03\], \[SEC-04\])**

* **Private Report Storage \[SEC-02\]:** Clinical scans are stored in a private Supabase bucket (\`erc-medical-reports\`) and accessed via time-limited signed URLs (15-minute expiration) generated on demand.  
* **5-Minute Contact Lease Lock \[SEC-03\]:** When opening outreach on a patient, the system acquires a lease token valid for 5 minutes (\`expires\_at \= now() \+ INTERVAL '5 minutes'\`). Other volunteers are blocked with an active countdown banner.  
* **Optimistic Locking & Audit Trail \[SEC-04\]:** Updates require matching \`version\` integer check constraints. All updates fire Postgres triggers writing changes to the immutable \`audit\_logs\` table.  
* **Cairo Timezone Handling:** Reminders, daily attempt counters, and overdue calculations are strictly evaluated against \`Africa/Cairo\` calendar midnight (\`AT TIME ZONE 'Africa/Cairo'\`).

# **File 6: specs/05\_BUILD\_ROADMAP.md — Implementation Tasks, Test Matrix & 20-Patient Pilot (\[SPEC-05\])**

## **1\. Ordered Implementation Tasks (T-01..T-28)**

* **Milestone 1 — Foundation (T-01 to T-06):** Project scaffolding, Postgres migrations, RLS setup, Auth provisioning, private storage bucket, and serverless gspread bridge.  
* **Milestone 2 — Intake & Queue Management (T-07 to T-12):** Intake form, live registry lookup integration, multi-service repeater, acuity engine, active queue views, and supervisor review filter.  
* **Milestone 3 — Agency Exchange (T-13 to T-17):** 14-column SharePoint CSV exporter, 10-column Email table generator, Mark Sent flow, agency CSV import mapper, and safe replay logic.  
* **Milestone 4 — Outreach & Quality Follow-Up (T-18 to T-23):** 5-minute contact lease lock, WhatsApp template composer, Egyptian number normalizer, failed-call logger, and quality follow-up survey.  
* **Milestone 5 — Missing Data, Analytics & Hardening (T-24 to T-28):** Missing data tab, analytics stratification dashboard, RTL/LTR polish, security audit verification, and deployment to Vercel production.

## **2\. 20-Patient Pilot & Migration Protocol**

Before full operational migration, a pilot cohort of 20 representative patient cases spanning Emergency, Urgent, and Routine acuities is imported into the system. Two volunteers run side-by-side operations for 7 calendar days to validate concurrency locks, agency exports/imports, WhatsApp outreach, and follow-up logging. Upon formal sign-off from the System Lead, legacy sheets are locked to read-only and remaining active referrals are batch-migrated into PostgreSQL.