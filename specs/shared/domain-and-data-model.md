# Shared reference: domain and data model

Use the terms in the [project glossary](../../GLOSSARY.md). This document defines conceptual ownership and history, not a physical database schema.

## Core concepts and relationships

- A **Patient Profile** is the current verified demographic and contact record for one person. It has a stable internal identifier.
- A **Patient** may have multiple active and historical **Referrals**.
- A **Referral** is one coordination episode. It originates from an ERC medical report or a confirmed external agency booking without an initial ERC report.
- A **Requested Service** belongs to a referral and is tracked independently through follow-up.
- A **Booking** belongs to a referral. A referral may retain multiple bookings and their revisions.
- Contact history, attachments, queue changes, import/export outcomes, and audit events retain their relationship to the patient and relevant referral.

The system's data model must not collapse multiple referrals into one patient record or treat multiple bookings as duplicate referrals without review.

## Data ownership and history

| Information | Authoritative source |
| --- | --- |
| Current patient demographics and contact details | Latest verified Patient Profile |
| Historical details at referral creation | Referral Intake Snapshot |
| Diagnosis and requested services | Original physician report, when available |
| Hospital and appointment details | External agency or hospital booking |
| Attendance and services actually received | Patient or caregiver confirmation |
| Supporting demographic details | Read-only resident registry, subject to verification |

Changing the current profile does not rewrite an earlier referral's intake snapshot. Preserve the original report and requested services when agency data is imported or replayed.

## Patient matching and profile changes

- A valid patient ID is required to create a profile. Missing non-identity fields remain visible as incomplete data rather than blocking all work.
- An exact, consistent patient ID may identify a profile automatically. Conflicting identity details require manual review.
- Without an ID, even an exact name and phone match is a candidate for volunteer selection, not an automatic match. Similar names, matching phones, multiple candidates, and uncertain referral linkage also require manual selection.
- Resolve the patient match separately from the referral match.
- A volunteer may request a duplicate-profile merge with written justification. A System Lead approves or rejects it. An approved merge preserves referrals, bookings, attachments, contacts, and audit history.
- Volunteers may directly edit phone numbers and accommodation details. Changes to name, ID, date of birth, and gender require System Lead approval. Record actor, time, reason, and before/after values.

## Resident registry and agency data

The resident registry is a read-only reference, not the system's patient database. Volunteers compare lookup results with the current profile and explicitly select each field to apply. Identity changes require System Lead approval and applied changes are audited.

Agency booking data is owned by the booking source. A valid booking with a patient ID may be tracked despite incomplete demographics; flag missing fields for later completion. Blank imported fields do not erase current values. Conflicting values are shown side by side for an authorized human decision.

## Scale and onboarding context

The anticipated future dataset is approximately 1,000 patient files with multiple referrals per patient. This context requires support for one patient profile linked to multiple referrals and preservation of referral-specific history. The actual files, their formats, data cleansing, import mapping, and migration execution are not part of this documentation package.

## Decision references

- [Define patient identity, history, and registry data ownership](https://github.com/PapaShokry/Medical_referal_system/issues/5)
- [Set agency export and import contracts](https://github.com/PapaShokry/Medical_referal_system/issues/6)
