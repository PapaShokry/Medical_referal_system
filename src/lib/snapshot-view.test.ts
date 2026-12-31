import { describe, expect, it } from "vitest";
import { describeChange, snapshotLines } from "./snapshot-view";

describe("snapshotLines", () => {
  it("reads the fields a coordinator looks for out of a migrated snapshot", () => {
    const lines = snapshotLines({
      diagnosis: "Comminuted # B.B. upp. Lt. Forearm\n\u200bDrop Lt. wrist",
      requestedServices: ["CT 3D Lt. Forearm", "NCV Lt. upp. extremity"],
      migrationMeta: {
        origin: "erc_report_with_agency_booking",
        ercReport: {
          specialty: "Orthopedics - عظام",
          reportDate: "2026-02-22",
          medicalRecommendations: "Hosp. admission for correction",
        },
      },
    });
    const byKey = Object.fromEntries(lines.map((line) => [line.key, line.value]));
    expect(byKey["referral.snap.diagnosis"]).toBe("Comminuted # B.B. upp. Lt. Forearm Drop Lt. wrist");
    expect(byKey["referral.snap.services"]).toBe("CT 3D Lt. Forearm · NCV Lt. upp. extremity");
    expect(byKey["referral.snap.speciality"]).toBe("Orthopedics - عظام");
    expect(byKey["referral.snap.source"]).toBe("erc_report_with_agency_booking");
  });

  it("omits empty fields rather than showing blank rows", () => {
    const lines = snapshotLines({ diagnosis: "كسر" });
    expect(lines.map((line) => line.key)).toEqual(["referral.snap.diagnosis"]);
  });

  it("returns nothing for a snapshot that is not an object", () => {
    expect(snapshotLines(null)).toEqual([]);
    expect(snapshotLines("text")).toEqual([]);
  });
});

describe("describeChange", () => {
  it("turns a lifecycle payload into a readable sentence", () => {
    expect(describeChange({ queue: "Closed", severity: "Routine" })).toBe(
      "queue: Closed · severity: Routine",
    );
  });

  it("never prints braces or quotes", () => {
    const text = describeChange({ a: { b: "c" }, list: ["x", "y"] });
    expect(text).not.toContain("{");
    expect(text).not.toContain('"');
    expect(text).toBe("a: b: c · list: x · y");
  });

  it("leaves out the migration's own bookkeeping", () => {
    const text = describeChange({
      queue: "Closed",
      origin: "external_agency_booking",
      erc_row: 23,
      follow_up_row: 219,
    });
    expect(text).toBe("queue: Closed");
  });

  it("passes a plain value through", () => {
    expect(describeChange("Routine")).toBe("Routine");
    expect(describeChange(null)).toBe("");
  });
});
