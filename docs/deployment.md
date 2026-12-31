# Deployment

## What is deployed where

| Piece | Where |
| --- | --- |
| Application | Vercel project `medical-referral-system`, framework Next.js, connected to `PapaShokry/Medical_referal_system`, production branch `main` |
| Public URL | https://medical-referral-system-nine.vercel.app |
| Database, auth | Supabase project, reached through `NEXT_PUBLIC_SUPABASE_URL` |
| Domain | `referal.egyptianrc.com`, a CNAME on the project |

Every push to `main` builds on Vercel. CI (`.github/workflows/ci.yml`) runs lint, typecheck and tests on the same push; a green Vercel build with a red CI run means the code compiles but is not verified.

## First-time setup

1. Create the Supabase project.
2. Apply the migrations in `supabase/migrations/` in filename order. They are not idempotent against a partially applied schema, so apply them once, in order.
3. Add the project's URL and publishable key to the Vercel project as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, for Production, Preview and Development.
4. Seed `application_users` with the first System Lead, then provision volunteers from the app.
5. Redeploy. The layout reads the session and shows the signed-in display name once the environment is present.

## Environment variables

Only the two `NEXT_PUBLIC_*` values exist. They are publishable by design: row-level security, not secrecy, protects the data (ADR 0006). No service-role key belongs in the application, in the repository, or in a Vercel preview.

`.env.example` lists the names with empty values. Copy it to `.env.local` for local development; `.gitignore` keeps every `.env*` file out of git except the example.

## Checking a deploy

- `curl -o /dev/null -w '%{http_code}' https://medical-referral-system-nine.vercel.app/` returns 200.
- The commit that Vercel built matches the pushed `main` head.
- For a behaviour change, load the affected route signed in as a volunteer and as a System Lead: the role-gated destinations must differ.

## Rollback

Vercel keeps every previous deployment; promote the last known-good one from the project's Deployments tab. For a bad migration, write a new forward migration. Do not edit or delete an applied migration: it has already run against the database, and the file is the only record of what ran.
