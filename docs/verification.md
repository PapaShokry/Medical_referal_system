# Verification

What proves which requirement, what has no test yet, and where the seams are. Read this before adding a test and before claiming a feature is done.

## End-to-end walkthrough, 31 December 2026

Run against the live deployment and the real database, signed in through the new sign-in route as a synthetic volunteer and then as a synthetic System Lead:

1. Sign in → dashboard as the volunteer.
2. Patient intake form → patient and referral created through `create_patient_referral`, with an audit event.
3. Dashboard showed the counts and the row with an Arabic queue badge.
4. Referral workspace showed the intake snapshot, both pending services and the audit history.
5. Confirm dispatch → queue moved to Awaiting Booking.
6. Close with a written reason → queue stayed in place and a closure review request was created.
7. Signed in as the System Lead, opened the review queue, approved → the referral moved to Closed and the queue emptied.

Both synthetic accounts and every row they produced were deleted afterwards; the database is back to schema with zero rows.

## Rendered language and width pass, 31 December 2026

Signed in against the live deployment, every route was loaded at **1440, 1024, 768 and 390** wide in **Arabic (RTL)** and checked for horizontal overflow and for the correct `dir` and `lang`. All eight routes returned 200 at all four widths with no horizontal overflow; the same was then done in English (LTR) at 390 and 1440.

Two defects were found and fixed in this pass:

- Below 768px the header squeezed the search field to zero width, so it disappeared between the language, notification and menu controls. It now wraps onto its own full-width row.
- The sign-in page rendered inside the application shell, so a signed-out visitor saw the sidebar and a greeting. A visitor with no session now gets the bare page.

## Placeholder routes

`/agency`, `/outreach`, `/settings` and `/support` are static mockups: they query nothing. Outreach shows a hard-coded patient with a fixed timestamp and disabled buttons; agency has no export or booking import wired. They are named here so that "every route renders" is not mistaken for "every route works".

## Identity rules, and where each one lives

Ported from the ERC registration form. The application refuses bad input with a readable message; the database refuses it even if something else writes. "Pure" means `src/lib/identity-domain.ts`, tested in `identity-domain.test.ts`; "SQL" means enforced by the database and tested in `test/db/identity.test.ts`.

| Rule | Pure | Form | SQL |
| --- | --- | --- | --- |
| Palestinian ID: nine digits, not `000000000`, Luhn with weights 1,2,1,2,1,2,1,2,1, product above nine minus nine, total divisible by ten | yes | `pattern`, `maxLength` | `is_valid_palestinian_id` + `patients_palestinian_id_valid` check, and the intake RPC raises |
| Full name: at least four words, every word Arabic letters only | yes | — | not enforced (names are free text in the database) |
| Egyptian mobile: `01[0125]` plus eight digits | yes | `pattern` | not enforced |
| Date of birth: real calendar date, not in the future on the Cairo calendar | yes, with today injected | `type="date"` | not enforced |
| Text fields: control characters stripped, trimmed, maximum length refused rather than truncated | yes | `maxLength` | column types and lengths |
| Residence centre, beneficiary type and sex come from the form's own lists | yes | `select` | not enforced (stored as text) |
| Arabic comparison key for duplicate detection | yes, `arabicComparisonKey` | — | `arabic_name_key` in a trigger, stored in `patients.name_key`, indexed |

The comparison key is never displayed and never replaces the stored name: the trigger writes it from `name` on insert and on any name change, so two spellings of one name share a key while each row keeps exactly what was typed.

## How verification runs

```bash
npm run verify   # eslint, tsc --noEmit, vitest
```

CI runs the same three on every push and pull request (`.github/workflows/ci.yml`). A change is verified when those are green; a Vercel build alone only proves it compiles.

## Seams

A seam is the public boundary a test observes behaviour through. This project tests at two, both cheap and both independent of the database:

1. **The domain modules** — `src/lib/referral-domain.ts` and `src/lib/patient-domain.ts`, called as functions. This is where queue transitions, patient matching, phone normalisation and the two agency export shapes are proven (ADR 0003).
2. **The rendered application shell** — `src/components/app-shell.tsx` rendered to static markup, which proves navigation, role-gated destinations and the signed-in identity without a browser.

