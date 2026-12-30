# Feature: outreach and follow-up

## Problem Statement

Volunteers need to notify patients about bookings, remind them of appointments, record unsuccessful attempts, and follow up on attendance and services without duplicate concurrent outreach or automatic patient messaging.

## Solution

Support volunteer-selected phone and WhatsApp contact, manual prefilled `wa.me` links, durable contact history, agreed reminder cues, and the shared patient-level contact lock. Handle physician report attachments under the access model in the shared security reference.

See [System scope and context](../shared/system-scope.md), [Security, privacy, audit, and recovery](../shared/security-privacy-recovery.md), [Domain and data model](../shared/domain-and-data-model.md), and [Referral lifecycle and queues](referral-lifecycle-and-queues.md).

## User Stories

1. As an operational volunteer, I want to select phone or WhatsApp for an outreach attempt, so that I can use the appropriate manual channel.
2. As an operational volunteer, I want to open a prefilled WhatsApp link, so that I can prepare a message without the system sending it.
3. As an operational volunteer, I want the system to normalize an Egyptian phone number for the `wa.me` link, so that the link uses a consistent country-code format.
4. As an operational volunteer, I want opening a WhatsApp link not to change referral status, so that a link launch is not mistaken for a sent message.
5. As an operational volunteer, I want to explicitly mark a WhatsApp message as sent, so that only confirmed actions update the record.
6. As an operational volunteer, I want an unsuccessful call or WhatsApp attempt to record channel, outcome, details, and an optional retry date, so that the next volunteer has context.
7. As an operational volunteer, I want call and WhatsApp attempts on the same Cairo calendar day to count as one daily attempt, so that attempt counts reflect the agreed rule.
8. As an operational volunteer, I want notification confirmation to record the confirming person's name and relationship to the patient, so that the record shows who received the information.
9. As an operational volunteer, I want appointment reminders to become due on the appointment date, so that I can contact the patient at the relevant time.
10. As an operational volunteer, I want a WhatsApp-sent reminder cue scheduled for the next Cairo calendar day, so that follow-up timing is consistent.
11. As an operational volunteer, I want to record attendance, service completion, complaints, and next follow-up, so that post-appointment coordination is complete.
12. As an operational volunteer, I want each requested service verified separately, so that a partially completed referral remains visible for follow-up.
13. As an operational volunteer, I want an active contact workflow to prevent me from opening another patient/referral until I record an outcome, so that I do not abandon an in-progress attempt.
14. As another volunteer, I want to see that a patient has an unresolved contact workflow and be prevented from duplicate contact, so that two people do not contact the same patient concurrently.
15. As a System Lead, I want to recover an abandoned contact workflow with a reason while preserving its unfinished attempt, so that work can resume safely.
16. As an active volunteer, I want to upload a clinical report attachment and view/download it through the application, so that source documentation is available to authorized coordinators.
17. As an authorized user, I want attachment link access and app actions audited, so that sensitive attachment handling is reviewable.

## Implementation Decisions

- Patient outreach is manual and volunteer initiated. No automatic patient messaging or automated WhatsApp sending is part of this release.
- Normalize Egyptian phone numbers by removing leading zeros, spaces, and dashes and prepending `20`; open an encoded prefilled `wa.me` link.
- Opening a link does not change referral status. The volunteer must explicitly mark it sent.
- An attempt combining phone and WhatsApp on the same Cairo calendar day counts as one daily outreach attempt.
- Record attempt date, channel, outcome/details, retry date, actor, timestamp, confirmer name/relationship where applicable, and relevant appointment/notification state.
- A contact workflow uses a shared patient-level lock. After five minutes without a recorded outcome, notify the volunteer and keep the lock active; do not release it automatically. A System Lead may recover/reassign it with a reason and audit record.
- Reminder cues are internal scheduling work, not messages delivered automatically to patients.
- Clinical attachment storage, static-link implications, access, and audit requirements are defined in [Security, privacy, audit, and recovery](../shared/security-privacy-recovery.md).

## Testing Decisions

- Test number normalization with leading zeroes, spaces, and dashes using synthetic numbers.
- Verify that opening a link does not change state and only explicit confirmation records sending.
- Test same-day cross-channel counting and Cairo date boundaries.
- Test failed-attempt detail, optional retry date, notification confirmer, and due-date behavior.
- Test contact locking for the initiating volunteer and other volunteers, including the five-minute notification, continued lock, and audited System Lead recovery.
- Test app authorization and audit events for attachment actions without assuming control over direct access after a static link is shared.
- Test that partial service outcomes remain pending and visible.

## Out of Scope

- Automatic WhatsApp or other patient-message delivery
- Clinical diagnosis or treatment
- Revoking a Google Drive link through application authorization alone
- A legally determined retention period

## Further Notes

Decision basis: [Define outreach, reminders, and contact-attempt behavior](https://github.com/PapaShokry/Medical_referal_system/issues/8), [Set security, privacy, and audit requirements](https://github.com/PapaShokry/Medical_referal_system/issues/7), [Set clinical attachment access and signed-URL policy](https://github.com/PapaShokry/Medical_referal_system/issues/12), and [Resolve referral lifecycle and queue invariants](https://github.com/PapaShokry/Medical_referal_system/issues/3).
