# Medical Referral System

The Medical Referral System is an ERC Health and Care Department application for coordinating medical referrals for Palestinian casualties in Egypt. It replaces fragmented spreadsheet tracking with a shared operational record for patients, referrals, work queues, hospital bookings, agency exchange, outreach, follow-up, review, and audit.

This repository contains an implementation-ready specification package and the start of a Next.js implementation. The application does not diagnose, prescribe, treat, or automatically message patients.

## Working on this repository

```bash
npm ci && npm run verify   # lint, typecheck and tests, the same commands CI runs
npm run dev                # local app
```

Start with `AGENTS.md` for how the repository is organised, `CONTRIBUTING.md` for the coding standards, `GLOSSARY.md` for the domain language, and `docs/` for architecture, deployment, verification and the decisions behind the design:

- [Architecture](docs/architecture.md)
- [Deployment and environment](docs/deployment.md)
- [Verification: requirements and the tests that prove them](docs/verification.md)
- [Decisions (ADRs)](docs/adr/)
- [Security and data handling](SECURITY.md)
- [Source draft](docs/source-draft.md)

Brand assets are in `public/brand/`: `erc-logo-landscape.png` (750x281) and `erc-logo-highres.png` (2527x791).

## Documentation authority

The resolved specification package is the primary implementation source:

1. [Specification package index](specs/README.md)
2. [Project glossary](GLOSSARY.md)
3. [System scope](specs/shared/system-scope.md)
4. [Domain and data model](specs/shared/domain-and-data-model.md)
5. [Architecture and external services](specs/shared/architecture.md)
6. [Security, privacy, audit, and recovery](specs/shared/security-privacy-recovery.md)
7. [Verification and implementation handoff](specs/shared/verification-handoff.md)

The supplied [source draft](docs/source-draft.md) is the baseline for behavior not contradicted by resolved decisions. The feature specifications contain implementation constraints and testing decisions:

- [Patient intake and identity](specs/features/patient-intake-and-identity.md)
- [Referral lifecycle and queues](specs/features/referral-lifecycle-and-queues.md)
- [Agency exchange](specs/features/agency-exchange.md)
- [Outreach and follow-up](specs/features/outreach-and-follow-up.md)
- [Supervision, localization, and reporting](specs/features/supervision-localization-reporting.md)

## Resolved product scope

### Actors

- **Operational volunteer:** Records and coordinates patient referrals, agency handoffs, outreach, bookings, and follow-up.
- **System Lead:** Provisions accounts, approves consequential identity changes, reviews closure and reopening, and authorizes recovery or deletion.
- **Patient or caregiver:** Supplies information or confirms notification and attendance but does not log in.
- **Hospital or agency:** Exchanges booking and referral information externally.

### Core domains

#### Patient

A person with a stable internal identifier and a reusable Patient Profile.

- A valid patient ID is the only mandatory field for profile creation.
- A patient can have multiple active and historical referrals.
- Exact, consistent patient IDs can match automatically.
- Conflicting, missing, similar, or shared identity evidence requires volunteer or System Lead review.
- Patient matching is separate from referral matching.
- Missing non-identity fields remain visible and can be completed later.

#### Referral

A distinct coordination episode linked to a patient.

- A referral originates from an ERC report or an external agency booking.
- It preserves an intake snapshot.
- It keeps its own diagnosis, requested services, bookings, contact history, and audit history.
- Profile updates do not rewrite earlier referral snapshots.

#### Requested Service

An individual diagnostic or therapeutic service belongs to a referral and is tracked independently.

- Services are verified separately.
- Partial completion moves the referral to Follow-Up while pending services remain visible.
- The system records services and outcomes but does not diagnose or prescribe.

#### Booking

A hospital or agency appointment belongs to a referral.

- A referral can retain multiple bookings.
- Booking revisions preserve previous dates and hospitals.
- The earliest pending booking is highlighted.
- A confirmed booking immediately enters Awaiting Patient Notification.

#### Work Queue

A Work Queue is an operational stage grouping referrals that need a particular action.

The initial queue names are:

- Ready to Send
- Awaiting Booking
- Awaiting Patient Notification
- Appointment Reminders
- Follow-Up
- Waiting for New Date
- Closed

