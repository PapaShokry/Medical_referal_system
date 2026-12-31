# Every request runs as the signed-in user, through row-level security

The app uses the Supabase publishable key with the user's session cookie (`@supabase/ssr`), so every query is subject to the same policies the database enforces for that user. A service-role client, which bypasses row-level security, is deliberately absent from the application: the alternative is a class of bug where one missing check in one route reads another volunteer's patients.

## Consequences

- A page or action that needs to do something a volunteer may not do must be granted by a policy or performed by a Postgres function with its own checks, not by escalating the client.
- Administrative operations that genuinely need to bypass row-level security belong in migrations and server-side tooling, not in the running app.
