# Feature: agency exchange

## Problem Statement

Volunteers need reliable referral handoffs to external agencies and a safe way to record returned bookings without losing work, overwriting verified patient information, or creating duplicate bookings.

## Solution

Provide the two confirmed export formats and a preview-confirm workflow for dispatch. Accept booking data through the confirmed input paths, validate and match rows before commit, and make replay safe while preserving progress and audit history.

See [Domain and data model](../shared/domain-and-data-model.md), [Security, privacy, audit, and recovery](../shared/security-privacy-recovery.md), and [Referral lifecycle and queues](referral-lifecycle-and-queues.md).

## User Stories

1. As an operational volunteer, I want one export row per referral with multiple requested services combined in one cell, so that the agency receives a usable handoff.
2. As an operational volunteer, I want the SharePoint CSV to contain exactly the agreed 14 columns in the agreed order, so that it matches the receiving format.
3. As an operational volunteer, I want a compact email table with exactly the agreed 10 columns, so that I can copy it into an agency message.
4. As an operational volunteer, I want preview counts and missing-field warnings before export, so that I can make an informed choice about incomplete referrals.
5. As an operational volunteer, I want to export all selected referrals, complete referrals only, or cancel to edit, so that missing data does not silently determine what is sent.
6. As an operational volunteer, I want exported rows to remain Ready to Send until dispatch is confirmed, so that file generation is not treated as actual handoff.
7. As an operational volunteer, I want to confirm only the rows actually dispatched, so that only those referrals advance.
8. As an operational volunteer, I want changes made after export shown before dispatch confirmation, so that I do not confirm stale values without review.
9. As an operational volunteer, I want intentional resends recorded separately with a reason, so that dispatch history remains understandable.
10. As an operational volunteer, I want to import agency bookings from supported files, pasted tables, or manual entry, so that returned information can be recorded regardless of how it arrives.
11. As an operational volunteer, I want import columns mapped and dates previewed before commit, so that incorrect source interpretation is caught early.
12. As an operational volunteer, I want invalid required booking values held for correction, so that incomplete data does not become a confirmed booking.
13. As an operational volunteer, I want a patient and referral match reviewed separately, so that an agency booking is not attached to the wrong coordination episode.
14. As an operational volunteer, I want ambiguous booking candidates compared side by side, so that I can correct, add, or ignore a booking deliberately.
15. As an operational volunteer, I want replayed or renamed imports to skip clear repeats, so that repeated uploads do not create duplicate bookings.
16. As an operational volunteer, I want a retry to resume outstanding rows without changing completed rows, so that transient failures do not require restarting a batch.
17. As an operational volunteer, I want confirmed progress, reminders, service outcomes, and contact history preserved during import replay, so that old data cannot regress current work.
18. As a System Lead, I want imports, dispatch confirmations, corrections, and manual match decisions audited, so that sensitive operational changes are reviewable.
19. As an operational volunteer, I want valid bookings for a new patient ID tracked despite incomplete demographics, so that notification work can proceed while missing data is completed later.

## Implementation Decisions

### Exports

Use latest verified patient demographics, residence, and contact information with the original referral-specific medical information. Preserve intake snapshots.

**SharePoint CSV:** UTF-8 with BOM; exactly 14 columns in this order:

1. الاسم الرباعي
2. رقم الهوية
3. الجنس
4. العمر
5. مركز الإقامة
6. رقم العمارة
7. رقم الشقة
8. رقم واتساب
9. رقم هاتف إضافي
10. التشخيص الطبي
11. الخدمة المطلوبة
12. درجة الخطورة
13. تاريخ التقرير الطبي
14. ملاحظات الإحالة

Exclude `إرفاق قرار التغطية`.

**Compact email HTML table:** exactly 10 columns in this order:

1. م
2. الاسم
3. الهوية
4. العمر/الجنس
5. مركز الإقامة
6. أرقام التواصل
7. التشخيص
8. الخدمة المطلوبة
9. درجة الخطورة
10. ملاحظات

### Dispatch

- Preview the selection, complete/incomplete counts, and missing fields per referral. Offer Export All, Export Complete Only, and Cancel and Edit.
- Previewing, downloading, or copying does not change referral state. Keep the selection after export.
- Volunteers explicitly confirm dispatched rows. Advance only confirmed rows and show changes since export first.
- Record dispatch separately from export generation. Repeated confirmation is idempotent. Intentional resend requires a reason and preserves previous dispatch and referral history.

### Booking intake

Accept `.xlsx`, CSV, pasted email tables, and manual entry. Apply matching, validation, replay protection, and audit rules consistently.

- A confirmed booking requires patient ID, hospital, and appointment date. Hold missing or invalid required values for correction.
- Optional values include name, appointment time, location, specialty, booked procedure, contact person, phone, accommodation, and notes.
- A confirmed booking enters Awaiting Patient Notification. A valid new patient ID may create a profile and agency-origin referral even without a prior ERC report.
- Blank imported values preserve existing values. Show conflicts side by side; field updates require a volunteer selection, and identity corrections require System Lead approval.
- Match using an agency booking identifier where available. Otherwise compare patient ID, resolved referral, hospital, and date, with specialty, procedure, revisions, and import history as supporting evidence.
- For ambiguous rows, allow the volunteer to correct an existing booking with a reason, add a booking while retaining both, or ignore the duplicate. Recheck matching and progress at commit time.
- Track batches as Draft, Under Review, Partially Committed, Completed, or Cancelled. Keep outstanding work open; count skipped duplicates separately.
- Record batch identity, source/format, filename where applicable, actors, timestamps, row outcomes, affected records, and manual decisions.

## Testing Decisions

- Verify exact column counts and ordering, text encoding, and excluded export field.
- Test all three export choices and prove that export alone does not advance referral state.
- Test partial dispatch and intentional resend audit history.
- Use synthetic imports with valid, invalid, duplicate, ambiguous, and conflicting rows across supported input paths.
- Test replay across renamed files, different batches, and retries; prove that confirmed progress and current state do not regress.
- Test that unresolved rows can be corrected later without duplicating successful commits.

## Out of Scope

- A separate printable referral-report surface
- Automatic dispatch to agencies
- Actual migration of the future corpus of patient files
- Production cutover and deployment

## Further Notes

Decision basis: [Set agency export and import contracts](https://github.com/PapaShokry/Medical_referal_system/issues/6), [Define patient identity, history, and registry data ownership](https://github.com/PapaShokry/Medical_referal_system/issues/5), and [Resolve referral lifecycle and queue invariants](https://github.com/PapaShokry/Medical_referal_system/issues/3).