Emergency referrals sort ahead of urgent and routine referrals. Queue sorting also reflects due work and queue-specific ordering. Due-date and daily-attempt calculations use the `Africa/Cairo` calendar.

## Referral lifecycle

The supplied 20-state lifecycle is normative unless an explicit resolved decision narrows it:

| State | Action | Required result |
| --- | --- | --- |
| S01 | Standard intake | Save report and patient information; enter Ready to Send |
| S02 | Retroactive emergency | Preserve the offline coordination date; enter the appropriate active or follow-up queue |
| S03 | External agency intake | Record an agency booking without an ERC report; enter Awaiting Patient Notification |
| S04 | Export generation | Generate an export without changing the referral queue |
| S05 | Confirm batch sent | Advance only confirmed dispatched referrals to Awaiting Booking |
| S06 | Commit booking | Save the booking and enter Awaiting Patient Notification immediately |
| S07 | Open WhatsApp link | Open `wa.me` without changing referral state |
| S08 | Mark WhatsApp sent | Record confirmation and schedule an internal cue for the next Cairo calendar day |
| S09 | Failed notification attempt | Record channel, outcome, details, optional retry date, and keep the referral due |
| S10 | Confirm patient notification | Record confirmer name and relationship; enter Appointment Reminders |
| S11 | Appointment-day unreached | Record the attempt; remain due in Appointment Reminders |
| S12 | Attendance and service completion | Record outcomes and follow-up; enter Follow-Up |
| S13 | Did not attend or cancelled | Preserve the outcome and enter Waiting for New Date |
| S14 | Postponed with new date | Preserve the previous booking revision and enter Awaiting Patient Notification |
| S15 | Postponed without date | Enter Waiting for New Date |
| S16 | Agency check outcome | Remain in Waiting for New Date or return to Awaiting Patient Notification on receiving a date |
| S17 | Quality follow-up | Record post-care status; require a next follow-up date when care continues |
| S18 | Emergency transfer | Require written clinical justification and recalculate due dates |
| S19 | Close referral | Require closure reason; preserve pending services only with written explanation; require System Lead review |
| S20 | Reopen referral | Require target active queue, written justification, new due date, and System Lead review |

## Agency exchange

### Agency export

Export is separate from dispatch confirmation.

#### SharePoint CSV

The SharePoint CSV must use UTF-8 with BOM and exactly these 14 columns in order:

1. الاسم الرباعي
2. رقم الهوية
3. الجنس
4. العمر
5. مركز الإقامة
6. رقم العمارة
7. رقم الشقة
8. رقم واتساب
9. رقم هاتف إضافي
10. التشخيص الطبي
11. الخدمة المطلوبة
12. درجة الخطورة
13. تاريخ التقرير الطبي
14. ملاحظات الإحالة

The `إرفاق قرار التغطية` field is excluded.

#### Compact email table

The email HTML table must contain exactly these 10 columns:

1. م
2. الاسم
3. الهوية
4. العمر/الجنس
5. مركز الإقامة
6. أرقام التواصل
7. التشخيص
8. الخدمة المطلوبة
9. درجة الخطورة
10. ملاحظات

Export generation, downloading, and copying do not advance a referral. Volunteers preview completeness and explicitly confirm only referrals actually dispatched. Intentional resends are recorded separately with a reason.

### Agency booking import

Supported inputs are Excel, CSV, pasted email tables, and manual entry.

A confirmed booking requires:

- Patient ID
- Hospital
- Appointment date

Blank imported fields do not erase current values. Conflicting values are shown side by side for a volunteer decision. Identity corrections require System Lead approval.

Import batches use Draft, Under Review, Partially Committed, Completed, or Cancelled states. Replay must skip clear repeats, preserve confirmed progress, and allow outstanding rows to retry without regressing completed rows.

## Patient identity and data ownership

| Information | Authoritative source |
| --- | --- |
| Current demographics and contact details | Latest verified Patient Profile |
| Referral creation details | Referral Intake Snapshot |
| Diagnosis and requested services | Original physician report |
| Hospital and appointment details | External agency or hospital booking |
| Attendance and services received | Patient or caregiver confirmation |
| Supporting demographics | Read-only resident registry, subject to explicit selection |

Volunteers may directly edit phone numbers and accommodation details. Name, patient ID, date of birth, and gender corrections require System Lead approval. Duplicate-profile merges require written justification and System Lead approval. An approved merge preserves linked referrals, bookings, attachments, contacts, and audit history.