3. **The database** — `test/db/` runs the real migrations against PGlite, a real Postgres in WebAssembly, and drives the RPC functions as a volunteer, as a System Lead and as an inactive user. This is the seam for anything that spans rows: the lifecycle RPC, the intake RPC, the review decision and the policies.

Deliberately not seams: server actions (they need a Next.js request context) and page components (they read Supabase). Behaviour that only exists there is listed below as untested, not as covered.

## Lifecycle states (spec: referral-lifecycle-and-queues)

The 20 states are normative. Nine are exercised today, seven of them at the database layer where they actually run.

| State | Requirement | Proven by |
| --- | --- | --- |
| S01 | Standard intake creates patient and referral, enters Ready to Send | `test/db/intake.test.ts` — "creates a patient, a Ready to Send referral, its services and an audit event", plus the refusals for a blank patient ID and an invalid severity |
| S02 | Retroactive emergency preserves the offline coordination date | **No test.** |
| S03 | External agency intake enters Awaiting Patient Notification | **No test.** |
| S04 | Export generation keeps the referral in Ready to Send | `referral-domain.test.ts` — "keeps export in Ready to Send until dispatch is confirmed" |
| S05 | Only confirmed dispatch advances to Awaiting Booking | `referral-domain.test.ts` — "does not confirm dispatch for a referral outside Ready to Send" (refusal side) and the S04 test (success side) |
| S06 | Committing a booking enters Awaiting Patient Notification | `referral-domain.test.ts` — "commits a booking from Awaiting Booking into Awaiting Patient Notification", plus the refusal in "rejects lifecycle actions outside their source queue" |
| S07 | Opening a `wa.me` link does not change state | Phone normalisation is tested ("normalizes Egyptian mobile numbers for wa.me"); the no-state-change rule is **not** tested. |
| S08 | Marking WhatsApp sent records confirmation and cues the next Cairo day | **No test.** |
| S09 | Failed attempt records channel, outcome, retry date and stays due | **No test.** |
| S10 | Confirming notification records confirmer and enters Appointment Reminders | **No test.** |
| S11 | Appointment-day unreached records the attempt and stays due | **No test.** |
| S12 | Attendance and per-service outcomes enter Follow-Up | **No test.** |
| S13 | Did not attend or cancelled enters Waiting for New Date | **No test.** |
| S14 | Postponement with a new date returns to Awaiting Patient Notification | `referral-domain.test.ts` — "returns postponements with a date to notification and without a date to waiting" |
| S15 | Postponement without a date enters Waiting for New Date | Same test as S14 |
| S16 | Agency check outcome stays or returns to notification on a date | **No test.** |
| S17 | Quality follow-up requires a next date while care continues | **No test.** |
| S18 | Emergency transfer requires written clinical justification | **No test.** |
| S19 | Closure requires a reason; pending services need a written explanation; review is created and the queue closes on approval | `referral-domain.test.ts` — "requires a reason to close a referral with pending services" and "preserves pending services and creates review when closure is explained"; `test/db/lifecycle.test.ts` — the refusal, the closure request keeping the referral in Follow-Up with its pending service, and approval closing it |
| S20 | Reopening requires an active target queue, a reason and a due date, and sends the reopening for System Lead review | `referral-domain.test.ts` — "reopens with a target queue and a newly relevant due date", "refuses to reopen without a target active queue"; `test/db/lifecycle.test.ts` — "reopens a closed referral into the requested active queue and asks for review" and "moves a reopened referral to the target queue when a System Lead approves" |

Also normative and **untested**: queue ordering with emergency ahead of urgent ahead of routine, due-date calculation, and the same-day **Contact Attempt** rule across channels on the Cairo calendar.

## Patient identity (spec: patient-intake-and-identity)

| Requirement | Proven by |
| --- | --- |
| An exact, consistent patient ID matches automatically | `patient-domain.test.ts` — "matches an exact, consistent patient ID" |
| Conflicting identity evidence requires review | "requires review when identity evidence conflicts" |
| Name or phone similarity produces candidates, never an automatic merge | "returns name or phone matches as candidates without automatic merging" and "returns uncertain similar names as candidates instead of creating duplicates" |
| A Patient Profile needs a patient ID | "requires profile creation to have a patient ID" |
| Profile changes never rewrite an Intake Snapshot | "preserves source data independently from later profile changes" |
| Patient and referral matching are separate decisions | **No test.** |
| Identity corrections need approval | `test/db/policies.test.ts` — a volunteer's change to a name is refused, a volunteer's change to a residence is allowed, and a System Lead may change a name |
| Registry suggestions apply only when selected | **No test.** |
| An approved merge preserves linked history and is auditable | **No test.** |

