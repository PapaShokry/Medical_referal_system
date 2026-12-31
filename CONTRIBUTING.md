# Contributing

The coding standards this repository is reviewed against. The `code-review` skill cites this file as its Standards source.

## Shape of the code

- **Domain logic lives in `src/lib/*-domain.ts` as pure functions.** No React, no Supabase client, no `next/*` imports there. A function that decides a queue, a match or an export row takes its inputs as arguments and returns a value.
- **Server actions in `src/app/**/actions.ts` do three things:** read the session, validate and normalise `FormData`, then call the database. Decisions do not live in an action; they live in a domain module or a Postgres function, so they can be tested without a browser or a database.
- **Pages read; actions write.** A page component may query Supabase. It must not contain state transitions.
- **Postgres functions own multi-row invariants.** Anything that has to be atomic across patients, referrals, bookings and audit events belongs in a `supabase/migrations` function, not in a sequence of client calls.

## TypeScript

- `strict` is on. Do not widen a type to `any` to silence a compiler error; model the value.
- Model domain states as unions of literals (`WorkQueue`), not strings. A new state is a compiler error at every site that switches on it, which is the point.
- A function that can refuse an input throws an `Error` whose message is the rule, in the words a volunteer or a reviewer would use ("A written closure reason is required"). The message is part of the interface.
- No default exports for domain functions. Named exports only.

## Naming

- Use the glossary's terms exactly: Patient, Patient Profile, Referral, Requested Service, Booking, Work Queue, Intake Snapshot, Contact Attempt, System Lead. `GLOSSARY.md` lists the words to avoid.
- Qualify a generic noun when it could mean two things in this codebase: `referral_review`, not `review`; `patient_match`, not `match`.

## Tests

- Tests live beside the module they test (`src/lib/referral-domain.test.ts`) and run under Vitest.
- Test through the module's public functions. Do not test a private helper, and do not assert on call counts.
- Expected values are literals taken from the spec, not values recomputed the way the code computes them. A test whose expected value is derived by the same logic as the implementation proves nothing.
- Mock only at the system boundary: the Supabase client, the clock, the network. Never mock a domain module.
- One behaviour per test, named as the behaviour: "requires a reason to close a referral with pending services", not "close works".
- A bug fix starts with a test that fails for the reported reason.

See `docs/verification.md` for the seams and for the requirements that have no test yet.

## Commits

- Conventional subject line in the imperative, under 72 characters: `Fix reopen target queue`, `Add CI workflow`.
- The body says what changed and why, and names the spec section or issue when the change implements one.
- One concern per commit. Never mix a behaviour change with a formatting sweep.
- Never commit a secret, a `.env` file, or real operational data.

## Before you ask for review

```bash
npm run verify
```

Lint, typecheck and tests all green. Then run the `code-review` skill against your branch: Standards (this file) and Spec (the feature spec or issue) are reviewed separately.