The resident registry is a read-only Google Sheets reference. Lookup is server-side. Volunteers compare fields and explicitly select what to apply.

## Outreach and contact concurrency

Outreach is manual and volunteer initiated. The system never sends patient messages automatically.

- Egyptian phone numbers are normalized for `wa.me` by removing spaces and dashes, replacing an optional leading zero with country code `20`, and encoding the message.
- Opening a WhatsApp link does not change referral state.
- Marking WhatsApp sent records the volunteer confirmation and an internal reminder cue.
- Phone calls and WhatsApp attempts on the same Cairo calendar day count as one daily attempt.
- Failed attempts retain channel, outcome, details, retry date, actor, and timestamp.
- Notification confirmation records the confirmer's name and relationship.
- Appointment reminders become due on the appointment date.

Starting contact creates a shared patient-level lock. The lock prevents duplicate outreach and unrelated editing. It remains active after five minutes rather than silently expiring. The initiating volunteer is notified; a System Lead can recover or reassign it with a recorded reason while preserving unfinished attempt data.

## Security, privacy, and audit

- Public self-signup is disabled.
- A System Lead provisions accounts.
- Only active authorized users access operational records.
- Server and database authorization are required; UI restrictions alone are insufficient.
- Exposed Supabase tables use row-level security.
- Service-role and secret keys remain server-side and are never browser-visible.
- Authorization is based on active application roles, not editable user metadata.
- Audit events retain actor, timestamp, previous value, new value, entity, action, and applicable reason.
- Audit history remains available when a record is explicitly deleted.
- Patient records are retained indefinitely as an operational decision.
- Only a System Lead may authorize deletion.
- Recovery Point Objective is up to 24 hours.
- Recovery Time Objective is up to 24 hours.
- Quarterly restore testing is owned by the System Lead.

Clinical attachments use Google Drive server-side credentials and static, non-expiring link access. Active volunteers may upload, view, or download; System Leads may view or download. Possession of a static link bypasses application authorization, so the application audits its controlled actions but cannot revoke or observe direct link access after exposure.

Never place real patient records, credentials, attachment links, or production exports in source control or public issue content.

## User experience

The application should provide:

- Queue board with acuity, due-work, and state filters
- Patient search and profile view
- Referral intake and editing
- Missing-data view
- Agency export and booking-review workspace
- Outreach and contact-history views
- System Lead supervisor-review queue
- Operational analytics
- Activity and audit history
- English and Arabic UI with LTR and RTL layouts
- Responsive layouts and basic browser accessibility

Language selection must not alter patient or referral data. Status is conveyed through text and icons as well as color.

Analytics show queue totals, aging, outcomes, and operational breakdowns. The first release does not require formal WCAG conformance or per-volunteer productivity/SLA dashboards.

## Planned architecture

- **Frontend:** Next.js, React, and TypeScript
- **Application data and auth:** Supabase Auth and Postgres
- **Hosting direction:** Vercel, initially using a Vercel-provided domain
- **Redis:** Optional cache-only operational projection layer
- **Attachment storage:** Google Drive with server-side credentials
- **Resident registry:** Read-only Google Sheets integration

Supabase/Postgres is the durable source of truth. Redis must never be authoritative. Redis data must not contain secrets, tokens, attachments, or signed URLs. If Redis is unavailable, the application falls back to Supabase.

The planned future data volume is approximately 1,000 patient files with multiple referrals. This is a scale context, not authorization to ingest real patient files.

## Repository structure

```text
.
├── src/
│   ├── app/                 Next.js routes, layout, and styles
│   └── lib/                 Domain rules and Supabase clients
├── supabase/
│   ├── migrations/          Database and RLS migration history
│   └── config.toml          Local Supabase project configuration
├── specs/
│   ├── features/            Feature-level requirements
│   └── shared/              Cross-cutting requirements
├── GLOSSARY.md              Canonical domain terminology
├── package.json             Pinned application dependencies
└── README.md
```

## Current implementation status

The repository currently contains:

