# Postgres functions own multi-row invariants

Anything that has to hold across more than one row, such as creating a patient and its first referral together, or moving a referral between queues while writing an audit event, is a `supabase/migrations` function called by a server action. A sequence of client-side calls was rejected: two round trips can fail between each other, and the partial result would be a referral in one queue with an audit trail that says another.

## Consequences

- The lifecycle rules exist twice: as pure functions in `src/lib/referral-domain.ts` for testing and UI decisions, and as SQL in `apply_referral_lifecycle_action`. They must agree. `docs/verification.md` tracks which side each rule is tested on.
- The SQL functions carry no tests yet; testing them needs a Supabase instance or a Postgres test harness.

## Why the action does not pre-validate through the TypeScript mirror

A tempting fix for the duplication is to have the server action call `applyReferralAction` before the RPC, so the tested module becomes a guard. It is deliberately not done yet: the TypeScript module covers seven of the twenty states, so it would reject transitions the SQL accepts and break real flows in the app. The tested module stays a specification mirror until the Postgres harness can test the SQL directly; after that, the mirror is either wired in with full coverage or deleted. Anyone reaching for the pre-validation shortcut should read this paragraph first.
