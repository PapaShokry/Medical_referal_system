# Medical Referral System Glossary

## Patient
A person whose demographic and contact information is managed for referral coordination. A patient may have multiple active and historical referrals.

## Patient Profile
The current verified record for a patient. It has a stable internal identifier and is used for current coordination and outreach.

## Referral
A distinct coordination episode for a patient, based on a medical report or an external agency booking. A referral retains its own history even when the patient's current profile changes.

## Requested Service
A diagnostic, therapeutic, or other service recorded from the source medical report and tracked separately through referral follow-up. The system records the service; it does not diagnose or prescribe.

## Booking
An appointment or service arrangement supplied by an external hospital or agency. A referral may have multiple bookings; each booking retains its own history.

## Work Queue
An operational stage that groups referrals waiting for a particular coordination action.

## Intake Snapshot
The patient and referral information captured when a referral is created. It preserves the context of that referral even if the current Patient Profile later changes.

## Resident Registry
The existing resident-contact spreadsheet used as a read-only reference. A volunteer compares results and explicitly selects fields to apply to the system's Patient Profile.

## Contact Attempt
A recorded, volunteer-initiated effort to notify, remind, or follow up with a patient or caregiver. A phone call and WhatsApp attempt on the same Cairo calendar day count as one daily attempt.

## System Lead
An authorized system user responsible for account provisioning, required review of referral closure and reopening, and approved recovery and deletion actions.
