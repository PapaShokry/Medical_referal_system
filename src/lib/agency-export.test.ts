import { describe, expect, it } from "vitest";
import {
  EMAIL_COLUMNS,
  SHAREPOINT_COLUMNS,
  ageAt,
  buildExportRows,
  clean,
  toEmailTable,
  toSharePointCsv,
  type ExportSource,
} from "./agency-export";

const TODAY = "2026-12-31";

function source(overrides: Partial<ExportSource> = {}): ExportSource {
  return {
    referralId: "ref-1",
    patientName: "محمد ناجي حمدان ابو شعر",
    palestinianId: "405179839",
    gender: "ذكر",
    dateOfBirth: "1995-11-18",
    residence: "العبور",
    building: "62",
    apartment: "23",
    phone: "01037688239",
    whatsapp: "01037688239",
    secondaryPhone: null,
    diagnosis: "Comminuted # B.B. upp. Lt. Forearm",
    services: ["CT 3D Lt. Forearm", "NCV Lt. upp. extremity"],
    severity: "Routine",
    reportDate: "2026-02-22",
    createdAt: "2026-02-22T09:00:00+02:00",
    notes: null,
    ...overrides,
  };
}

describe("the export contract", () => {
  it("keeps the fourteen SharePoint columns in the spec's order", () => {
    expect(SHAREPOINT_COLUMNS).toHaveLength(14);
    expect(SHAREPOINT_COLUMNS[0]).toBe("الاسم الرباعي");
    expect(SHAREPOINT_COLUMNS[1]).toBe("رقم الهوية");
    expect(SHAREPOINT_COLUMNS[13]).toBe("ملاحظات الإحالة");
  });

  it("omits the coverage decision attachment column the spec excludes", () => {
    expect(SHAREPOINT_COLUMNS.some((column) => column.includes("إرفاق قرار التغطية"))).toBe(false);
  });

  it("keeps the ten compact email columns in the spec's order", () => {
    expect(EMAIL_COLUMNS).toHaveLength(10);
    expect(EMAIL_COLUMNS).toEqual([
      "م",
      "الاسم",
      "الهوية",
      "العمر/الجنس",
      "مركز الإقامة",
      "أرقام التواصل",
      "التشخيص",
      "الخدمة المطلوبة",
      "درجة الخطورة",
      "ملاحظات",
    ]);
  });
});

describe("ageAt", () => {
  it("does not count a birthday later in the year", () => {
    expect(ageAt("1995-11-18", TODAY)).toBe("31");
  });

  it("counts the birthday itself", () => {
    expect(ageAt("1995-12-31", TODAY)).toBe("31");
  });

  it("leaves the age blank when there is no usable date of birth", () => {
    expect(ageAt(null, TODAY)).toBe("");
    expect(ageAt("not-a-date", TODAY)).toBe("");
  });
});

describe("buildExportRows", () => {
  it("joins several requested services into the one cell the format has", () => {
    const { rows } = buildExportRows([source()], TODAY);
    expect(rows[0].services).toBe("CT 3D Lt. Forearm - NCV Lt. upp. extremity");
  });

  it("strips the zero-width characters the real diagnoses carry", () => {
    const { rows } = buildExportRows([source({ diagnosis: "Drop\u200b Lt. wrist" })], TODAY);
    expect(rows[0].diagnosis).toBe("Drop Lt. wrist");
  });

  it("falls back to the referral date when the report carries none", () => {
    const { rows } = buildExportRows([source({ reportDate: null })], TODAY);
    expect(rows[0].reportDate).toBe("2026-02-22");
  });

  it("uses WhatsApp when there is no phone number, and reports a row with neither", () => {
    const withWhatsapp = buildExportRows([source({ phone: null })], TODAY);
    expect(withWhatsapp.rows[0].whatsapp).toBe("01037688239");
    expect(withWhatsapp.missing).toEqual([]);

    const withNothing = buildExportRows([source({ phone: null, whatsapp: null })], TODAY);
    expect(withNothing.missing).toEqual([{ referralId: "ref-1", field: "phone" }]);
    expect(withNothing.blocked).toEqual(["ref-1"]);
  });

  it("reports each missing field once and blocks only the rows the agency cannot use", () => {
    const result = buildExportRows(
      [
        source({ referralId: "a", palestinianId: null, residence: null }),
        source({ referralId: "b" }),
      ],
      TODAY,
    );
    expect(result.missing).toEqual([
      { referralId: "a", field: "id" },
      { referralId: "a", field: "residence" },
    ]);
    expect(result.blocked).toEqual(["a"]);
    expect(result.rows).toHaveLength(2);
  });
});

describe("toSharePointCsv", () => {
  const csv = toSharePointCsv(buildExportRows([source()], TODAY).rows);

  it("starts with a UTF-8 byte order mark so Excel reads the Arabic headers", () => {
    expect(csv.startsWith("\uFEFF")).toBe(true);
  });

  it("uses CRLF line endings and one header row", () => {
    const lines = csv.replace("\uFEFF", "").trimEnd().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0].split('","')).toHaveLength(14);
  });

  it("quotes every cell and doubles an embedded quote", () => {
    const withQuote = toSharePointCsv(
      buildExportRows([source({ notes: 'said "no" to the first slot' })], TODAY).rows,
    );
    expect(withQuote).toContain('"said ""no"" to the first slot"');
  });

  it("keeps the severity in English as decided for CSV output", () => {
    expect(csv).toContain('"Routine"');
  });
});

describe("toEmailTable", () => {
  const table = toEmailTable(buildExportRows([source()], TODAY).rows);

  it("renders a right-to-left table with ten columns", () => {
    expect(table.startsWith('<table dir="rtl">')).toBe(true);
    expect(table.match(/<th>/g)).toHaveLength(10);
  });

  it("numbers the rows and combines age with gender", () => {
    expect(table).toContain("<td>1</td>");
    expect(table).toContain("<td>31 / ذكر</td>");
  });

  it("escapes a value that would otherwise break the markup", () => {
    const escaped = toEmailTable(
      buildExportRows([source({ notes: "<script>alert(1)</script>" })], TODAY).rows,
    );
    expect(escaped).not.toContain("<script>");
    expect(escaped).toContain("&lt;script&gt;");
  });
});

describe("clean", () => {
  it("removes bidi marks and collapses whitespace", () => {
    expect(clean("\u200fمستشفى  شبرا\tالعام ")).toBe("مستشفى شبرا العام");
  });
});
