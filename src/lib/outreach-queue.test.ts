import { describe, expect, it } from "vitest";
import { buildOutreachQueue, countByReason, outreachReason } from "./outreach-queue";
import type { OutreachReferral } from "./outreach-queue";

const today = new Date("2026-12-31T09:00:00Z");

function referral(overrides: Partial<OutreachReferral> = {}): OutreachReferral {
  return {
    id: "r1",
    queue: "Awaiting Patient Notification",
    patientName: "اختبار",
    patientNumber: "ERC-000001",
    phone: "01000000000",
    appointmentDate: null,
    createdAt: "2026-12-20T09:00:00Z",
    lastAttempt: null,
    ...overrides,
  };
}

describe("outreachReason", () => {
  it("puts a patient nobody has called on the list", () => {
    expect(outreachReason(referral(), today)).toBe("never-contacted");
  });

  it("keeps a patient who answered off the list", () => {
    const answered = referral({
      lastAttempt: { channel: "Phone", outcome: "Confirmed", createdAt: "2026-12-30T09:00:00Z", retryDate: null },
    });
    expect(outreachReason(answered, today)).toBeNull();
  });

  it("puts a patient who did not answer back on the list", () => {
    const missed = referral({
      lastAttempt: { channel: "Phone", outcome: "No Answer", createdAt: "2026-12-30T09:00:00Z", retryDate: null },
    });
    expect(outreachReason(missed, today)).toBe("no-answer");
  });

  it("returns a patient on the day the volunteer promised to try again", () => {
    const retry = referral({
      lastAttempt: { channel: "WhatsApp", outcome: "Sent", createdAt: "2026-12-28T09:00:00Z", retryDate: "2026-12-31" },
    });
    expect(outreachReason(retry, today)).toBe("retry-due");
  });

  it("does not return a patient before the retry date", () => {
    const retry = referral({
      lastAttempt: { channel: "WhatsApp", outcome: "Sent", createdAt: "2026-12-28T09:00:00Z", retryDate: "2027-01-05" },
    });
    expect(outreachReason(retry, today)).toBeNull();
  });

  it("flags an appointment that has passed with no new date", () => {
    const missed = referral({ queue: "Waiting for New Date", appointmentDate: "2026-12-29" });
    expect(outreachReason(missed, today)).toBe("missed-appointment");
  });

  it("ignores a queue that is not waiting on a phone call", () => {
    expect(outreachReason(referral({ queue: "Awaiting Booking" }), today)).toBeNull();
  });
});

describe("buildOutreachQueue", () => {
  it("orders the most urgent reason first and the longest wait next", () => {
    const rows = buildOutreachQueue(
      [
        referral({ id: "a", patientNumber: "ERC-000003", createdAt: "2026-12-01T09:00:00Z" }),
        referral({ id: "b", patientNumber: "ERC-000001", createdAt: "2026-12-10T09:00:00Z" }),
        referral({ id: "c", queue: "Waiting for New Date", appointmentDate: "2026-12-29", patientNumber: "ERC-000009" }),
      ],
      today,
    );
    expect(rows.map((row) => row.referral.id)).toEqual(["c", "a", "b"]);
  });

  it("counts each reason", () => {
    const rows = buildOutreachQueue(
      [
        referral({ id: "a" }),
        referral({ id: "b", lastAttempt: { channel: "Phone", outcome: "No Answer", createdAt: "2026-12-30T09:00:00Z", retryDate: null } }),
        referral({ id: "c", queue: "Waiting for New Date", appointmentDate: "2026-12-29" }),
      ],
      today,
    );
    const counts = countByReason(rows);
    expect(counts["never-contacted"]).toBe(1);
    expect(counts["no-answer"]).toBe(1);
    expect(counts["missed-appointment"]).toBe(1);
  });

  it("measures the wait from the last attempt once there is one", () => {
    const rows = buildOutreachQueue(
      [referral({ lastAttempt: { channel: "Phone", outcome: "No Answer", createdAt: "2026-12-28T09:00:00Z", retryDate: null } })],
      today,
    );
    expect(rows[0].waitingDays).toBe(3);
  });
});
