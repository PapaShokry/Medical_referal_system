# Intake without a report (S02 and S03)

`/referrals/outside` is the screen for a referral that arrives without a report
being digitalised first. It is reachable from the patient registry and it asks
one question first: where did this come from.

## Coordinated offline (S02)

A case worked over WhatsApp, a phone call or a field visit. It is entered with
its **true date**, and it lands in the queue it has actually reached, which is
why the screen offers the active queues and not "Ready to Send" alone. The date
cannot be in the future: a retroactive case happened already, and a date in the
future is a typo that would put the case at the bottom of every list.

## Agency booked without a report (S03)

The agency made an appointment and ERC has no report on file. The referral
starts at **Awaiting Patient Notification** with the booking attached, whatever
queue the form was left on, because that is what has happened: there is a date
and the patient has not been told.

## What both record

The source is stamped into the referral's intake snapshot (`retroactive_offline`
or `external_agency_no_report`), with the time it was recorded and the true
date, and an audit event says which of the two it was. The record therefore says
how it arrived rather than looking like an ordinary intake that lost its report.

Identity rules are lighter here than in the ordinary intake, on purpose: a case
coordinated offline often arrives with a name and a phone, and an agency booking
arrives with whatever the agency had. What is given must still be valid (an
Egyptian mobile, a Palestinian ID with a correct check digit), and the name is
required.

## Proven

Both paths were driven on the live site and read back from the database: the
retroactive case landed in Follow-Up due 20 December 2026 with the source
recorded and no booking; the agency case landed in Awaiting Patient Notification
due 20 February 2027 with one booking row and the source recorded. Both
temporary records, their audit rows and the booking were deleted afterwards.
