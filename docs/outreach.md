# Outreach: the call list

`/outreach` is the screen a volunteer opens when it is their turn to call
patients. It is built from four pieces that are each testable on their own.

## Who is on the list

`src/lib/outreach-queue.ts` decides. A referral joins the list for a reason the
volunteer can read, and the reasons are ordered by what to do first:

1. **Missed appointment** - the appointment date has passed and the referral is
   waiting for a new date.
2. **Promised retry** - the volunteer set a retry date and it has arrived.
3. **Appointment reminder** - the referral is in the reminder queue.
4. **No answer yet** - the last attempt was an unanswered call.
5. **Never contacted** - nobody has tried.

Inside a reason the longest wait is at the top, measured from the last attempt
when there is one and from the referral otherwise. A patient who answered drops
off the list: the reason is the work, and there is no work left.

## The five-minute lease

`src/lib/outreach.ts` holds the lease rule and `contact_locks` holds the state.
Opening contact on a patient writes a lock owned by the volunteer, and for five
minutes anybody else sees who holds it and how long is left. An expired lease is
free again, so a volunteer who walks away does not block the case forever.

## Recording an attempt

`src/lib/contact-attempt.ts` validates and normalises what the form sends:
channel and outcome must be known values, a confirmed or declined appointment
must name the person who said so, and a retry date is read day first and cannot
be in the past. The table stores one row per channel, and the spec's rule that a
day counts once however many channels were tried (AT-09) is derived from those
rows rather than stored.

## The WhatsApp link

The number is normalised to the international form the spec gives (local
`01037191584` becomes `201037191584`) and the message is filled from the
template placeholders: `{{patient_name}}`, `{{hospital_name}}`,
`{{appointment_date}}`, `{{appointment_time}}`, `{{specialty}}`,
`{{instructions}}`. An unknown placeholder is left as written so a missing value
is visible rather than silently blank.

## What is not built

- The follow-up survey (post-care status per service) is still on the referral
  record, not in this screen.
- Per-service verification is not on this screen; it lives where the services
  are recorded.