## Agency exchange (spec: agency-exchange)

| Requirement | Proven by |
| --- | --- |
| The SharePoint export is exactly the agreed 14 columns, in order | `referral-domain.test.ts` — "exports exactly the agreed 14 SharePoint columns" |
| The compact email table is exactly the agreed 10 columns | "creates exactly the agreed 10-column compact email rows" |
| All three export choices exist and export alone does not advance state | Partly: S04 proves the state rule for one path. The other two export shapes are **untested**. |
| Partial dispatch, resend history, import replay and duplicate handling | **No test.** These live in the RPCs and import tables. |

## Outreach (spec: outreach-and-follow-up)

| Requirement | Proven by |
| --- | --- |
| Egyptian mobile numbers normalise with leading zeroes, spaces and dashes | `referral-domain.test.ts` — "normalizes Egyptian mobile numbers for wa.me" |
| Opening a link records nothing; only explicit confirmation records sending | **No test.** |
| Same-day cross-channel counting and Cairo date boundaries | **No test.** |
| Contact locking for the initiating volunteer, the five-minute notice and System Lead recovery | **No test.** The tables and rules exist in `contact_locks`. |
| Partial service outcomes stay pending and visible | **No test.** |

## Review, audit and reporting (spec: supervision-localization-reporting)

| Requirement | Proven by |
| --- | --- |
| Closure and reopening enter review; ordinary changes do not | Partly: the pure action sets `closureReviewStatus` to `pending` on closure (tested). The review record itself is **untested**. |
| Every review decision is recorded and auditable | **No test.** `decide_referral_review` and `audit_events` are unexercised. |
| Missing data stays visible and completable | **No test.** |
| Counts, aging and outcomes match fixture data | **No test.** |
| English/LTR and Arabic/RTL render without data corruption | **No test.** |
| Accessibility and responsive behaviour | **No test.** |

## Application shell and UI (spec: ui-transformation)

| Requirement | Proven by |
| --- | --- |
| Primary navigation renders and marks the active route | `app-shell.test.tsx` — "renders the primary navigation and marks the active route" |
| System Lead-only destinations are hidden from volunteers | "keeps System Lead-only destinations out of volunteer navigation" |
| The signed-in display name renders instead of a generic identity | "renders the authorized display name instead of a generic identity" |
| Primary destinations are distinct operational routes | "uses distinct operational destinations for primary navigation" |
| Dashboard cards come from authorized records and fabricate nothing | **No test.** |
| Server-side authorization and RLS for every record and aggregate | **No test.** UI-only hiding is explicitly not accepted as proof. |
| Route-level integration and browser end-to-end flows | **No test.** No Playwright or similar harness exists yet. |

## Access control

| Requirement | Proven by |
| --- | --- |
| An active volunteer sees operational records | `test/db/policies.test.ts` — "shows an active volunteer the referrals" |
| An inactive user sees nothing | "shows an inactive user no referrals at all" |
| A volunteer may ask for review but not decide it | `test/db/lifecycle.test.ts` — a volunteer's closure and reopening create requests; `decide_referral_review` requires a System Lead and the approval tests act as one |
| A lifecycle action from an inactive user is refused | "refuses a lifecycle action from an inactive user" |

## Untested by construction

These have no test because nothing in the current setup can exercise them. Each needs a harness before it can be claimed:

- **Row-level security policies** beyond the ones tested: the audit and import policies, and the unauthenticated role, which the harness does not create yet.
- **Server actions** in `src/app/patients/actions.ts`, `src/app/referrals/[id]/actions.ts`, `src/app/reviews/actions.ts`. Needs a session and a database, or a seam that takes the client as an argument.
- **Pages and routes** beyond the shell.

## Order of work for closing the gaps

1. The remaining lifecycle states at the database layer, starting with S05's batch dispatch, S06's booking commit writing a booking row, S08's next-day cue and S12's per-service outcomes. The harness makes each one a short test.
2. Route-level tests for the dashboard and the referral table, with a fake Supabase client injected at the boundary.
3. Outreach rules: same-day counting, contact locks, retry dates.
4. RTL and responsive checks, once the UI transformation issue is settled.
