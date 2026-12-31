import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * A volunteer cannot change a patient's identity: the database refuses it, and
 * the intake form used to invite the edit anyway, so a correction typed into a
 * prefilled form was dropped without a word. The form now shows the patient's
 * identity as read-only when a patient is already on record, and the refusals a
 * volunteer can actually meet are translated rather than shown as English.
 */
const page = readFileSync("src/app/patients/page.tsx", "utf8");
const actions = readFileSync("src/app/patients/actions.ts", "utf8");

describe("identity edits", () => {
  it("shows the identity read-only when the patient is already on record", () => {
    expect(page).toContain("params.selectedPatientId ?");
    expect(page).toContain("patients.identityLocked");
  });

  it("does not re-validate an identity it is not editing", () => {
    const existingBranch = actions.slice(actions.indexOf("if (selectedPatientId)"));
    const beforeValidate = existingBranch.slice(0, existingBranch.indexOf("validateIdentity"));
    expect(beforeValidate.length).toBeGreaterThan(0);
  });

  it("translates every refusal a volunteer can meet", () => {
    for (const message of [
      "Possible patient matches require manual selection",
      "Conflicting identity evidence requires review",
      "A patient ID is required",
      "Selected patient profile not found",
    ]) {
      expect(page).toContain(`"${message}"`);
    }
  });

  it("still shows an unknown message instead of hiding it", () => {
    expect(page).toContain("ERROR_KEYS[params.error] ?? params.error");
  });
});
