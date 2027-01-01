import { describe, expect, it } from "vitest";
import { countByField, missingCsv, missingFields, missingRows } from "./missing-data";
import type { MissingPatient } from "./missing-data";

function patient(overrides: Partial<MissingPatient> = {}): MissingPatient {
  return {
    id: "p1",
    patient_id: "ERC-000001",
    name: "اختبار",
    phone: "01000000000",
    whatsapp: null,
    palestinian_id: "123456782",
    residence: "العبور",
    building: "12",
    apartment: "3",
    ...overrides,
  };
}

describe("missingFields", () => {
  it("says nothing about a complete record", () => {
    expect(missingFields(patient())).toEqual([]);
  });

  it("accepts WhatsApp as a phone", () => {
    expect(missingFields(patient({ phone: null, whatsapp: "01000000001" }))).toEqual([]);
  });

  it("names each empty field", () => {
    expect(
      missingFields(patient({ palestinian_id: null, residence: "  ", building: null })),
    ).toEqual(["id", "residence", "building"]);
  });
});

describe("missingRows", () => {
  it("keeps only the patients with something missing, worst first", () => {
    const rows = missingRows([
      patient({ id: "a" }),
      patient({ id: "b", building: null }),
      patient({ id: "c", building: null, apartment: null, residence: null }),
    ]);
    expect(rows.map((row) => row.patient.id)).toEqual(["c", "b"]);
  });

  it("counts each field", () => {
    const rows = missingRows([patient({ building: null }), patient({ building: null, residence: null })]);
    const counts = countByField(rows);
    expect(counts.building).toBe(2);
    expect(counts.residence).toBe(1);
    expect(counts.phone).toBe(0);
  });
});

describe("missingCsv", () => {
  it("writes a header and one line per patient", () => {
    const csv = missingCsv(missingRows([patient({ building: null })]));
    const lines = csv.trim().split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("رقم المريض");
    expect(lines[1]).toContain("رقم العمارة");
  });

  it("quotes a name that contains a comma", () => {
    const csv = missingCsv(missingRows([patient({ name: "اختبار, اسم", building: null })]));
    expect(csv).toContain('"اختبار, اسم"');
  });
});
