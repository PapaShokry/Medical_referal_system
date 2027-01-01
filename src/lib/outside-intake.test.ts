import { describe, expect, it } from "vitest";
import { validateOutside } from "./outside-intake";

const today = new Date("2027-01-01T10:00:00Z");
const base = {
  source: "retroactive_offline",
  queue: "Follow-Up",
  severity: "Urgent",
  historicalDate: "20/12/2026",
  hospital: null,
  appointmentDate: null,
};

describe("retroactive emergency", () => {
  it("accepts a case that happened last month and lands it where it is", () => {
    const result = validateOutside(base, today);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.queue).toBe("Follow-Up");
      expect(result.value.dueDate).toBe("2026-12-20");
    }
  });

  it("refuses a date in the future", () => {
    const result = validateOutside({ ...base, historicalDate: "05/02/2027" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.historicalDate).toBe("in-the-future");
  });

  it("refuses to land in a queue that is not an active one", () => {
    const result = validateOutside({ ...base, queue: "Closed" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.queue).toBe("invalid-queue");
  });

  it("refuses an unreadable date", () => {
    const result = validateOutside({ ...base, historicalDate: "last Tuesday" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.historicalDate).toBe("invalid-date");
  });
});

describe("agency intake without a report", () => {
  const agency = {
    source: "external_agency_no_report",
    queue: "Ready to Send",
    severity: "Routine",
    historicalDate: null,
    hospital: "مستشفى الاختبار",
    appointmentDate: "15/01/2027",
  };

  it("always starts at awaiting notification, whatever queue was sent", () => {
    const result = validateOutside(agency, today);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.queue).toBe("Awaiting Patient Notification");
  });

  it("needs the hospital", () => {
    const result = validateOutside({ ...agency, hospital: "  " }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.hospital).toBe("required");
  });

  it("needs a readable appointment date", () => {
    const result = validateOutside({ ...agency, appointmentDate: "" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.appointmentDate).toBe("invalid-date");
  });

  it("refuses an unknown source", () => {
    const result = validateOutside({ ...base, source: "carrier-pigeon" }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.source).toBe("invalid-source");
  });
});
