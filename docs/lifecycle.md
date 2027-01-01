# The referral lifecycle

The spec states twenty transitions (S01-S20). Five are built and reachable from a
referral record: dispatch confirmed, booking committed, postponed, closed,
reopened. The rest are the work now in progress, and `src/lib/lifecycle.ts` is
the table they are built from.

The table answers three questions for every action: which queues it may be taken
from, where it sends the referral, and what it must capture first. The screen
will read it to offer only the buttons that are legal where the referral is, the
database enforces the same rules, and the tests check the pairs the spec forbids
(a confirmation from a queue the patient was never told in, an attendance after
the case is closed, a second booking commit).

Two rules from the spec are worth stating here because they are easy to lose:

- Recording an attempt is not a transition. A failed call, a sent WhatsApp
  message and a follow-up check leave the referral in its queue; they add to the
  record. Only a confirmation, an attendance, a non-attendance, an agency date,
  a transfer or a closure moves it.
- A patient who did not attend goes to Follow-Up with a reason, or to Waiting for
  a New Date through the transfer action. The spec allows both, so the screen
  asks which rather than choosing.

## What the walk proved

Driven on the live site as a volunteer, on a temporary referral that was then
deleted with everything hanging off it (bookings, attempts, audit rows, review
request, services, patient):

dispatch confirmed → booking committed (hospital and date, one booking row) →
WhatsApp marked sent → patient confirmed by name (an attempt recorded) →
attended with a next follow-up date → follow-up check moved the due date →
transferred to Waiting for a New Date with a reason → agency check added a
second booking revision and moved it back → close, which files a closure review
request for a System Lead rather than closing on the spot.

Each step wrote its audit event and each step left the record on the queue the
table says. Two refusals were exercised too: a transition offered from the wrong
queue is not shown at all, and a transfer without a reason is refused by the
database and the refusal is shown in the volunteer's language rather than as the
database's English sentence.
