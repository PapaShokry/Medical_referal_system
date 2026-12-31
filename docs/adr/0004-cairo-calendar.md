# Due dates and daily contact attempts use the Africa/Cairo calendar

A referral's due date, its reminder window and the rule that a phone call and a WhatsApp attempt on the same day count as one **Contact Attempt** are calendar days in `Africa/Cairo`, not UTC days and not the server's local day. The alternative, UTC, would roll a day over at 2am or 3am Cairo time, so an evening attempt and the next morning's attempt would count as two, and a referral due "today" would flip early.

## Consequences

- Any date arithmetic in a Postgres function must use `Africa/Cairo` explicitly; `current_date` on a UTC server is the wrong day for part of every day.
- Tests that depend on the current day must inject the day rather than read the clock.
