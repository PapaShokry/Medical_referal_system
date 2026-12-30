# Feature: patient intake and identity

## Problem Statement

Volunteers need a dependable way to record patient information and medical referrals while avoiding duplicate identities, losing historical details, or treating uncertain matches as confirmed.

## Solution

Provide referral intake linked to a reusable Patient Profile. Capture information from the physician's paper report without generating clinical diagnoses or treatment advice. Preserve referral-specific history, make missing data visible, and require human review when identity evidence is incomplete or conflicting.

See [System scope and context](../shared/system-scope.md), [Domain and data model](../shared/domain-and-data-model.md), [Architecture and external services](../shared/architecture.md), and the [project glossary](../../GLOSSARY.md).

## User Stories

1. As an operational volunteer, I want to create a referral from a physician's paper report, so that the coordination record reflects the source information.
2. As an operational volunteer, I want to search for an existing patient by patient ID, name, or phone, so that I can find a reusable profile.
3. As an operational volunteer, I want an exact, consistent patient ID to identify a profile, so that reliable matches do not create duplicate patients.
4. As an operational volunteer, I want conflicting identity information to require review, so that an incorrect record is not silently selected.
5. As an operational volunteer, I want missing-ID matches to be presented as candidates for my selection, so that name or phone similarity does not become an unsafe automatic merge.
6. As an operational volunteer, I want to resolve the patient and referral separately, so that a person with multiple referrals is linked to the correct coordination episode.
7. As an operational volunteer, I want to create a profile with a valid patient ID even when other demographics are incomplete, so that a confirmed referral can be tracked without inventing missing information.
8. As an operational volunteer, I want missing fields to appear in the Missing Data view, so that they can be completed later without losing workflow progress.
9. As an operational volunteer, I want each referral to preserve an intake snapshot, so that later profile corrections do not rewrite historical context.
10. As an operational volunteer, I want the current verified profile to supply current outreach details, so that coordination uses the latest approved information.
11. As an operational volunteer, I want to consult the resident registry and compare results side by side, so that I can verify supporting demographic information.
12. As an operational volunteer, I want to explicitly select each registry field to apply, so that a lookup never overwrites existing data without my confirmation.
13. As a System Lead, I want identity-field corrections and duplicate-profile merges presented for approval, so that high-impact identity changes are controlled.
14. As an operational volunteer, I want to request a duplicate merge with a written reason, so that a System Lead can review the evidence.
15. As a System Lead, I want an approved merge to preserve referrals, bookings, attachments, contacts, and audit history, so that consolidation does not destroy operational history.
16. As an operational volunteer, I want agency bookings with a patient ID to remain trackable even when other patient details are missing, so that coordination can continue while data gaps are flagged.
17. As a patient or caregiver, I want my clinical information to be represented from the physician's report rather than inferred by software, so that the system does not act as a clinical decision-maker.
18. As an authorized user, I want the profile and referral to remain distinct records, so that one patient can have multiple active and historical referrals.

## Implementation Decisions

- Each patient has a stable internal identifier; a valid patient ID is the only mandatory field for profile creation.
- Matching rules and profile-field permissions are defined in [Domain and data model](../shared/domain-and-data-model.md).
- The resident registry is a read-only reference. Lookup is server-side; selected changes are explicit and audited.
- Diagnosis and requested services come from the original medical report where available. The application does not diagnose or prescribe.
- Patients do not log in to the application.
- Do not use the roughly 1,000-file future data volume as permission to ingest or process the actual files in this documentation effort.

## Testing Decisions

- Test observable matching outcomes for exact, conflicting, missing, and ambiguous identity evidence.
- Test that patient and referral matching are separate decisions.
- Test that incomplete demographics do not erase progress when the required patient ID and referral evidence exist.
- Test that profile changes do not alter historical intake snapshots.
- Test that registry suggestions are not applied until selected, blank values preserve current data, and identity corrections require approval.
- Test that an approved merge preserves linked history and creates auditable evidence.
- Use synthetic data, including repeated names, shared phone numbers, missing IDs, conflicting IDs, and multiple referrals for one patient.

## Out of Scope

- Patient-facing accounts or patient self-service
- Clinical diagnosis, triage, treatment, or prescription generation
- Importing or migrating the actual patient files
- Automatic identity merges based only on name or phone

## Further Notes

Decision basis: [Define patient identity, history, and registry data ownership](https://github.com/PapaShokry/Medical_referal_system/issues/5) and [Set release scope, actors, and operational boundaries](https://github.com/PapaShokry/Medical_referal_system/issues/2).
