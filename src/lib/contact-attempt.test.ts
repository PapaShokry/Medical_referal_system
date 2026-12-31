import { describe, expect, it } from "vitest";
import { dailyAttemptCount, validateAttempt } from "./contact-attempt";

const today = new Date("2026-12-31T12:00:00Z");

const base = {
  referralId: "r1",
  patientId: "p1",
  channel: "Phone",
  outcome: "No Answer",
};

describe("validateAttempt", () => {
  it("accepts a plain failed call", () => {
    const result = validateAttempt(base, today);
    expect(result.ok).toBe(true);
  });

  it("refuses a channel it does not know", () => {
    const result = validateAttempt({ ...base, channel: "Carrier Pigeon" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.channel).toBe("invalid-channel");
  });

  it("needs a name when the patient confirmed", () => {
    const result = validateAttempt({ ...base, outcome: "Confirmed" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.confirmerName).toBe("required");
  });

  it("accepts a confirmation with the person's name", () => {
    const result = validateAttempt(
      { ...base, outcome: "Confirmed", confirmerName: "أحمد", confirmerRelationship: "ابن" },
      today,
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.confirmerRelationship).toBe("ابن");
  });

  it("reads a retry date day first", () => {
    const result = validateAttempt({ ...base, retryDate: "05/01/2027" }, today);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.retryDate).toBe("2027-01-05");
  });

  it("refuses a retry date in the past", () => {
    const result = validateAttempt({ ...base, retryDate: "01/12/2026" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.retryDate).toBe("in-the-past");
  });

  it("refuses notes longer than the field allows", () => {
    const result = validateAttempt({ ...base, details: "x".repeat(501) }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.details).toBe("too-long");
  });

  it("keeps the notes trimmed and empty as null", () => {
    const result = validateAttempt({ ...base, details: "   " }, today);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.details).toBeNull();
  });
});

describe("dailyAttemptCount", () => {
  it("counts a day once however many channels were tried", () => {
    const attempts = [
      { createdAt: "2026-12-31T08:00:00Z" },
      { createdAt: "2026-12-31T09:30:00Z" },
      { createdAt: "2026-12-30T18:00:00Z" },
    ];
    const cairoDayOf = (iso: string) => iso.slice(0, 10);
    expect(dailyAttemptCount(attempts, cairoDayOf)).toBe(2);
  });
});
