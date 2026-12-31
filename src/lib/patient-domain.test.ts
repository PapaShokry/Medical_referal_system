import { describe, expect, it } from "vitest";
import {
  classifyPatientMatch,
  patientSearchFilter,
  createIntakeSnapshot,
  type PatientProfile,
} from "./patient-domain";

describe("patient matching", () => {
  it("matches an exact, consistent patient ID", () => {
    const existing: PatientProfile = {
      id: "patient-1",
      patientId: "P-100",
      name: "Sara",
      phone: "201000000000",
    };

    expect(
      classifyPatientMatch(
        { patientId: "P-100", name: "Sara", phone: "201000000000" },
        [existing],
      ),
    ).toEqual({ kind: "exact", patient: existing });
  });

  it("requires review when identity evidence conflicts", () => {
    const existing: PatientProfile = {
      id: "patient-1",
      patientId: "P-100",
      name: "Sara",
      phone: "201000000000",
    };

    expect(
      classifyPatientMatch(
        { patientId: "P-100", name: "Mona", phone: "201111111111" },
        [existing],
      ),
    ).toEqual({ kind: "conflict", candidates: [existing] });
  });

  it("returns name or phone matches as candidates without automatic merging", () => {
    const existing: PatientProfile = {
      id: "patient-1",
      patientId: "P-100",
      name: "Sara",
      phone: "201000000000",
    };

    expect(
      classifyPatientMatch(
        { patientId: null, name: "Sara", phone: "201000000000" },
        [existing],
      ),
    ).toEqual({ kind: "candidate", candidates: [existing] });
  });

  it("returns uncertain similar names as candidates instead of creating duplicates", () => {
    const existing: PatientProfile = {
      id: "patient-1",
      patientId: "P-100",
      name: "Sara Smith",
      phone: null,
    };

    expect(
      classifyPatientMatch(
        { patientId: null, name: "Sarah Smith", phone: null },
        [existing],
      ),
    ).toEqual({ kind: "candidate", candidates: [existing] });
  });

  it("requires profile creation to have a patient ID", () => {
    expect(() =>
      classifyPatientMatch(
        { patientId: " ", name: "Sara", phone: null },
        [],
        { allowCreate: true },
      ),
    ).toThrow("A patient ID is required");
  });
});

describe("intake snapshots", () => {
  it("preserves source data independently from later profile changes", () => {
    const snapshot = createIntakeSnapshot({
      patientId: "P-100",
      name: "Sara",
      phone: "201000000000",
      diagnosis: "Synthetic report value",
      requestedServices: ["MRI"],
    });

    expect(snapshot).toEqual({
      patientId: "P-100",
      name: "Sara",
      phone: "201000000000",
      diagnosis: "Synthetic report value",
      requestedServices: ["MRI"],
    });
  });
});

describe("patient search filter", () => {
  it("builds one condition per supplied value", () => {
    expect(patientSearchFilter({ patientId: "P-1", name: "Synthetic", phone: null })).toBe(
      "patient_id.ilike.%P-1%,name.ilike.%Synthetic%",
    );
  });

  it("omits an empty field instead of matching every row", () => {
    expect(patientSearchFilter({ patientId: "P-1", name: "", phone: null })).toBe(
      "patient_id.ilike.%P-1%",
    );
  });

  it("cannot be used to add a condition to the filter", () => {
    expect(
      patientSearchFilter({ patientId: "P-1,role.eq.system_lead", name: null, phone: null }),
    ).toBe("patient_id.ilike.%P-1 role.eq.system_lead%");
  });

  it("strips wildcard characters from the search value", () => {
    expect(patientSearchFilter({ patientId: "P%*_1", name: null, phone: null })).toBe(
      "patient_id.ilike.%P  _1%",
    );
  });
});
