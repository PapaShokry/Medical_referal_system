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

`DESIGN.md` defines one light theme. Nothing says whether a dark theme is wanted; it is not built, and the tokens are structured so it can be added without touching components.

## Arabic in exports

Screens are Arabic-first. The agency export keeps its English column names and English queue values because the column contract is agreed with the receiving agency; translating it would break whoever consumes the file. If the receiving side wants Arabic values, that is a new agreement, not a translation.
