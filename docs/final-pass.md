# Final pass: the spec against the built app

Read on 1 January 2027 against `docs/source-draft.md`. Three headings: what is
built and proven, what is missing, and what cannot be settled without the
owner's decisions.

## Screens

| Spec screen | State |
| --- | --- |
| 1. Active queues board | Built. Queues, priority badges, search, supervisor review at `/reviews`. |
| 2. Patient profile and referral details | Built except the report scan viewer: no storage bucket exists, so nothing is uploaded or shown. |
| 3. Intake and retroactive emergency | Intake built, including the second-referral path for a patient already on record. The retroactive emergency flow (S02: a case coordinated offline, with its true historical date) is not built. |
| 4. Agency handoff | Built both ways: the 14-column SharePoint export, the 10-column email table, mark-sent, the import with its preview, and the appointment-time fill. |
| 5. Outreach and quality follow-up | Built: call list, five-minute lease, attempt logging, WhatsApp template. The quality follow-up survey (S17) and per-service verification are not built. |
| 6. Missing patient data tab | Partly. The counts and the list are on `/reports`; the standalone tab with one-click registry lookup and CSV export is not built. |
| 7. Analytics and stratification | Built on `/reports`: totals, pending, completed, completeness, complaints, and the four stratifications. |

## Lifecycle actions

Built and reachable from the referral record: `confirm_dispatch` (S05),
`commit_booking` (S06), `postpone` (S14 and S15), `close` (S19), `reopen` (S20).

Not built as transitions: S02 retroactive emergency, S03 external agency intake
without a report, S08 mark WhatsApp sent, S10 patient confirms, S11
appointment-day unreached, S12 attended and service completed, S13 did not
attend, S16 agency check outcome, S17 quality follow-up, S18 emergency queue
transfer.

Outreach records the attempt for S08, S09 and S11, but recording an attempt does
not move the referral: the queue only changes through the referral record. That
is the largest remaining gap between the spec and the app.

## Platform

- Private report storage: not built (no bucket).
- Optimistic locking with a `version` column: not built; the app does not edit
  records concurrently, so nothing depends on it yet.
- Cairo-day handling for reminders and daily counts: built where counts are
  computed, not used for scheduling because nothing schedules.
- Row-level security and the audit trail: built and exercised.

## Waiting on the owner

1. The complaints table (spec S12 records complaints; there is no table).
2. The fourteenth or fifteenth column in the agency export, which decides
   whether a patient with two open referrals can be updated by a returned file.
3. How accounts are provisioned (no self-signup, no password reset until he
   says otherwise).
4. Whether the repository stays public.
5. Whether a reversed ERC lockup exists for the dark theme, where the mark
   currently sits on a white plate.

## Checks run for this pass

- Every screen at 390 and at desktop, in Arabic, for horizontal overflow: none
  found on `/`, `/patients`, `/reports`, `/agency`, `/support`.
- Signed out, `/outreach` and `/settings` used to answer with
  ERR_TOO_MANY_REDIRECTS because the guard redirected to its own page. Fixed in
  `ee756c0`; both now land on the sign-in page.
- Two-volunteer lease banner: exercised with two accounts, banner names the
  holder and the remaining minutes.

## What the matrix measures, and what it does not

The 64-combination matrix (see `docs/matrix.md`) measures two things on every
screen, width, language and theme: whether anything crosses the viewport
horizontally, and whether any text sits below a 2.2:1 contrast against the
surface behind it. Both are measured in the browser, so they are repeatable and
they do not depend on somebody's eye.

They are not a visual review. A contrast check finds text that disappears; it
does not find a table that is cramped but readable, a chart whose bars match its
grid, an icon that has lost its meaning in the other theme, or a screen that is
simply ugly. Those need looking at, and looking at eight screens in one theme
once is not the same as reviewing them.

What has actually been looked at by eye: the dashboard, reports, patients and
outreach screens in dark, and every screen in light during the work that built
it. The agency, settings, support and missing-data screens were looked at in dark
on 1 January and nothing was wrong with them beyond the agency table being
cramped at that width.
