# Working in this repository

Medical Referral System: an ERC Health and Care application for coordinating medical referrals. A Next.js App Router app backed by Supabase. Read `GLOSSARY.md` before naming anything.

## Commands

```bash
npm ci            # install
npm run dev       # local dev server
npm run lint      # eslint
npm run typecheck # tsc --noEmit
npm test          # vitest run
npm run verify    # lint + typecheck + test, what CI runs
```

CI (`.github/workflows/ci.yml`) runs `npm run lint`, `npm run typecheck` and `npm test` on every push and pull request. A change that breaks any of them is not done.

## Where the knowledge lives

| Question | File |
| --- | --- |
| What do these words mean? | `GLOSSARY.md` |
| What must the system do? | `specs/README.md` and the feature specs it links |
| Why is it built this way? | `docs/adr/` |
| How is it structured? | `docs/architecture.md` |
| How is it verified? | `docs/verification.md` |
| How is it deployed? | `docs/deployment.md` |
| How should code be written? | `CONTRIBUTING.md` |
| Original source draft | `docs/source-draft.md` |

Load the glossary and the relevant ADRs before changing behaviour. The specs are the requirements source of truth; where a spec and the code disagree, the spec wins and the code is the bug.

## Rules

- **No real data, ever.** No real patient, referral, caregiver, hospital or agency data in the repository, in migrations, in fixtures, in seed files, in issues, or in commit messages. Demo and test data is synthetic and labelled as such.
- **The repository is public.** Treat every commit as publishable. That is an open decision, not a settled one, so do not change visibility either way.
- **No secrets in git.** Only `NEXT_PUBLIC_*` values may be referenced in client code. Service keys live in the Vercel project environment, never in the repo.
- **Cairo calendar.** Due dates, daily contact attempts and reminder windows are computed on the `Africa/Cairo` calendar, not UTC.
- **The system does not diagnose, prescribe or message patients.** It records what a volunteer or agency did.

## Skills

`.agents/skills/` carries the Matt Pocock engineering skills this repo follows: `implement`, `tdd`, `code-review`, `domain-modeling`, `grilling`, `grill-with-docs`, `setup-matt-pocock-skills`. `.github/skills/` carries `to-spec` and `wayfinder`. `skills-lock.json` pins their source commit. Use `tdd` for behaviour changes and `code-review` before a branch is merged.

## Issues and specs

Specs and issues live in GitHub Issues; see `docs/agents/issue-tracker.md`. Domain documentation conventions are in `docs/agents/domain.md`.
