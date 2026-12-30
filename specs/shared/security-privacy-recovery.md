# Shared reference: security, privacy, audit, and recovery

## Identity and access

- Disable public self-signup. A System Lead provisions user accounts.
- Only active users may access the application. Active volunteers can read and write operational records; System Leads manage provisioning and perform the additional review and recovery responsibilities specified here and in the feature documents.
- Patients have no application login.
- Enforce authorization on the server and database, not only in the user interface. Keep privileged service credentials server-side. Never expose a Supabase service-role or secret key in a browser.
- Enable row-level security on exposed Supabase tables and write policies for the actual role and record-access model. An authenticated session alone is not sufficient authorization.

No additional MFA requirement was selected for this specification.

## Audit history

Maintain append-only audit history for entity changes, including actor, timestamp, previous and new values, and any required reason. Audit sensitive record and attachment access, link exposure, exports, profile corrections, merge decisions, closure/reopening review, import decisions, and authorized overrides.

Audit evidence must remain available when a record is explicitly deleted; deletion must not silently erase the evidence needed to explain the action.

## Contact workflow concurrency

Starting a contact workflow creates a shared patient-level lock. While the workflow is unresolved:

- The volunteer must record each attempt's channel, outcome, and relevant details before closing the workflow.
- That volunteer cannot edit unrelated details or open another patient/referral.
- Other volunteers cannot contact or edit the same patient.
- After five minutes without a recorded outcome, notify the volunteer and keep the workflow blocked. Do not silently release the lock.
- A System Lead may recover or reassign an abandoned workflow with a recorded reason. Preserve the unfinished attempt and audit the override.

## Clinical attachment access

- Store clinical report attachments in Google Drive using server-side credentials.
- Active volunteers may upload, view, or download through the application; System Leads may view or download. Inactive users and unauthorized clients must not receive links.
- Use a static, non-expiring Drive link with link access. Possession of that link is sufficient for direct access, and application authorization alone cannot revoke it. Treat the link as sensitive data.
- Audit application-controlled upload, preview/view initiation, link creation or exposure, download initiation, delete/replacement, and authorization failures. The application cannot assert that it observed access after the link leaves the application.
- Supabase signed URLs are not used for these attachments.

## Retention and deletion

- Retain patient records indefinitely as an operational decision; this is not a legal-retention determination.
- Retain contact history with the patient/referral and attachments with their referral.
- Agency import/export artifacts have no separate fixed retention period. Keep active operational and batch history; do not infer an archive duration.
- Only the System Lead may authorize deletion of patient records, contact history, attachments, or related operational artifacts. Deletion is explicit and audited.
- Any external legal, clinical, or institutional retention obligation remains outside this operational decision.

## Backup and recovery

- Recovery Point Objective: up to 24 hours of database changes may be lost.
- Recovery Time Objective: restore service within 24 hours.
- The System Lead owns recovery approval and execution coordination.
- Restore testing is quarterly and must validate database relationships, audit history, and attachment references. Report missing or changed external Drive files; do not silently accept broken references.
- Test restores in an isolated or otherwise approved recovery target. Do not expose real patient data to unauthorized users.

## Decision references

- [Set security, privacy, and audit requirements](https://github.com/PapaShokry/Medical_referal_system/issues/7)
- [Set clinical attachment access and signed-URL policy](https://github.com/PapaShokry/Medical_referal_system/issues/12)
- [Set patient-data retention and recovery targets](https://github.com/PapaShokry/Medical_referal_system/issues/13)
