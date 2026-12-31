# Next.js App Router on Vercel, with Supabase for auth, data and row-level security

The application is a Next.js App Router project deployed on Vercel, with Supabase as the only backing service: Postgres for data, Supabase Auth for sign-in, and row-level security as the enforcement point for who may read or write which row. The alternative was a separate API service with its own auth, which would have added a deployment target and an authorization layer to keep in sync; Supabase keeps one policy language for both the browser and the server, and Vercel builds every push.

## Consequences

- Authorization must be expressible as SQL policies. Anything that cannot be is a Postgres function, not an application-layer check.
- The repository carries only the two `NEXT_PUBLIC_*` values. Service keys are environment configuration, never committed.
- Local development against real Supabase requires the project's keys; there is no local database in the default workflow yet.
