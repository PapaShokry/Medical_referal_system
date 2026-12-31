# Feature: UI transformation and healthcare operations shell

## Problem Statement

Operational volunteers and System Leads need a polished, efficient interface that makes patients, referrals, follow-ups, agency work, supervision, reports, and settings easy to use throughout a normal workday. The current implementation and prototype routes do not yet present the complete approved workflows as one consistent Egyptian Red Crescent-inspired operations platform.

The supplied dashboard reference is authoritative for visual direction, not business logic or sample data. It shows a fixed deep-red sidebar, a light responsive workspace, concise overview cards, a recent-patient panel, a referral analytics panel, and a full referral table.

## Solution

Create a shared application shell and reusable healthcare operations components that preserve every approved referral, patient, agency, outreach, review, localization, security, and audit workflow. Recreate the visual hierarchy and restrained visual language of the reference while using real authorized data and existing domain rules.

The implementation shall use one shared navigation shell, one page-header pattern, reusable summary cards, tables, status and priority badges, filters, pagination, notifications, profile menus, and responsive mobile navigation. It shall connect all primary navigation destinations to their actual operational workflows rather than creating decorative sample-only screens.

## User Stories

1. As an operational volunteer, I want a persistent navigation sidebar, so that I can move quickly between dashboard, patient registry, referrals, follow-ups, medical centers, reports, settings, and support.
2. As a System Lead, I want the same navigation shell with role-appropriate destinations, so that my higher-authority workflows are visible without exposing them to unauthorized users.
3. As a mobile or tablet user, I want sidebar navigation to collapse or become a drawer, so that operational controls remain usable on smaller screens.
4. As an authorized user, I want an active navigation state and accessible labels, so that I always know my current workspace.
5. As a user, I want a top header with a personalized greeting, page context, global search, notifications, language selection, and profile menu, so that I can find work and account actions quickly.
6. As an authorized user, I want global search to find patients and referrals by supported patient ID, name, phone, or referral identifier, so that I can reach the correct operational record.
7. As an authorized user, I want patient and referral selection to remain distinct, so that a person with multiple referrals is not confused with a single coordination episode.
8. As an operational volunteer, I want a four-card dashboard overview showing authorized totals for patients, referrals, pending follow-ups, and urgent cases, so that I can understand current workload at a glance.
9. As an operational volunteer, I want each overview card to show the current authorized result and its period comparison only when historical data supports it, so that the interface does not fabricate trends.
10. As an operational volunteer, I want a Recent Patient Referrals panel, so that I can reopen recently created or updated patient/referral contexts.
11. As an authorized user, I want recent-referral entries to show initials or avatars, patient identity, and status, so that I can recognize the relevant work without exposing unnecessary details.
12. As an operational volunteer, I want a New Referral action from the recent-referral panel and patient registry, so that I can enter approved referral intake without navigating through multiple menus.
13. As a System Lead or authorized analyst, I want referral statistics for totals, completed work, and pending work, so that I can review operational trends.
14. As an authorized user, I want monthly, weekly, and yearly analytics filters, so that I can compare the supported reporting periods.
15. As an authorized user, I want analytics charts to use real aggregated and authorized data, so that sample numbers never become operational facts.
16. As an authorized user, I want patient-identifiable values excluded from aggregated analytics, so that reporting does not create unnecessary data exposure.
17. As an operational volunteer, I want the central patient-referral table to show patient name, patient ID, age and gender, medical condition, referral destination, referral date, status, priority, and actions, so that I can assess and open work efficiently.
18. As an operational volunteer, I want table avatars and status and priority badges with text, so that identity and severity remain understandable without relying on color alone.
19. As an operational volunteer, I want global search, advanced filters, sorting, server-side pagination, and bulk selection in the referral table, so that large operational lists remain usable.
20. As an operational volunteer, I want export controls in the existing agency exchange context, so that UI controls drive approved 14-column and 10-column exports without changing referral state.
21. As an operational volunteer, I want table actions to open the correct patient profile or referral detail, so that patient-level and referral-level decisions remain separate.
22. As an operational volunteer, I want to open a searchable patient registry, so that I can find, create, and review patient profiles.
23. As an operational volunteer, I want patient profile pages to show demographics, contacts, accommodation, missing fields, referral history, documents, and authorized activity, so that all existing coordination context is visible in one place.
24. As an operational volunteer, I want patient profile data clearly separated from referral intake snapshots, so that later profile updates do not rewrite historical referral records.
25. As an authorized volunteer, I want to edit permitted contact and accommodation fields directly, while protected identity corrections remain reviewable, so that the interface matches the approved authorization model.
26. As a System Lead, I want identity corrections and duplicate-profile merges to use visible review flows with written reasons and audit evidence, so that consequential changes remain controlled.
27. As an operational volunteer, I want a referral detail workspace to show diagnosis, requested services, destination, priority, bookings, timeline, contacts, and status, so that I can continue a coordination episode without losing context.
28. As an operational volunteer, I want referral creation and editing to preserve the original report, requested services, and intake snapshot, so that later profile changes do not alter source history.
29. As an operational volunteer, I want referral work queues to display approved queue names, counts, search, filters, due work, priority, and queue-specific sorting, so that I can identify the next action.
30. As an operational volunteer, I want emergency referrals to sort ahead of urgent and routine referrals, while due and follow-up behavior follows Cairo calendar rules, so that operational urgency is consistent.
31. As an operational volunteer, I want queue transitions to use approved lifecycle actions rather than arbitrary status dropdowns, so that workflow invariants cannot be bypassed.
32. As an operational volunteer, I want booking management to show hospital, appointment date, status, revision history, and the earliest pending booking, while preserving prior revisions.
33. As an operational volunteer, I want outreach controls to prepare phone or WhatsApp contact, record outcomes, and show history, so that manual patient coordination remains clear.
34. As an operational volunteer, I want opening a WhatsApp link to leave referral state unchanged, while explicit sent confirmation records the action, so that link access is not mistaken for outreach completion.
35. As an operational volunteer, I want unresolved contact locks and recovery controls to be visible only to the appropriate actors, so that concurrent outreach remains controlled.
36. As an operational volunteer, I want agency exchange surfaces for export preview, missing-data completeness, dispatch confirmation, and booking import review, so that external handoffs remain auditable and safe.
37. As an operational volunteer, I want agency import conflicts displayed side by side with patient/referral matching decisions, so that uncertain rows require deliberate human review.
38. As a System Lead, I want a supervisor workspace for account provisioning, identity corrections, merge decisions, closure and reopening review, lock recovery, deletion authorization, and audit history.
39. As an authorized user, I want audit views to show actor, timestamp, entity, action, before/after values, and applicable reason, so that sensitive activity is reviewable.
40. As an English-speaking user, I want complete left-to-right interface text and layout, so that I can work in English without corrupted data.
41. As an Arabic-speaking user, I want complete right-to-left interface text and layout, so that the same operational workflows remain usable in Arabic.
42. As a user, I want language switching to change only presentation and not patient or referral data, so that localization cannot alter records.
43. As a user, I want dates and numbers formatted according to the selected language while preserving authoritative database values, so that display conventions do not change data.
44. As a user, I want responsive layouts, keyboard navigation, text scaling, clear focus states, and status text alongside visual cues, so that the interface is usable across common screens and browser assistance.
45. As an authorized user, I want notification indicators and profile actions to expose only available actions for my role, so that inactive users and unauthorized clients receive no operational controls.
46. As an operational volunteer, I want consistent loading, empty, error, incomplete-data, and permission-denied states, so that I understand when work is unavailable or must be completed later.
47. As a user, I want restrained red, neutral, green, amber, and blue presentation with consistent status meaning, so that the interface remains professional and understandable over prolonged use.
48. As an implementation agent, I want reusable components and centralized design tokens, so that all routes share consistent spacing, typography, colors, border radii, component heights, breakpoints, shadows, z-index values, and transitions.

