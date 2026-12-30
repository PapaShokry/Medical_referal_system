# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`; use `--body-file` for multiline bodies.
- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments` with appropriate filters.
- **Make an issue a sub-issue of a parent**: `gh issue create --parent <parent>`, or `gh issue edit <parent> --add-sub-issue <child>` afterwards. If unavailable, use GitHub's REST sub-issues endpoint with the child's database id.
- **Blocking**: use GitHub's native issue dependencies; `gh issue edit <child> --add-blocked-by <blocker>` or the REST `dependencies/blocked_by` endpoint with the blocker's database id.
- **Claim**: assign the ticket to the driving dev before work. Resolve by commenting, closing, then updating the map's Decisions so far.
- Infer the repo from `git remote -v`; use this repo only. Pull requests are not a triage surface.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## Wayfinding operations

The map is a `wayfinder:map` issue; decision tickets are child issues labelled `wayfinder:<type>`. Use native GitHub sub-issues and native issue dependencies. The frontier is open, unassigned children without open blockers. If those relationships are unavailable, follow the Wayfinder fallback convention in the skill.
