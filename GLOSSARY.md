# Medical Referral System

The shared language of the referral coordination domain: who is being helped, what is being coordinated, and who may act. Use these terms exactly, in code, specs, commits and conversation.

## People and identity

**Patient**:
A person whose demographic and contact information is managed for **referral** coordination. A **Patient** may have multiple active and historical **Referrals**.
_Avoid_: case, beneficiary, client

**Patient Profile**:
The current verified record for a **Patient**, with a stable internal identifier, used for current coordination and outreach.
_Avoid_: patient record, master record, file

**Resident Registry**:
The existing resident-contact spreadsheet used as a read-only reference. A volunteer compares results and explicitly selects fields to apply to the system's **Patient Profile**.
_Avoid_: registry, master list, source of truth

## Referral coordination

**Referral**:
A distinct coordination episode for a **Patient**, based on a medical report or an external agency booking. A **Referral** keeps its own history even when the **Patient Profile** changes.
_Avoid_: case, ticket, order

**Intake Snapshot**:
The **Patient** and **Referral** information captured when a **Referral** is created. It preserves the context of that **Referral** even if the **Patient Profile** changes later.
_Avoid_: snapshot, copy, history

**Requested Service**:
A diagnostic, therapeutic or other service recorded from the source medical report and tracked separately through **Referral** follow-up. The system records the service; it does not diagnose or prescribe.
_Avoid_: procedure, item, order line

**Booking**:
An appointment or service arrangement supplied by an external hospital or agency. A **Referral** may have multiple **Bookings**, and each **Booking** keeps its own history.
_Avoid_: slot, appointment (when the arrangement is meant, not its date)

**Work Queue**:
An operational stage that groups **Referrals** waiting for a particular coordination action.
_Avoid_: stage, status, bucket, lane

**Contact Attempt**:
A recorded, volunteer-initiated effort to notify, remind or follow up with a **Patient** or caregiver. A phone call and a WhatsApp attempt on the same Cairo calendar day count as one daily **Contact Attempt**.
_Avoid_: call, touchpoint, follow-up

## Access

**System Lead**:
An authorized system user responsible for account provisioning, required review of **Referral** closure and reopening, and approved recovery and deletion actions.
_Avoid_: admin, administrator, superuser
