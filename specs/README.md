# Medical Referral System specification package

This package turns the source draft and resolved product decisions into implementation-oriented feature specifications and shared references. The feature specifications are the requirements source of truth; shared references own cross-cutting definitions and policies.

## Shared references

- [System scope and context](shared/system-scope.md)
- [Domain and data model](shared/domain-and-data-model.md)
- [Architecture and external services](shared/architecture.md)
- [Security, privacy, audit, and recovery](shared/security-privacy-recovery.md)
- [Verification and implementation handoff](shared/verification-handoff.md)
- [Project glossary](../GLOSSARY.md)

## Feature specifications

- [Patient intake and identity](features/patient-intake-and-identity.md)
- [Referral lifecycle and queues](features/referral-lifecycle-and-queues.md)
- [Agency exchange](features/agency-exchange.md)
- [Outreach and follow-up](features/outreach-and-follow-up.md)
- [Supervision, localization, and reporting](features/supervision-localization-reporting.md)
- [UI transformation and healthcare operations shell](features/ui-transformation.md)

## Source and decision basis

The supplied [Medical Referral System draft](../Medical%20Referral%20System_draft%20for%20documentation.md) is the baseline for behaviors not contradicted by a resolved decision. The feature documents link to the relevant decision issues where a decision materially changes or constrains the draft.

The package intentionally excludes application implementation, production service provisioning, real-patient-data processing, migration/cutover execution, deployment, and rollback procedures. Platform and data-volume statements in the shared references capture intended direction only; they do not authorize those operations.
