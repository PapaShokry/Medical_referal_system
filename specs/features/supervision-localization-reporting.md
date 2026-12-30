# Feature: supervision, localization, and reporting

## Problem Statement

Operational volunteers and System Leads need clear views of work, missing information, pending review, and outcomes. The interface must support both Arabic and English without losing data or relying on color alone to convey status.

## Solution

Provide the essential operational surfaces, a System Lead review queue for closure and reopening, visible but non-blocking missing-data handling, operational analytics, and per-user language selection with correct RTL/LTR layout.

See [System scope and context](../shared/system-scope.md), [Security, privacy, audit, and recovery](../shared/security-privacy-recovery.md), [Referral lifecycle and queues](referral-lifecycle-and-queues.md), and the [project glossary](../../GLOSSARY.md).

## User Stories

1. As an operational volunteer, I want a queue board with filters and priority cues, so that I can find the referrals needing action.
2. As an operational volunteer, I want patient search and a profile view with current demographics and linked referrals, so that I can understand a patient's coordination history.
3. As an operational volunteer, I want incomplete critical fields visibly flagged, so that I can complete data without losing referral progress.
4. As an operational volunteer, I want agency bookings reviewed before confirmation, so that conflicts and invalid data are resolved by a person.
5. As an operational volunteer, I want to view contact history and follow-up outcomes, so that I can continue work with appropriate context.
6. As a System Lead, I want a supervisor review queue, so that every closure and reopening receives review.
7. As a System Lead, I want each review decision and its approver recorded, so that approval and rejection are auditable.
8. As an authorized user, I want activity and audit history available from the system, so that sensitive changes and actions can be reviewed.
9. As an operational volunteer, I want queue/status totals, referral aging, and outcome trends, so that I can understand current workload and results.
10. As an operational volunteer, I want to switch between Arabic and English, so that I can use the interface in my selected language.
11. As an Arabic-speaking user, I want right-to-left layout; as an English-speaking user, I want left-to-right layout, so that the interface follows the selected language.
12. As a user, I want patient information preserved when the language changes, so that localization does not alter operational data.
13. As a user, I want responsive layouts and basic browser accessibility, so that the essential workflows remain usable across common screens and browser assistance.
14. As an operational volunteer, I want status to be conveyed with more than color alone, so that status remains understandable to users with color-vision limitations.

## Implementation Decisions

### Required surfaces

- Referral intake and editing
- Referral queues and state filtering
- Patient search/profile and missing-data visibility
- Agency booking review and confirmation
- Outreach and contact-history views
- System Lead supervisor-review queue
- Analytics dashboard
- Activity/audit history

Agency exports are specified in [Agency exchange](agency-exchange.md). A separate printable/exportable referral-report surface is not a selected first-release requirement.

The corresponding user journeys are: active queues board; patient profile and referral details; intake and retroactive-emergency form; agency handoff workspace; outreach and follow-up; Missing Data view; and analytics dashboard. The profile view highlights multiple active referrals and the earliest pending booking. The Missing Data view supports filtering and registry lookup for missing phone, ID, building, or room. Analytics includes operational counts and outcome/aging trends, with breakdowns by accommodation centre, hospital, specialty, and diagnosis.

### Review and incomplete data

- System Leads review all volunteer referral closures and reopenings. Ordinary updates do not require review.
- Keep review decisions and their status visible in the queue.
- Volunteers may continue work while incomplete fields are visibly flagged. State-specific validation, not a blanket missing-data block, determines whether progression is allowed.

### Analytics and localization

- Report operational queue/status counts, referral aging, and outcome trends.
- Do not require per-volunteer productivity metrics or SLA-style metrics.
- Support full English and Arabic UI with per-user language selection and automatic LTR/RTL layout.
- Preserve patient data across language changes.
- Require responsive layout and basic browser accessibility. Keyboard navigation, text scaling, and status indicators not conveyed by color alone are expected practices; this release does not claim formal WCAG conformance.

## Testing Decisions

- Test queue, profile, agency review, outreach history, supervisor review, analytics, and audit surfaces using observable user workflows.
- Verify all closure/reopening actions enter review, ordinary changes do not, and each review decision is recorded.
- Verify missing data remains visible and completable without unintended loss of progress.
- Verify counts, aging, and outcomes against synthetic fixture data.
- Test English/LTR and Arabic/RTL layout and language switching without data corruption.
- Include responsive and browser-accessibility checks; do not claim formal WCAG conformance without separate evidence.

## Out of Scope

- A separate printable referral-report surface
- Per-volunteer productivity dashboards or SLA-style metrics
- Patient-facing login
- Formal WCAG conformance certification

## Further Notes

Decision basis: [Define user experience, localization, and reporting requirements](https://github.com/PapaShokry/Medical_referal_system/issues/9), [Set security, privacy, and audit requirements](https://github.com/PapaShokry/Medical_referal_system/issues/7), and [Set release scope, actors, and operational boundaries](https://github.com/PapaShokry/Medical_referal_system/issues/2).