## Implementation Decisions

### Visual and application shell

- Recreate the visual hierarchy of the supplied reference image: deep-red vertical sidebar, light workspace, horizontal contextual header, compact overview cards, short recent-work panel, analytics panel, and full-width referral table.
- Use ERC red-inspired colors from the approved design direction: primary red, deep red, dark sidebar red, accent red, and light red. Use neutral backgrounds and semantic green, amber, red, blue, and grey states. Status text or icons must accompany semantic colors.
- Use Inter or an equivalent clean modern sans-serif, a restrained 20-24px page heading, 14-16px card headings, 13-14px body text, and 11-12px metadata.
- Centralize design tokens for colors, typography, spacing, radii, shadows, component heights, breakpoints, z-index, and transitions.
- Do not fabricate an official ERC logo; use only an asset already present or explicitly supplied by the organization.
- Preserve existing Next.js, Supabase, TypeScript, RLS, server actions, and domain modules. Do not replace approved architecture solely for visual purposes.

### Navigation and responsive behavior

- Implement a shared application layout with Dashboard, Patient Registry, Referrals, Follow-ups, Medical Centers, Reports & Analytics, Settings, and Help & Support destinations.
- Keep existing routes and workflows connected to the new shell. Rename or relocate routes only when navigation remains backward-compatible or a migration is documented.
- Use a fixed desktop sidebar, collapsible tablet sidebar, and accessible mobile drawer.
- Place the user identity and role in the lower sidebar area. The identity must come from authorized application records, not editable user metadata.
- Place the contextual title, global search, notifications, language selection, and profile menu in the shared top header.

### Dashboard

