import { describe, expect, it } from "vitest";
import {
  applyReferralAction,
  isReferralSeverity,
  normalizeEgyptianPhone,
  compactEmailTableRows,
  sharePointCsvRows,
  type Referral,
} from "./referral-domain";

describe("referral lifecycle", () => {
  it("accepts only the three referral severities", () => {
    expect(isReferralSeverity("Emergency")).toBe(true);
    expect(isReferralSeverity("Urgent")).toBe(true);
    expect(isReferralSeverity("Routine")).toBe(true);
    expect(isReferralSeverity("emergency")).toBe(false);
    expect(isReferralSeverity("STAT")).toBe(false);
  });

  it("keeps export in Ready to Send until dispatch is confirmed", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Ready to Send",
      pendingServices: ["MRI"],
      closureReviewStatus: null,
    };
    expect(applyReferralAction(referral, "generate_export").queue).toBe("Ready to Send");
    expect(applyReferralAction(referral, "confirm_dispatch").queue).toBe("Awaiting Booking");
  });

  it("does not confirm dispatch for a referral outside Ready to Send", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Awaiting Booking",
      pendingServices: [],
      closureReviewStatus: null,
    };
    expect(() => applyReferralAction(referral, "confirm_dispatch")).toThrow(
      "Only Ready to Send referrals may be confirmed as dispatched",
    );
  });

  it("requires a reason to close a referral with pending services", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Follow-Up",
      pendingServices: ["MRI"],
      closureReviewStatus: null,
    };
    expect(() => applyReferralAction(referral, "close", {})).toThrow(
      "A written closure reason is required",
    );
  });

  it("preserves pending services and creates review when closure is explained", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Follow-Up",
      pendingServices: ["MRI"],
      closureReviewStatus: null,
    };
    const result = applyReferralAction(referral, "close", {
      reason: "External treatment complete",
    });
    expect(result.queue).toBe("Follow-Up");
    expect(result.pendingServices).toEqual(["MRI"]);
    expect(result.closureReviewStatus).toBe("pending");
  });

  it("reopens with a target queue and a newly relevant due date", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Closed",
      pendingServices: [],
      closureReviewStatus: "approved",
    };
    const result = applyReferralAction(referral, "reopen", {
      targetQueue: "Awaiting Patient Notification",
      reason: "Agency confirmed active coordination",
      dueDate: "2027-02-01",
    });
    // The queue only changes when a System Lead approves the reopening.
    expect(result.queue).toBe("Closed");
    expect(result.closureReviewStatus).toBe("pending");
  });

  it("refuses to reopen without a target active queue", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Closed",
      pendingServices: [],
      closureReviewStatus: "approved",
    };
    expect(() => applyReferralAction(referral, "reopen", {
      targetQueue: "Closed",
      reason: "Agency confirmed active coordination",
      dueDate: "2027-02-01",
    })).toThrow("A target active queue is required");
  });

  it("commits a booking from Awaiting Booking into Awaiting Patient Notification", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Awaiting Booking",
      pendingServices: [],
      closureReviewStatus: null,
    };
    const result = applyReferralAction(referral, "commit_booking", {
      hospital: "Synthetic Hospital",
      appointmentDate: "2027-01-10",
    });
    expect(result.queue).toBe("Awaiting Patient Notification");
  });

  it("leaves the referral it was given unchanged", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Appointment Reminders",
      pendingServices: ["MRI"],
      closureReviewStatus: null,
    };
    const before = JSON.stringify(referral);
    applyReferralAction(referral, "postpone", { newDate: "2027-01-10" });
    expect(JSON.stringify(referral)).toBe(before);
  });

  it("returns postponements with a date to notification and without a date to waiting", () => {
    const referral: Referral = {
      id: "ref-1",
      queue: "Appointment Reminders",
      pendingServices: [],
      closureReviewStatus: null,
    };
    expect(applyReferralAction(referral, "postpone", { newDate: "2027-01-10" }).queue).toBe(
      "Awaiting Patient Notification",
    );
    expect(applyReferralAction(referral, "postpone", {}).queue).toBe("Waiting for New Date");
  });

  it("rejects lifecycle actions outside their source queue", () => {
    expect(() => applyReferralAction({
      id: "ref-1",
      queue: "Follow-Up",
      pendingServices: [],
      closureReviewStatus: null,
    }, "commit_booking", {
      hospital: "Synthetic Hospital",
    })).toThrow("A booking can only be committed from Awaiting Booking");

    expect(() => applyReferralAction({
      id: "ref-1",
      queue: "Closed",
      pendingServices: [],
      closureReviewStatus: null,
    }, "postpone", { newDate: "2027-01-10" })).toThrow(
      "Postponement must originate from an active appointment queue",
    );
  });
});

describe("outreach", () => {
  it("normalizes Egyptian mobile numbers for wa.me", () => {
    expect(normalizeEgyptianPhone(" 010 12-345-678 ")).toBe("201012345678");
  });
});

describe("agency export", () => {
  it("exports exactly the agreed 14 SharePoint columns", () => {
    const rows = sharePointCsvRows([
      {
        name: "A",
        patientId: "1",
        gender: "Female",
        age: 30,
        residence: "Cairo",
        building: "2",
        apartment: "3",
        whatsapp: "201000000000",
        phone: "201111111111",
        diagnosis: "Synthetic diagnosis",
        services: ["MRI"],
        severity: "Urgent",
        reportDate: "2027-01-01",
        notes: "Synthetic",
      },
    ]);
    expect(rows[0]).toHaveLength(14);
  });

  it("creates exactly the agreed 10-column compact email rows", () => {
    const rows = compactEmailTableRows([
      {
        name: "Synthetic Patient",
        patientId: "P-100",
        age: 30,
        gender: "Female",
        residence: "Cairo",
        contacts: "201000000000",
        diagnosis: "Synthetic",
        services: ["MRI"],
        severity: "Urgent",
        notes: "Synthetic note",
      },
    ]);
    expect(rows[0]).toEqual([
      1,
      "Synthetic Patient",
      "P-100",
      "30 / Female",
      "Cairo",
      "201000000000",
      "Synthetic",
      "MRI",
      "Urgent",
      "Synthetic note",
    ]);
  });
});
