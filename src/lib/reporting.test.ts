import { describe, expect, it } from "vitest";
import {
  cleanLabel,
  completenessPercent,
  countMissing,
  diagnosisOf,
  monthlyTrend,
  specialityParts,
  summariseReferrals,
  tallyDiagnoses,
  tallyHospitals,
  tallyServiceOutcomes,
  tallySpecialities,
  type ReportBooking,
  type ReportPatient,
  type ReportReferral,
  type ReportService,
} from "./reporting";

const TODAY = "2026-12-31";

function referral(overrides: Partial<ReportReferral> = {}): ReportReferral {
  return {
    id: "r1",
    queue: "Ready to Send",
    severity: "Routine",
    due_at: null,
    created_at: "2026-12-01T09:00:00+02:00",
    intake_snapshot: {},
    ...overrides,
  };
}

function patient(overrides: Partial<ReportPatient> = {}): ReportPatient {
  return {
    id: "p1",
    residence: "العبور",
    phone: "01037688239",
    whatsapp: "01037688239",
    palestinian_id: "405179839",
    building: "62",
    apartment: "23",
    ...overrides,
  };
}

describe("summariseReferrals", () => {
  it("splits total into pending and completed and keeps the queue spread", () => {
    const summary = summariseReferrals(
      [
        referral({ id: "a", queue: "Closed" }),
        referral({ id: "b", queue: "Closed" }),
        referral({ id: "c", queue: "Awaiting Booking" }),
        referral({ id: "d", queue: "Follow-Up" }),
      ],
      TODAY,
    );
    expect(summary.total).toBe(4);
    expect(summary.completed).toBe(2);
    expect(summary.pending).toBe(2);
    expect(summary.byQueue).toEqual([
      { key: "Closed", count: 2 },
      { key: "Awaiting Booking", count: 1 },
      { key: "Follow-Up", count: 1 },
    ]);
  });

  it("counts a referral due today as not overdue, and one due yesterday as overdue", () => {
    const summary = summariseReferrals(
      [
        referral({ id: "today", due_at: "2026-12-31" }),
        referral({ id: "yesterday", due_at: "2026-12-30" }),
        referral({ id: "nodate", due_at: null }),
      ],
      TODAY,
    );
    expect(summary.overdue).toBe(1);
  });

  it("does not count a closed referral as overdue however old it is", () => {
    const summary = summariseReferrals(
      [referral({ queue: "Closed", due_at: "2020-01-01" })],
      TODAY,
    );
    expect(summary.overdue).toBe(0);
    expect(summary.completed).toBe(1);
  });

  it("orders severity by clinical urgency rather than by count", () => {
    const summary = summariseReferrals(
      [
        referral({ id: "1", severity: "Routine" }),
        referral({ id: "2", severity: "Routine" }),
        referral({ id: "3", severity: "Urgent" }),
        referral({ id: "4", severity: "Emergency" }),
      ],
      TODAY,
    );
    expect(summary.bySeverity.map((entry) => entry.key)).toEqual([
      "Emergency",
      "Urgent",
      "Routine",
    ]);
  });

  it("reports zeroes rather than throwing when there is nothing to count", () => {
    const summary = summariseReferrals([], TODAY);
    expect(summary).toMatchObject({ total: 0, pending: 0, completed: 0, overdue: 0 });
    expect(summary.byQueue).toEqual([]);
  });
});

describe("completenessPercent", () => {
  it("counts a patient with no building as incomplete", () => {
    expect(completenessPercent([patient(), patient({ building: "  " })])).toBe(50);
  });

  it("accepts a WhatsApp number in place of a phone number", () => {
    expect(completenessPercent([patient({ phone: null, whatsapp: "01037688239" })])).toBe(100);
  });

  it("returns zero for an empty registry instead of dividing by zero", () => {
    expect(completenessPercent([])).toBe(0);
  });

  it("names what is missing so the screen can show it", () => {
    const missing = countMissing([
      patient({ palestinian_id: null, building: null }),
      patient({ id: "p2", phone: null, whatsapp: null }),
    ]);
    expect(missing).toEqual([
      { key: "id", count: 1 },
      { key: "phone", count: 1 },
      { key: "building", count: 1 },
    ]);
  });
});