- Calculate Total Patients, Total Referrals, Pending Follow-ups, and Urgent Cases from authorized database data.
- Show comparison text only when a valid historical period is available. Do not use the reference image's sample totals or fabricate trends.
- Show recent authorized patient/referral contexts in the Recent Patient Referrals panel.
- Show real aggregate totals for total, completed, and pending referrals in the Referral Statistics panel.
- Use a compatible chart component and server-side aggregation that excludes patient-identifiable details from analytics.
- Keep a central table with server-side search, filtering, sorting, bulk selection, pagination, export controls, and new-referral actions where operationally appropriate.
- All table destinations must distinguish patient-profile navigation from referral-detail navigation.

### Existing operational surfaces

- Connect the shell to patient registry/profile, referral intake/detail, work queues, booking management, outreach/follow-up, agency exchange, and System Lead supervision.
- Use existing lifecycle domain rules and server validation for every queue transition. Do not allow arbitrary dropdown state changes.
- Keep patient/profile and referral intake snapshot behavior separate.
- Keep agency export formats exact and separate from dispatch confirmation.
- Keep outreach manual, with explicit sent confirmation and Cairo calendar attempt counting.
- Keep contact locks, review queues, audit history, attachment authorization, and deletion/recovery behavior server- and database-enforced.

### Localization and accessibility

- Use a centralized translation architecture. Do not scatter repeated Arabic and English strings through reusable components.
- Switch document direction and sidebar/table/form behavior for English LTR and Arabic RTL.
- Preserve the exact Arabic text for approved export columns and format values according to locale without changing stored source values.
- Implement basic keyboard and screen-reader support, visible focus, text scaling, and status text. Formal WCAG conformance remains out of scope.

### Testing seams

Use the fewest externally observable seams needed:

1. **Application shell and route integration** — render the shared layout and verify navigation, active state, mobile drawer, header controls, language direction, and role-appropriate destinations.
2. **Dashboard and table behavior** — verify real authorized aggregates, search/filter/sort/pagination, patient-versus-referral navigation, bulk selection, export entry, empty/error/loading states, and responsive behavior.
3. **Existing workflow integration** — verify that patient, referral, queue, agency, outreach, review, and audit journeys remain intact through the transformed shell.

## Testing Decisions

- Test externally observable UI behavior rather than component implementation details or internal CSS structure.
- Prioritize route-level integration tests and browser end-to-end workflows for navigation, dashboard data, referral table actions, responsive layout, language switching, and role authorization.
- Use synthetic data fixtures only. Never use real patient records, real identifiers, attachment links, or production exports in screenshots or public tests.
- Verify server-side authorization and RLS for every record and aggregate. UI-only hidden controls are not sufficient.
- Verify the four dashboard cards come from authorized database records and do not fabricate totals or trends.
- Verify the referral table distinguishes patient and referral links, supports server-side filtering/pagination, and remains usable as one-row-per-record mobile content rather than a compressed desktop table.
- Verify English/LTR and Arabic/RTL behavior, including sidebar direction, table columns, forms, dialogs, date/number display, and exact export text.
- Verify that export/copy/preview alone does not change referral state and only explicit dispatch confirmation advances approved referrals.
- Verify existing lifecycle transitions, identity matching, merge/correction review, agency replay, contact locks, and audit behavior remain unchanged.
- Verify responsive layouts at desktop, tablet, and mobile breakpoints and keyboard navigation for primary controls.
- Run unit tests, route/integration tests, end-to-end tests, lint, type checking, production build, and available Supabase integration checks.

## Out of Scope

- Replacing Next.js, Supabase, React, or the existing domain model without documented technical justification.
- Fabricating an ERC logo or presenting reference-image examples as real patient data.
- Using production patient data or generating real agency exports during visual verification.
- Automatic patient messaging or treatment, diagnosis, triage, or prescription generation.
- Formal WCAG conformance certification, per-volunteer productivity/SLA dashboards, or a new printable referral-report surface.
- Production service provisioning, real patient-data migration, deployment/cutover, custom-domain setup, Redis setup, or rollback procedures as UI implementation work.
- A visual redesign that bypasses server authorization or RLS.

## Implementation Status

- Implemented: shared application shell, responsive sidebar/drawer behavior,
  page header, dashboard shell, role-aware review destination, and distinct
  route destinations for reports, settings, and support. The reports route
  displays authorized aggregate referral totals when Supabase is configured.
- Remaining: real server-side dashboard and referral-table search/filter/sort/
  pagination, complete Arabic presentation, real reports and settings behavior,
  live agency exchange, booking and outreach persistence, review decisions,
  lock recovery, attachment workflows, audit history, and route-level
  English/Arabic/responsive/end-to-end verification.

## Further Notes

The reference screenshot establishes the target hierarchy and density, but not exact copy, sample values, chart behavior, or implementation choices. It is not a source of real patient or referral data.

This feature extends [Supervision, localization, and reporting](supervision-localization-reporting.md) and must preserve all decisions in [Patient intake and identity](patient-intake-and-identity.md), [Referral lifecycle and queues](referral-lifecycle-and-queues.md), [Agency exchange](agency-exchange.md), and [Outreach and follow-up](outreach-and-follow-up.md).
