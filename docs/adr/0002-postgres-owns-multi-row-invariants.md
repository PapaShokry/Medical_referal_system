# Postgres functions own multi-row invariants

Anything that has to hold across more than one row, such as creating a patient and its first referral together, or moving a referral between queues while writing an audit event, is a `supabase/migrations` function called by a server action. A sequence of client-side calls was rejected: two round trips can fail between each other, and the partial result would be a referral in one queue with an audit trail that says another.

## Consequences

- The lifecycle rules exist twice: as pure functions in `src/lib/referral-domain.ts` for testing and UI decisions, and as SQL in `apply_referral_lifecycle_action`. They must agree. `docs/verification.md` tracks which side each rule is tested on.
- The SQL functions carry no tests yet; testing them needs a Supabase instance or a Postgres test harness.