describe("speciality tallies", () => {
  it("splits a service name that carries several specialities", () => {
    expect(
      specialityParts(
        "NCV Rt. low limb - MRJ Rt. Knee Joint -  Urologist/Plastic Surgery consultation",
      ),
    ).toEqual([
      "NCV Rt. low limb",
      "MRJ Rt. Knee Joint",
      "Urologist",
      "Plastic Surgery consultation",
    ]);
  });

  it("counts each speciality once per mention, not each combination", () => {
    const services: ReportService[] = [
      { referral_id: "a", name: "Cardiology - قلب", outcome: null, pending: true },
      { referral_id: "b", name: "Cardiology - قلب", outcome: null, pending: true },
      { referral_id: "c", name: "Pediatrics - أطفال", outcome: null, pending: true },
    ];
    expect(tallySpecialities(services)[0]).toEqual({ key: "Cardiology - قلب", count: 2 });
  });

  it("treats a bilingual speciality as one speciality, not two", () => {
    expect(specialityParts("Orthopedics - عظام")).toEqual(["Orthopedics - عظام"]);
    expect(specialityParts("جراحة العظام - Orthopedic surgery")).toEqual([
      "جراحة العظام",
      "Orthopedic surgery",
    ]);
  });

  it("counts a hospital only when one is recorded", () => {
    const bookings: ReportBooking[] = [
      { referral_id: "a", hospital: "مستشفى شبرا العام", appointment_date: "2026-05-15" },
      { referral_id: "b", hospital: "مستشفى شبرا العام", appointment_date: null },
      { referral_id: "c", hospital: null, appointment_date: null },
    ];
    expect(tallyHospitals(bookings)).toEqual([{ key: "مستشفى شبرا العام", count: 2 }]);
  });
});

describe("diagnoses", () => {
  it("reads the diagnosis from the snapshot and strips the zero-width character", () => {
    const snapshot = {
      diagnosis: "Comminuted # B.B. upp. Lt. Forearm\n\u200bDrop Lt. wrist",
    };
    expect(diagnosisOf(snapshot)).toBe("Comminuted # B.B. upp. Lt. Forearm");
    expect(diagnosisOf(snapshot)).not.toContain("\u200b");
  });

  it("falls back to the migration report when the snapshot has no diagnosis", () => {
    expect(
      diagnosisOf({ migrationMeta: { ercReport: { diagnosis: "Needs Cardiac consultation" } } }),
    ).toBe("Needs Cardiac consultation");
  });

  it("returns null rather than a placeholder when there is no diagnosis", () => {
    expect(diagnosisOf({})).toBeNull();
    expect(diagnosisOf(null)).toBeNull();
    expect(diagnosisOf({ diagnosis: "   " })).toBeNull();
  });

  it("groups the same diagnosis written with different whitespace", () => {
    const tallies = tallyDiagnoses([
      referral({ id: "a", intake_snapshot: { diagnosis: "Needs  Cardiac\tconsultation" } }),
      referral({ id: "b", intake_snapshot: { diagnosis: "Needs Cardiac consultation" } }),
    ]);
    expect(tallies).toEqual([{ key: "Needs Cardiac consultation", count: 2 }]);
  });
});

describe("service outcomes", () => {
  it("keeps pending services out of the outcome tallies", () => {
    const result = tallyServiceOutcomes([
      { referral_id: "a", name: "جراحة", outcome: "Cancelled", pending: true },
      { referral_id: "b", name: "جراحة", outcome: null, pending: true },
      { referral_id: "c", name: "جراحة", outcome: "Completed", pending: false },
    ]);
    expect(result.pending).toBe(2);
    expect(result.outcomes).toEqual([{ key: "Completed", count: 1 }]);
  });

  it("reads the outcome of a compound Arabic value as its first part", () => {
    const result = tallyServiceOutcomes([
      { referral_id: "a", name: "غسيل كلى", outcome: "غسيل كلى | جيدة", pending: false },
    ]);
    expect(result.outcomes).toEqual([{ key: "غسيل كلى", count: 1 }]);
  });
});

describe("monthlyTrend", () => {
  it("returns the last six months oldest first, keeping empty months", () => {
    const series = monthlyTrend(
      [
        referral({ id: "a", created_at: "2026-12-05T09:00:00+02:00" }),
        referral({ id: "b", created_at: "2026-10-05T09:00:00+02:00" }),
      ],
      TODAY,
    );
    expect(series.map((point) => point.month)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(series.find((point) => point.month === "2026-12")?.count).toBe(1);
    expect(series.find((point) => point.month === "2026-11")?.count).toBe(0);
  });
});

describe("cleanLabel", () => {
  it("removes bidi marks and collapses whitespace", () => {
    expect(cleanLabel("\u200fمستشفى  شبرا\tالعام ")).toBe("مستشفى شبرا العام");
  });
});

describe("outcome display labels", () => {
  it("has an Arabic label for every English status the database can hold", async () => {
    const { messages } = await import("./i18n/messages");
    const known = ["Completed", "Cancelled", "Delayed", "In Progress", "No Show", "Pending"];
    for (const status of known) {
      const key = `outcome.${status}` as keyof typeof messages.en;
      expect(messages.en[key], `English label for ${status}`).toBe(status);
      const arabic = messages.ar[key];
      expect(arabic, `Arabic label for ${status}`).toBeTruthy();
      expect(arabic, `Arabic label for ${status} must differ from the stored value`).not.toBe(
        status,
      );
    }
  });
});
