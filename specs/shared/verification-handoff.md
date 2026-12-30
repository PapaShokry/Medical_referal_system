# Shared reference: verification and implementation handoff

## Readiness evidence

Implementation may begin only when:

- Feature specifications and shared references are complete and consistent.
- Each feature has traceable, testable acceptance criteria.
- Synthetic test fixtures cover normal, incomplete, conflicting, replayed, and exceptional cases.
- Architecture, data, and security designs have review sign-off.
- Build and environment setup are reproducible.
- No unresolved blocking assumptions remain.
- The System Lead approves implementation readiness.

## Required verification

The implementation must provide:

- Unit tests for domain rules and validation
- Integration tests for persistence, authorization, external integrations, and batch behavior
- End-to-end tests for complete referral workflows
- English/LTR and Arabic/RTL tests, including language switching without data corruption
- Responsive-layout and basic browser-accessibility checks
- Supervisor-review and audit-history tests
- Backup and recovery validation, including attachment-reference consistency

Tests must assert externally observable behavior against the acceptance criteria, not implementation details. The implementation handoff must define exact commands, evidence, and pass thresholds.

## Sensitive-data handling in verification

Use synthetic or appropriately de-identified fixtures. Do not put real patient records, attachment links, credentials, or production exports into source control, test output, screenshots, or public issue content.

## Explicitly excluded operations

This package does not provide pilot, real-data migration, production cutover, rollback, Vercel provisioning/deployment, custom-domain setup, or production recovery runbooks. The operational recovery objectives in [Security, privacy, audit, and recovery](security-privacy-recovery.md) are product requirements, not authorization to execute recovery or deployment work.

## Decision reference

- [Set verification, pilot, and implementation handoff criteria](https://github.com/PapaShokry/Medical_referal_system/issues/10)
