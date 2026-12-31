import { describe, expect, it } from "vitest";
import {
  mapColumns,
  parseCsv,
  parseDate,
  parseRows,
  planImport,
  type OpenReferral,
} from "./agency-import";

const HEADER =
  "الاسم الرباعي,رقم الهوية,الجنس,العمر,مركز الإقامة,رقم العمارة,رقم الشقة,رقم واتساب,رقم هاتف إضافي,التشخيص الطبي,الخدمة المطلوبة,درجة الخطورة,تاريخ التقرير الطبي,ملاحظات الإحالة,تاريخ الموعد,وقت الموعد,المستشفى,حالة الخدمة";

const open: OpenReferral[] = [
  { referralId: "ref-1", patientId: "405179839", queue: "Awaiting Booking" },
  { referralId: "ref-2", patientId: "421051228", queue: "Awaiting Booking" },
  { referralId: "ref-3", patientId: "421051228", queue: "Follow-Up" },
];

describe("parseCsv", () => {
  it("reads quoted cells, embedded commas and a byte-order mark", () => {
    const rows = parseCsv('\uFEFF"a,1","b ""quoted""",c\r\n1,2,3\r\n');
    expect(rows).toEqual([
      ['a,1', 'b "quoted"', "c"],
      ["1", "2", "3"],
    ]);
  });

  it("drops blank lines", () => {
    expect(parseCsv("a,b\n\n,\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("mapColumns", () => {
  it("finds the export's own headers and the columns the agency adds", () => {
    const map = mapColumns(HEADER.split(","));
    expect(map.patientId).toBe(1);
    expect(map.appointmentDate).toBe(14);
    expect(map.appointmentTime).toBe(15);
    expect(map.hospital).toBe(16);
    expect(map.serviceStatus).toBe(17);
  });

  it("accepts English headers from an agency that rewrites the file", () => {
    const map = mapColumns(["Patient ID", "Appointment Date", "Hospital", "Notes"]);
    expect(map.patientId).toBe(0);
    expect(map.appointmentDate).toBe(1);
    expect(map.hospital).toBe(2);
    expect(map.note).toBe(3);
  });

  it("ignores columns it does not know", () => {
    const map = mapColumns(["رقم الهوية", "عمود جديد من الجهة", "المستشفى"]);
    expect(map.patientId).toBe(0);
    expect(map.hospital).toBe(2);
    expect(Object.values(map)).not.toContain(1);
  });
});

describe("parseDate", () => {
  it("accepts the ISO form the export writes", () => {
    expect(parseDate("2027-01-07")).toBe("2027-01-07");
    expect(parseDate("2027-1-7")).toBe("2027-01-07");
  });

  it("accepts a day-first form an agency may type", () => {
    expect(parseDate("07/01/2027")).toBe("2027-01-07");
  });

  it("refuses anything else rather than guessing", () => {
    expect(parseDate("next Tuesday")).toBeNull();
    expect(parseDate("")).toBeNull();
  });
});

describe("planImport", () => {
  const rows = (body: string) => {
    const table = parseCsv(`header\n${body}`);
    return parseRows(table.slice(1), mapColumns(HEADER.split(",")));
  };

  it("matches a row to the single open referral for that patient", () => {
    const plan = planImport(
      rows('"محمد",405179839,ذكر,31,العبور,62,23,01037688239,,,,"Routine",2026-02-22,,2027-01-07,10:30,مستشفى شبرا العام,مؤكد'),
      open,
    );
    expect(plan.errors).toEqual([]);
    expect(plan.ready).toHaveLength(1);
    expect(plan.ready[0].referralId).toBe("ref-1");
    expect(plan.ready[0].row.hospital).toBe("مستشفى شبرا العام");
  });

  it("refuses a row whose patient has two open referrals instead of picking one", () => {
    const plan = planImport(
      rows('"عبدالرحيم",421051228,ذكر,22,العبور,48,7,01155243982,,,,"Routine",2026-02-22,,2027-01-07,10:30,مستشفى المنيرة العام,مؤكد'),
      open,
    );
    expect(plan.ready).toEqual([]);
    expect(plan.errors).toEqual([{ line: 2, reason: "ambiguous", detail: "421051228 (2)" }]);
  });

  it("uses an explicit referral identifier when the file carries one", () => {
    const table = parseCsv(
      'رقم الهوية,معرف الإحالة,المستشفى\n421051228,ref-3,مستشفى المنيرة العام',
    );
    const plan = planImport(parseRows(table.slice(1), mapColumns(table[0])), open);
    expect(plan.ready[0].referralId).toBe("ref-3");
  });

  it("reports a patient the system does not know", () => {
    const plan = planImport(rows('"غريب",999999999,ذكر,30,العبور,1,1,01000000000,,,,"Routine",2026-02-22,,2027-01-07,,,'), open);
    expect(plan.errors).toEqual([
      { line: 2, reason: "referral_not_found", detail: "999999999" },
    ]);
  });

  it("reports a row with no patient id", () => {
    const plan = planImport(rows(',,,,,,,,,,,,2026-02-22,,2027-01-07,10:30,مستشفى,مؤكد'), open);
    expect(plan.errors[0].reason).toBe("no_patient_id");
  });

  it("reports a row that supplies nothing rather than importing a no-op", () => {
    const plan = planImport(
      rows('"محمد",405179839,ذكر,31,العبور,62,23,01037688239,,,,"Routine",2026-02-22,,,,'),
      open,
    );
    expect(plan.errors[0].reason).toBe("empty_row");
  });

  it("refuses an appointment date it cannot read", () => {
    const plan = planImport(
      rows('"محمد",405179839,ذكر,31,العبور,62,23,01037688239,,,,"Routine",2026-02-22,,الأسبوع القادم,,مستشفى,'),
      open,
    );
    expect(plan.errors).toEqual([
      { line: 2, reason: "bad_date", detail: "الأسبوع القادم" },
    ]);
  });
});