- A Next.js application shell
- A responsive queue dashboard
- Initial referral lifecycle domain functions
- Egyptian phone normalization
- SharePoint 14-column export construction
- Supabase SSR client setup
- An initial Supabase schema and RLS migration
- Unit tests for lifecycle and export domain behavior
- A shared desktop/tablet/mobile navigation shell with distinct Reports, Settings, and Help destinations
- Role-aware System Lead review navigation
- Route-level placeholder surfaces for reports, settings, and support
- Server-backed referral detail data display, booking history, and requested-service history
- Approved referral lifecycle RPC migration with dispatch, booking, postponement, closure, reopening, and audit actions

The UI is not a complete prototype for every approved workflow. Settings,
support, agency exchange, outreach, supervision, attachment, and audit surfaces
still contain prototype-only or disabled controls until environment-backed
persistence and authorization workflows are implemented.

The new referral lifecycle migration
`supabase/migrations/20261231000002_referral_lifecycle_actions.sql` has been
added but must be applied to the configured Supabase project before lifecycle
forms can call it.

Issue [14 — Implement the Medical Referral System from the approved specification package](https://github.com/PapaShokry/Medical_referal_system/issues/14) remains open because the implementation does not yet include the complete workflow set. Remaining work includes patient and referral workflows, agency import/export persistence, outreach, attachments, lock recovery, bilingual UI, supervisor review, analytics, audit screens, and environment-backed integration tests.

## Local setup

### Prerequisites

- Node.js 24 or a compatible supported Node.js release
- npm
- A Supabase project for integration testing
- Supabase CLI only if applying migrations from the local workflow

### Configure

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` to the Supabase project URL.
3. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to a publishable browser key, never a service-role or secret key.
4. Apply the baseline migration in `supabase/migrations/20261230000000_initial_referral_schema.sql`.

Example environment file:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

### Install and run

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`.

Production build:

```powershell
npm.cmd run build
npm.cmd start
```

## Verification

Run the available checks:

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

The complete implementation handoff still requires:

- Unit tests for domain rules and validation
- Integration tests for persistence, authorization, external integrations, and batch behavior
- End-to-end referral workflow tests
- English/LTR and Arabic/RTL tests
- Responsive and browser-accessibility checks
- Supervisor-review and audit-history tests
- Backup and restore validation, including attachment references
- Synthetic fixtures only, with no real patient records or attachment links

## Explicitly excluded operations

The specifications and current implementation do not authorize or include:

- Patient-facing login
- Clinical diagnosis, treatment, triage, or prescription generation
- Automated patient messaging
- Production Supabase, Vercel, Redis, Google Drive, or Google Sheets provisioning
- Real patient-data processing or migration
- Production cutover or custom-domain configuration
- Pilot operations
- Rollback procedures
- Legal-retention determinations
- Formal WCAG conformance certification

## Decision and implementation history

The repository's wayfinding map is [Build an implementation-ready Spec Kit documentation package for the Medical Referral System](https://github.com/PapaShokry/Medical_referal_system/issues/1).

Resolved child decisions are:

- [Set release scope, actors, and operational boundaries](https://github.com/PapaShokry/Medical_referal_system/issues/2)
- [Resolve referral lifecycle and queue invariants](https://github.com/PapaShokry/Medical_referal_system/issues/3)
- [Choose feature-spec decomposition and shared-document boundaries](https://github.com/PapaShokry/Medical_referal_system/issues/4)
- [Define patient identity, history, and registry data ownership](https://github.com/PapaShokry/Medical_referal_system/issues/5)
- [Set agency export and import contracts](https://github.com/PapaShokry/Medical_referal_system/issues/6)
- [Set security, privacy, and audit requirements](https://github.com/PapaShokry/Medical_referal_system/issues/7)
- [Set clinical attachment access and signed-URL policy](https://github.com/PapaShokry/Medical_referal_system/issues/12)
- [Define outreach, reminders, and contact-attempt behavior](https://github.com/PapaShokry/Medical_referal_system/issues/8)
- [Define user experience, localization, and reporting requirements](https://github.com/PapaShokry/Medical_referal_system/issues/9)
- [Set verification, pilot, and implementation handoff criteria](https://github.com/PapaShokry/Medical_referal_system/issues/10)
- [Set patient-data retention and recovery targets](https://github.com/PapaShokry/Medical_referal_system/issues/13)
- [Define Redis role in planned architecture](https://github.com/PapaShokry/Medical_referal_system/issues/15)
