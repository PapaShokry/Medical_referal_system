# Domain logic lives in pure modules, tested without a database

Queue transitions, patient matching, phone normalisation and the two agency export shapes are pure functions in `src/lib/*-domain.ts`. They take arguments and return values, with no React, no Supabase client and no `next/*` import. This is the test seam: the behaviour that the specification makes normative is verified by calling those functions directly, so the suite runs in under a second and survives a rewrite of the pages or the database layer.

## Consequences

- A rule that only exists inside a page component or a server action is untestable by this suite, and is treated as a gap rather than as covered.
- Duplicating a rule in SQL (see ADR 0002) means the pure function can pass while the database disagrees; the two are checked against the same spec section.
