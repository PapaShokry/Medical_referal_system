# The repository is public, and carries no real operational data

The repository is public today. Whether that stays true is an open question with the owner, so this ADR records the constraint rather than the decision: nothing that identifies a real patient, caregiver, hospital contact or agency booking may enter the repository, its history, its issues or its demo data. Everything committed is synthetic and labelled as such.

## Consequences

- Demo and seed data is invented, and says so in the UI.
- Screenshots, exports and fixtures are checked for real names and phone numbers before they are committed.
- If the repository becomes private, this ADR is replaced rather than edited, and the no-real-data rule stays until a data-handling decision says otherwise.
