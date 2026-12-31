# Settings and support

## What a volunteer can change

One thing: the display name other volunteers see. `src/lib/profile.ts` holds the
rule (two to sixty characters, at least one letter, no control characters) and
the name is stored on the volunteer's own `application_users` row, so nobody can
rename anybody else.

Everything else on that screen is read-only and says why: the role and the
password are set by a System Lead, because accounts are provisioned and there is
deliberately no self-registration and no password reset. A forgotten password is
a message to the lead, not a button. That is the owner's decision, recorded in
`docs/open-questions.md`.

The screen also shows the sign-in email, the current language, and the deployed
version (`VERCEL_GIT_COMMIT_SHA`, shortened), because those are the three things
a person is asked about when something looks wrong.

## Support

`/support` is written content, not a form: who to ask, the four tasks a
volunteer does most, and what each queue means. The queue glossary is generated
from `QUEUES` in `src/lib/referral-domain.ts`, so a queue added to the lifecycle
without an explanation fails `tests/support-keys.test.ts` in both languages
rather than appearing on the help screen as a bare stored value.
