/**
 * The agency handoff export.
 *
 * The spec fixes both formats exactly: a fourteen-column SharePoint CSV whose
 * headers are Arabic and whose first column is the four-part name, and a
 * ten-column compact table for the body of an email. The column order is part
 * of the contract with the agency, so it lives here as data and the tests pin
 * it; changing an order or a header is a deliberate edit, not a side effect.
 *
 * Values are exported as recorded. Severity and queue stay in English in the
 * file, which is the decision already taken for CSV output.
 */

export const SHAREPOINT_COLUMNS = [
  "الاسم الرباعي",
  "رقم الهوية",
  "الجنس",
  "العمر",
  "مركز الإقامة",
  "رقم العمارة",
  "رقم الشقة",
  "رقم واتساب",
  "رقم هاتف إضافي",
  "التشخيص الطبي",
  "الخدمة المطلوبة",
  "درجة الخطورة",
  "تاريخ التقرير الطبي",
  "ملاحظات الإحالة",
] as const;

export const EMAIL_COLUMNS = [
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
] as const;

export type ExportSource = {
  referralId: string;
  patientName: string | null;
  palestinianId: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  residence: string | null;
  building: string | null;
  apartment: string | null;
  phone: string | null;
  whatsapp: string | null;
  secondaryPhone: string | null;
  diagnosis: string | null;
  services: readonly string[];
  severity: string;
  reportDate: string | null;
  createdAt: string;
  notes: string | null;
};

export type ExportRow = {
  referralId: string;
  name: string;
  id: string;
  gender: string;
  age: string;
  residence: string;
  building: string;
  apartment: string;
  whatsapp: string;
  extraPhone: string;
  diagnosis: string;
  services: string;
  severity: string;
  reportDate: string;
  notes: string;
};

export type MissingField = { referralId: string; field: "name" | "id" | "phone" | "residence" };

export type ExportResult = {
  rows: ExportRow[];
  missing: MissingField[];
  /** A row the agency could not act on: no name, no ID or no contact number. */
  blocked: string[];
};

const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\ufeff]/g;

export function clean(value: string | null | undefined): string {
  return (value ?? "").replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

/** Whole years between the date of birth and the export date, in Cairo days. */
export function ageAt(dateOfBirth: string | null, onDate: string): string {
  if (!dateOfBirth) return "";
  const born = dateOfBirth.slice(0, 10);
  const on = onDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(born) || !/^\d{4}-\d{2}-\d{2}$/.test(on)) return "";
  const [by, bm, bd] = born.split("-").map(Number);
  const [oy, om, od] = on.split("-").map(Number);
  let age = oy - by;
  if (om < bm || (om === bm && od < bd)) age -= 1;
  return age >= 0 && age < 130 ? String(age) : "";
}

/** The services a referral asks for, in the order they were recorded. */
export function joinServices(services: readonly string[]): string {
  return services.map((service) => clean(service)).filter(Boolean).join(" - ");
}

export function buildExportRows(sources: readonly ExportSource[], onDate: string): ExportResult {
  const missing: MissingField[] = [];
  const blocked: string[] = [];

  const rows = sources.map((source) => {
    const name = clean(source.patientName);
    const id = clean(source.palestinianId);
    const phone = clean(source.whatsapp) || clean(source.phone);
    const residence = clean(source.residence);

    if (!name) missing.push({ referralId: source.referralId, field: "name" });
    if (!id) missing.push({ referralId: source.referralId, field: "id" });
    if (!phone) missing.push({ referralId: source.referralId, field: "phone" });
    if (!residence) missing.push({ referralId: source.referralId, field: "residence" });
    if (!name || !id || !phone) blocked.push(source.referralId);

    return {
      referralId: source.referralId,
      name,
      id,
      gender: clean(source.gender),
      age: ageAt(source.dateOfBirth, onDate),
      residence,
      building: clean(source.building),
      apartment: clean(source.apartment),
      whatsapp: phone,
      extraPhone: clean(source.secondaryPhone),
      diagnosis: clean(source.diagnosis),
      services: joinServices(source.services),
      severity: clean(source.severity),
      reportDate: clean(source.reportDate) || source.createdAt.slice(0, 10),
      notes: clean(source.notes),
    };
  });

  return { rows, missing, blocked };
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * A CSV the agency opens in Excel on Windows: UTF-8 with a byte-order mark, so
 * the Arabic headers are not mojibake, and CRLF line endings.
 */
export function toSharePointCsv(rows: readonly ExportRow[]): string {
  const header = SHAREPOINT_COLUMNS.map(csvCell).join(",");
  const body = rows.map((row) =>
    [
      row.name,
      row.id,
      row.gender,
      row.age,
      row.residence,
      row.building,
      row.apartment,
      row.whatsapp,
      row.extraPhone,
      row.diagnosis,
      row.services,
      row.severity,
      row.reportDate,
      row.notes,
    ]
      .map(csvCell)
      .join(","),
  );
  return `\uFEFF${[header, ...body].join("\r\n")}\r\n`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** The ten-column table that goes in the body of the email to the agency. */
export function toEmailTable(rows: readonly ExportRow[]): string {
  const head = EMAIL_COLUMNS.map((column) => `<th>${escapeHtml(column)}</th>`).join("");
  const body = rows
    .map((row, index) => {
      const cells = [
        String(index + 1),
        row.name,
        row.id,
        [row.age, row.gender].filter(Boolean).join(" / "),
        row.residence,
        [row.whatsapp, row.extraPhone].filter(Boolean).join(" / "),
        row.diagnosis,
        row.services,
        row.severity,
        row.notes,
      ];
      return `<tr>${cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`;
    })
    .join("");
  return `<table dir="rtl"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}
