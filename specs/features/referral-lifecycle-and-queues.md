# Feature: referral lifecycle and queues

## Problem Statement

Volunteers need to know what action each referral needs next and to preserve progress through bookings, postponements, missed appointments, partial service completion, closure, and reopening.

## Solution

Use the supplied 20-state lifecycle and named work queues as the baseline. Enforce the resolved transition guardrails, retain referral and booking history, and show due work according to the agreed Cairo-time and priority rules.

See [System scope and context](../shared/system-scope.md), [Domain and data model](../shared/domain-and-data-model.md), and the [project glossary](../../GLOSSARY.md).

## User Stories

1. As an operational volunteer, I want each referral to occupy its current operational queue, so that I can identify the next required action.
2. As an operational volunteer, I want emergency referrals shown ahead of urgent and routine work, so that the highest-acuity coordination receives attention first.
3. As an operational volunteer, I want queue sorting to reflect due work and queue-specific ordering, so that overdue and time-sensitive cases are easy to act on.
4. As an operational volunteer, I want a referral created from an ERC report to enter the initial referral workflow, so that agency handoff can begin.
5. As an operational volunteer, I want a confirmed booking without an initial ERC report to create an agency-origin referral, so that an already-booked patient can be notified and tracked.
6. As an operational volunteer, I want to generate an agency export without changing a referral's queue, so that generating a file is not confused with dispatching it.
7. As an operational volunteer, I want to confirm exactly which referrals were sent, so that only dispatched referrals advance.
8. As an operational volunteer, I want a newly confirmed booking to enter the patient-notification queue immediately, so that notification is not delayed by a stale due date.
9. As an operational volunteer, I want notification confirmation to record who confirmed and their relationship to the patient, so that confirmation has useful context.
10. As an operational volunteer, I want a known postponed date to return to notification, so that the patient can be told about the revised appointment.
11. As an operational volunteer, I want a postponement without a new date to enter Waiting for New Date, so that the case remains visible for agency follow-up.
12. As an operational volunteer, I want did-not-attend and cancellation outcomes routed to Waiting for New Date, so that the referral remains actionable.
13. As an operational volunteer, I want all bookings for one referral retained, so that multiple appointments are not lost or treated as duplicate referrals.
14. As an operational volunteer, I want the earliest pending booking highlighted, so that I can see the nearest upcoming appointment.
15. As an operational volunteer, I want each requested service verified separately, so that partial completion is not mistaken for full completion.
16. As an operational volunteer, I want partial service completion to move the case to Follow-Up while preserving pending services, so that unfinished care coordination remains visible.
17. As an operational volunteer, I want to transfer an emergency case with a mandatory written clinical justification, so that the urgent queue change is explainable.
18. As an operational volunteer, I want to close a referral with pending services only when a written explanation is supplied, so that exceptions are documented without deleting pending work.
19. As a System Lead, I want every closure and reopening reviewed, so that these terminal or resumed decisions receive oversight.
20. As an operational volunteer, I want reopening to specify a target active queue and written justification, so that the referral resumes in a deliberate state.
21. As an operational volunteer, I want reopened cases assigned a newly relevant due date, so that their urgency is recalculated.
22. As an operational volunteer, I want historical booking dates and revisions preserved, so that postponement does not erase the earlier appointment.

## Implementation Decisions

- The supplied 20-state lifecycle remains the normative baseline; preserve its state names and transition intent unless an explicit resolved decision narrows it.
- Queues include Ready to Send, Awaiting Booking, Awaiting Patient Notification, Appointment Reminders, Follow-Up, Waiting for New Date, and Closed.
- Closure with pending services is permitted only with a written explanation. Pending service records remain preserved. System Lead review is required.
- Reopening requires a selected active target queue, written justification, a relevant new due date, and System Lead review.
- Any volunteer may transfer a case to the emergency queue with mandatory clinical justification.
- A known new appointment date returns to Awaiting Patient Notification immediately. A postponement without a date and did-not-attend/cancellation route to Waiting for New Date.
- Multiple bookings remain attached to one referral; highlight the earliest pending booking.
- Daily due-date and attempt calculations use the `Africa/Cairo` calendar.

### Baseline workflow states

The supplied draft defines these 20 workflow actions. The queue names and resulting behavior below are normative unless a resolved decision above explicitly changes them.

| State | Action | Result |
| --- | --- | --- |
| S01 | Standard intake | Record referral information from the report and link or create a patient profile; proceed to Ready to Send. |
| S02 | Retroactive emergency | Record an emergency coordinated offline, including its true historical date; place it in the appropriate active or follow-up queue. |
| S03 | External agency intake | Record a booking without an initial ERC report; proceed to Awaiting Patient Notification. |
| S04 | Export generation | Generate an agency export; keep the referral in Ready to Send. |
| S05 | Confirm batch sent | Advance only referrals the volunteer confirms were dispatched to Awaiting Booking. |
| S06 | Commit booking | Save a confirmed hospital booking; proceed to Awaiting Patient Notification immediately. |
| S07 | Open WhatsApp link | Open a prefilled `wa.me` link; do not change referral state. |
| S08 | Mark WhatsApp sent | Record the volunteer's confirmation and schedule an internal reminder cue for the next Cairo calendar day. |
| S09 | Failed notification attempt | Record channel, outcome/details, and optional retry date; keep the referral due in Awaiting Patient Notification. |
| S10 | Confirm patient notification | Record confirmer name and relationship; proceed to Appointment Reminders, due on the appointment date. |
| S11 | Appointment-day unreached | Record the attempt; keep the referral due in Appointment Reminders. |
| S12 | Attended and service completed | Record attendance and each service outcome, complaints, and required next follow-up; proceed to Follow-Up. |
| S13 | Did not attend or cancelled | Record the outcome and route to Waiting for New Date. |
| S14 | Postponed with new date | Preserve the previous booking revision, save the new date, and return to Awaiting Patient Notification immediately. |
| S15 | Postponed without new date | Record the delay and route to Waiting for New Date. |
| S16 | Agency check outcome | Record the agency update; remain in Waiting for New Date or return to Awaiting Patient Notification when a date is received. |
| S17 | Quality follow-up | Record post-care status; require a next follow-up date when more care is needed and remain in Follow-Up. |
| S18 | Emergency queue transfer | Transfer to the emergency queue with mandatory written clinical justification and recalculated due dates. |
| S19 | Close referral | Require a closure reason. Pending services may remain if the written explanation is supplied; preserve those service records and send the closure for System Lead review. |
| S20 | Reopen referral | Select an active target queue, provide written justification, assign a relevant due date, and send the reopening for System Lead review. |

## Testing Decisions

- Test each supported transition and its required fields, queue result, and due-date behavior.
- Include cases for emergency transfer, postponed with and without a new date, did-not-attend, multiple bookings, partial services, closure with pending work, and reopening.
- Verify that closure/reopening creates supervisor-review work and that decisions are auditable.
- Verify that historical booking revisions and referral snapshots remain unchanged after updates.
- Test queue ordering through visible queue results, not internal sorting implementation.

## Out of Scope

- Clinical decision-making or changing clinical acuity on the system's own authority
- Automatic patient messages
- Pilot, cutover, production deployment, or rollback procedures

## Further Notes

Decision basis: [Resolve referral lifecycle and queue invariants](https://github.com/PapaShokry/Medical_referal_system/issues/3), [Define user experience, localization, and reporting requirements](https://github.com/PapaShokry/Medical_referal_system/issues/9), and [Set outreach, reminders, and contact-attempt behavior](https://github.com/PapaShokry/Medical_referal_system/issues/8).
