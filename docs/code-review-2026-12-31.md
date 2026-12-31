# Code review, 31 December 2026

Run with the repository's `code-review` skill over `714b289..HEAD`, the whole implementation plus this documentation pass. The skill asks for two axes, reviewed separately and never merged: **Standards** (does the code follow `CONTRIBUTING.md` and the smell baseline) and **Spec** (does it do what `specs/` asked). Findings are labelled and left unranked across axes, as the skill requires.

## Standards

**1. Dead code that the suite proves. (hard)** `applyReferralAction` in `src/lib/referral-domain.ts` is imported only by its own test. The application's lifecycle runs through `apply_referral_lifecycle_action` in SQL, called from `src/app/referrals/[id]/actions.ts`. Every lifecycle test therefore proves a mirror of the rules, not the rules the application runs. This is why the reopen bug could pass a green suite. Either the action validates through the domain function before calling the RPC, or the module is deleted and the tests move to the SQL layer. Keeping both without a link is the worst of the three.

**0. Three of the four migrations could not be applied at all. (hard, fixed)** Every `if ... then` block was closed with `end;` instead of `end if;`, so `20261231000000` onwards raised `syntax error at or near ";"` at `create function`. The intake RPC, the lifecycle RPC and the review decision therefore never existed in any database that ran these files. Fixed in all three files, and the harness now proves the migrations apply.

**2. Filter string built by interpolation. (hard, fixed)** `src/app/patients/actions.ts` builds a PostgREST `or` filter by interpolating form values: `patient_id.ilike.%${patientId}%,name.ilike.%${name ?? ""}%...`. A comma or a parenthesis in a patient ID or name changes the filter rather than the search term, and an empty name or phone produces `ilike.%%`, which matches every row and leans on `limit 20` to hide it. Fixed: `patientSearchFilter` strips the filter syntax from each value, skips empty fields and is covered by four tests.

**3. Duplicated rules with no test keeping them in step. (judgement call, Duplicated Code / Shotgun Surgery)** The 20-state lifecycle exists in TypeScript and again in SQL. Changing one without the other is a silent divergence, and nothing fails. Covered in ADR 0002 and `docs/verification.md`.

**4. Server actions repeat their authorization preamble. (judgement call, Duplicated Code, fixed)** `referrals/[id]/actions.ts`, `reviews/actions.ts` and `patients/actions.ts` each read the user, read `application_users`, and check role and `active` with slightly different conditions: the referral action accepts `volunteer` or `system_lead` and then checks `active` separately, the review action checks both in one expression, and the patients action does not check `active` at all. One helper that returns the application user or redirects would remove the drift, Fixed: one `requireApplicationUser` helper now does the session, row, `active` and role check for all three actions, and the patients action checks `active` for the first time.

**5. `patients/actions.ts` accepts severity from the form with a default. (judgement call, Primitive Obsession, fixed)** Severity is validated against three literals by hand rather than modelled as a union the way `WorkQueue` is, Fixed: `ReferralSeverity` and `isReferralSeverity` live in the domain module with the other unions, and the action uses them.

**6. Formatting inconsistency in `referral-domain.ts`.** The `close` case returns `queue: referral.queue` where the rest of the object spread already carries it; harmless but noise in a function that is read as the specification.

## Spec

**1. Most of the lifecycle is unproven.** `docs/verification.md` names 13 of 20 states with no test, plus queue ordering, due-date calculation and the same-day contact rule. Nothing here is wrong; it is unimplemented or untested, and the spec calls it normative.

**2. The identity guard fails silently in the UI.** `guard_patient_identity_updates` refuses an identity change in the database. The patient page does not surface the refusal, so a blocked edit looks like an edit that did nothing. The spec's identity rules are enforced but not explained to the person hitting them.

**3. Export does not advance state (S04), which is correct**, and the two export column shapes match the agreed counts. The third export choice has no test.

**4. Booking revisions.** S14 requires the previous booking revision to be preserved on postponement. The SQL keeps `bookings` rows and marks revisions; there is no test, and the referral page shows only the earliest pending booking, which matches S06's highlight rule but leaves the history reachable only in the database.

**5. Server-side authorization for aggregates.** The UI-transformation spec explicitly says hidden controls are not proof and requires server-side authorization and RLS verification for every record and aggregate. The dashboard aggregates are read through the session client, so RLS applies, but no test proves it.

## Summary

Standards: 6 findings, the worst being dead code that the test suite proves and a PostgREST filter built by string interpolation. Spec: 5 findings, the worst being that 13 of 20 normative lifecycle states have no test at any layer.

## What was fixed in this pass

- ~~The reopen transition returned the referral to `Closed`~~ **This finding was wrong and is withdrawn.** The database, now that it can be run, shows S20 reopening keeps the referral in `Closed` and creates a review request; the queue moves when a System Lead approves it. The TypeScript mirror originally matched that and my change made it disagree. The mirror is back to the original behaviour, and the database tests now prove both legs: the request is created, and approval moves the referral to the target queue.
- CI, typecheck and the coding standards the review cites did not exist; all three do now.
- The patient search filter no longer interpolates form values into a PostgREST expression.
- The three server actions share one authorization helper, and the patient action now checks `active`.
- Severity is a domain union with a guard instead of a hand-written list in the action.
