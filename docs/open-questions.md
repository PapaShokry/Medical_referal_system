# Open questions

Decisions that are waiting on the owner. Nothing here is implemented in either direction; each entry says what is blocked and what the options are.

## Account provisioning

**Question:** when someone needs access, does a System Lead create the account, or does a volunteer register and wait for approval?

**Blocked by this:** the sign-in route exists (email and password against Supabase Auth, with sign-out and a no-access state for an account that has no role), but there is deliberately **no self-registration and no password reset**. Both widen who can reach the system, so neither is built until this is answered.

**Options:**

1. **System Lead provisions** (current assumption in the specs): the lead creates the auth user, sets the `application_users` row with a role, and tells the person their password. No public sign-up at all.
2. **Volunteer self-registers, System Lead approves**: a public registration form creates an auth user with no role, which lands on the no-access state until a lead sets the role.

Until this is decided, the app assumes option 1 and there is no way to create an account from the interface.

## Dark theme

**State:** built. The system preference decides (`prefers-color-scheme`), and every colour in the interface is a token, so the dark values are a second set of the same names and no component knows a colour. There is no on-screen toggle: one would be a preference the app has to store per user, which is a decision about the account, not about the theme.

## Arabic in exports

Screens are Arabic-first. The agency export keeps its English column names and English queue values because the column contract is agreed with the receiving agency; translating it would break whoever consumes the file. If the receiving side wants Arabic values, that is a new agreement, not a translation.

## The complaints card

**Question:** the referral record has no complaints table, and the owner's spreadsheet had a column for it.

**State:** the case page shows the complaints row with a dash and a note saying the data was not captured, rather than inventing a table. Adding one is a schema change plus intake fields, so it waits for the owner's answer.

## The agency round trip: a fourteenth column

**Question:** the agency export carries exactly the fourteen columns the spec names, and none of them is a referral identifier. When a patient has two open referrals, the returned file cannot say which row belongs to which referral.

**State:** the import refuses such rows and shows them as ambiguous in the preview instead of guessing. Two ways out: add a fifteenth column (a referral identifier) and agree it with the receiving agency, or accept that a patient with two open referrals cannot be updated by file. Both need the owner, because the column set is an agreement with the agency.

## Repository visibility

**Question:** whether the repository stays public.

**State:** it is public today and nothing in the code depends on it either way. No patient, referral or hospital data is committed, and the seed file used to load the demonstration data is kept out of the repository and out of its history.

## Terminology (decided)

The owner read the proposed terminology list and approved it on 31 December 2026. These are now the words the interface uses:

| Before | Now |
| --- | --- |
| استقبال المرضى | تسجيل المرضى |
| ملخص الاستقبال | ملخص التسجيل |
| تعبئة الاستقبال | استخدام بيانات هذا المريض |
| لا يمكن استخدام الاستقبال | لا يمكن التسجيل |
| التسليم إلى الجهة | إرسال الإحالات إلى الجهة |
| التقارير التشغيلية | التقارير والمؤشرات |
| الملخص التشغيلي | ملخص الحالات |

The same word for the act of registering a patient is used across the screen, the case summary and the empty state, so a volunteer reads one term rather than three.
