# Shared reference: architecture and external services

## Confirmed direction

The planned application will be hosted on Vercel, use Supabase for the system's application data and account capabilities, and use Redis as a fast-memory service. The first deployment is intended to use a Vercel-provided domain; moving to the human's custom domain is a later step.

The exact Redis responsibilities, cached data, expiry/invalidation behavior, and fallback behavior have not been specified. No patient, referral, booking, audit, or contact record may depend on Redis as its sole durable source. Resolve the Redis design before an implementation relies on it.

This reference records planned direction only. It does not specify production credentials, project provisioning, deployment steps, domain configuration, or operational cutover.

## External data and attachment services

- The resident-contact spreadsheet `بيانات التواصل الصحي` is a read-only reference, queried through a server-side integration. Results are suggestions; a volunteer explicitly selects fields to apply.
- Clinical report attachments are stored in Google Drive using server-side credentials. The application restricts who can upload or obtain a link, while the link itself is static and accessible to anyone who possesses it. Treat links as sensitive data. See [Security, privacy, audit, and recovery](security-privacy-recovery.md).
- Agency exports and imports follow the contracts in [Agency exchange](../features/agency-exchange.md).

## Architecture constraints

- Supabase/Postgres is the durable source of truth for application records. Keep credentials with privileged access server-side; never expose a service-role or secret key in a browser client.
- Any table exposed through Supabase's Data API requires an explicit access model and row-level security. Authentication alone is not authorization; policies must match the volunteer/System Lead model.
- Registry and Google Drive credentials remain server-side.
- External integrations must surface failures to the user and retain enough audit context for review. Do not silently treat an unavailable registry, Drive file, or Redis service as a successful operation.
- Reminder dates and daily attempt counting use the `Africa/Cairo` calendar.

## Future data onboarding and deployment

The future application is expected to handle about 1,000 patient files containing multiple referrals. No source file corpus or patient-level data is included here. The detailed import/migration process, production deployment, custom-domain transition, and operational cutover remain outside this documentation effort.

## Decision references

- [Set security, privacy, and audit requirements](https://github.com/PapaShokry/Medical_referal_system/issues/7)
- [Set clinical attachment access and signed-URL policy](https://github.com/PapaShokry/Medical_referal_system/issues/12)
- [Set patient-data retention and recovery targets](https://github.com/PapaShokry/Medical_referal_system/issues/13)
