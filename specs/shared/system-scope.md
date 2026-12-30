# Shared reference: system scope and context

## Purpose

The Medical Referral System supports ERC Health & Care Department volunteers coordinating medical referrals for Palestinian casualties in Egypt. It replaces fragmented spreadsheet tracking with a shared operational record of patients, referrals, bookings, outreach, and follow-up.

## Actors and boundaries

- **Operational volunteer:** Uses the system to enter referral information, coordinate agency bookings, contact patients or caregivers, and record outcomes.
- **System Lead:** Provisions accounts, reviews every referral closure and reopening, and performs explicitly authorized deletion and recovery actions.
- **Patient or caregiver:** May provide information or confirm notification and attendance, but does not log in to the system.
- **Hospital or agency:** Remains an external party that supplies booking information or receives referral handoffs.

The system records coordination information from the physician's paper report. It does not diagnose, prescribe, or provide treatment.

Patient outreach is volunteer initiated. The system may prepare a WhatsApp `wa.me` link with text for the volunteer, but it does not send WhatsApp messages or other patient messages automatically. Automated WhatsApp messaging is deferred and is not part of this release.

## Current documentation destination

The current deliverable is an implementation-ready documentation package. It does not include application code, production setup, real patient data handling, migration execution, cutover, deployment, or rollback procedures.

The human has identified future implementation context: approximately 1,000 existing patient files with multiple referrals; a Vercel-first deployment followed later by a custom domain; and planned use of Vercel, Supabase, and Redis. These are planning constraints for the specifications, not authorization to provision services or process patient records in this documentation effort.

## Initial-release scope

All capabilities in the supplied draft are included in the initial product scope unless a resolved decision below narrows or replaces the draft:

- Referral intake, patient identity and profile handling
- Referral lifecycle and work queues
- Agency exports and booking intake
- Volunteer-initiated patient outreach and follow-up
- Missing-data visibility, supervisor review, analytics, and audit history
- English and Arabic interfaces with LTR and RTL layouts
- Resident registry lookup and clinical report attachment handling, subject to the shared security reference

The current scope does not include patient-facing accounts, clinical decision-making, automated patient messaging, production operations, or a pilot/cutover runbook.

## Decision references

- [Set release scope, actors, and operational boundaries](https://github.com/PapaShokry/Medical_referal_system/issues/2)
- [Choose feature-spec decomposition and shared-document boundaries](https://github.com/PapaShokry/Medical_referal_system/issues/4)
- [Set verification, pilot, and implementation handoff criteria](https://github.com/PapaShokry/Medical_referal_system/issues/10)
