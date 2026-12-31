# Architecture

How the implementation is put together. The requirements live in `specs/`; the reasons behind the shape live in `docs/adr/`.

## Runtime

A Next.js App Router application on Vercel, backed by Supabase. The browser holds a Supabase session cookie; the server renders pages with that session and calls the same database under the same row-level security policies (ADR 0006). There is no separate API tier.

```
browser ──▶ Next.js on Vercel ──▶ Supabase (Postgres + Auth + RLS)
             pages (read)
             server actions (write) ──▶ RPC functions for multi-row invariants
```

## Layers

| Layer | Location | Owns |
| --- | --- | --- |
| Domain rules | `src/lib/referral-domain.ts`, `src/lib/patient-domain.ts` | Queue transitions, patient matching, phone normalisation, agency export shapes. Pure functions. |
| Data access | `src/lib/supabase/server.ts` | One server client per request, built from the session cookie. |
| Actions | `src/app/**/actions.ts` | Session check, `FormData` validation, then a domain call or an RPC. |
| Pages | `src/app/**/page.tsx` | Reads and renders. No state transitions. |
| Shell | `src/components/app-shell.tsx` | Navigation, role-gated destinations, signed-in identity. |
| Database | `supabase/migrations/` | Tables, policies, guards and the RPC functions that own multi-row invariants (ADR 0002). |

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Operations dashboard: queue counts and the work needing attention today. |
| `/patients` | Patient intake and identity review. |
| `/referrals/[id]` | One referral: snapshot, services, bookings, contact history, lifecycle actions. |
| `/reviews` | System Lead review of referral closure and reopening. |
| `/agency` | Agency export generation and booking intake. |
| `/outreach` | Contact attempts, WhatsApp links and reminders. |
| `/reports` | Operational reporting and CSV export. |
| `/settings`, `/support` | Account and support surfaces. |

## Data model

Ten tables in `20261230000000_initial_referral_schema.sql`: `application_users`, `patients`, `referrals`, `requested_services`, `bookings`, `contact_attempts`, `contact_locks`, `review_requests`, `audit_events`, `import_batches`. The domain definitions are in `specs/shared/domain-and-data-model.md`; the glossary names them.

Three migrations after the initial schema add behaviour, not shape: identity-update hardening (`guard_patient_identity_updates`), atomic patient-and-referral intake (`create_patient_referral`), and the lifecycle RPC (`apply_referral_lifecycle_action`, `decide_referral_review`).

## Environment

Two variables, both publishable: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. With neither set the app renders in an unconfigured state with a volunteer shell rather than crashing, which is what the Vercel preview does before the environment is filled in. See `docs/deployment.md`.

## Where the seams are

The test seams are the pure domain modules and the rendered shell; see `docs/verification.md`. Server actions, pages and the SQL functions are not covered by the current suite, and that is recorded there as a gap rather than left implied.
