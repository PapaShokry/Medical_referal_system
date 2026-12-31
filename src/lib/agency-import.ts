/**
 * The agency's return file.
 *
 * The round trip is the export, filled in and sent back. The spec fixes the
 * fourteen columns ERC sends but never names the columns the agency writes
 * into, so this reads headers by name and tolerates both languages and extra
 * columns: an agency that adds its own columns must not be rejected for it.
 *
 * Rows are matched on the patient's ID number, which is the only identifier
 * the fourteen-column export carries. When a patient has more than one open
 * referral the row is ambiguous and reported as an error rather than guessed
 * at, because putting a booking on the wrong referral is worse than importing
 * nothing.
 */

export type ImportField =
  | "patientId"
  | "referralId"
  | "appointmentDate"
  | "appointmentTime"
  | "hospital"
  | "serviceStatus"
  | "note";

/** Header aliases, Arabic first because that is what the export writes. */
const HEADERS: Record<ImportField, string[]> = {
  patientId: ["رقم الهوية", "رقم الهوية الفلسطيني", "palestinian id", "patient id", "national id"],
  referralId: ["معرف الاحالة", "معرف الإحالة", "referral id", "referral"],
  appointmentDate: ["تاريخ الموعد", "appointment date", "appointment_date"],
  appointmentTime: ["وقت الموعد", "appointment time", "appointment_time"],
  hospital: ["المستشفى", "الجهة", "hospital", "facility"],
  serviceStatus: ["حالة الخدمة", "حالة الخدمات", "service status", "service_status", "outcome"],
  note: ["ملاحظات الإحالة", "ملاحظات", "notes", "note"],
};

const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\ufeff]/g;

export function clean(value: string | null | undefined): string {
  return (value ?? "").replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

function normalizeHeader(value: string): string {
  return clean(value).toLowerCase();
}

/** A CSV parser that respects quotes, escaped quotes and CRLF. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else quoted = false;
      } else cell += character;
      continue;
    }
    if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (character !== "\r") {
      cell += character;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((value) => clean(value) !== ""));
}

export type ColumnMap = Partial<Record<ImportField, number>>;

export function mapColumns(header: readonly string[]): ColumnMap {
  const normalized = header.map(normalizeHeader);
  const map: ColumnMap = {};
  for (const [field, aliases] of Object.entries(HEADERS) as [ImportField, string[]][]) {
    const index = normalized.findIndex((name) => aliases.some((alias) => normalizeHeader(alias) === name));
    if (index >= 0) map[field] = index;
  }
  return map;
}

export type ParsedRow = {
  line: number;
  patientId: string;
  referralId: string | null;
  appointmentDate: string | null;
  appointmentTime: string | null;
  hospital: string | null;
  serviceStatus: string | null;
  note: string | null;
};

export type OpenReferral = {
  referralId: string;
  patientId: string;
  queue: string;
};

export type ImportError = { line: number; reason: ImportErrorReason; detail?: string };

export type ImportErrorReason =
  | "no_patient_id"
  | "referral_not_found"
  | "ambiguous"
  | "bad_date"
  | "empty_row"
  | "closed_referral";

export type ImportPlan = {
  ready: { row: ParsedRow; referralId: string }[];
  errors: ImportError[];
};

/** Accepts 2027-01-07 and 07/01/2027, and refuses anything else. */
export function parseDate(value: string | null): string | null {
  const text = clean(value);
  if (!text) return null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) {
    const [, year, month, day] = iso;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  const dayFirst = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (dayFirst) {
    const [, day, month, year] = dayFirst;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return null;
}

export function parseRows(rows: readonly string[][], columns: ColumnMap): ParsedRow[] {
  const cell = (row: string[], field: ImportField) => {
    const index = columns[field];
    return index === undefined ? "" : clean(row[index] ?? "");
  };
  return rows.map((row, offset) => ({
    // +2 because the header is line 1 and the file is one-based.
    line: offset + 2,
    patientId: cell(row, "patientId"),
    referralId: cell(row, "referralId") || null,
    appointmentDate: cell(row, "appointmentDate") || null,
    appointmentTime: cell(row, "appointmentTime") || null,
    hospital: cell(row, "hospital") || null,
    serviceStatus: cell(row, "serviceStatus") || null,
    note: cell(row, "note") || null,
  }));
}

/**
 * Decides what will happen to each row without changing anything: which
 * referral it lands on, and which rows cannot be imported and why.
 */
export function planImport(
  rows: readonly ParsedRow[],
  openReferrals: readonly OpenReferral[],
): ImportPlan {
  const ready: ImportPlan["ready"] = [];
  const errors: ImportError[] = [];
  const byReferral = new Map(openReferrals.map((referral) => [referral.referralId, referral]));
  const byPatient = new Map<string, OpenReferral[]>();
  for (const referral of openReferrals) {
    byPatient.set(referral.patientId, [...(byPatient.get(referral.patientId) ?? []), referral]);
  }

  for (const row of rows) {
    const supplies = [
      row.appointmentDate,
      row.appointmentTime,
      row.hospital,
      row.serviceStatus,
      row.note,
    ].filter(Boolean);
    if (!row.patientId) {
      errors.push({ line: row.line, reason: "no_patient_id" });
      continue;
    }
    if (supplies.length === 0) {
      errors.push({ line: row.line, reason: "empty_row" });
      continue;
    }
    if (row.appointmentDate && !parseDate(row.appointmentDate)) {
      errors.push({ line: row.line, reason: "bad_date", detail: row.appointmentDate });
      continue;
    }

    if (row.referralId) {
      const referral = byReferral.get(row.referralId);
      if (!referral) {
        errors.push({ line: row.line, reason: "referral_not_found", detail: row.referralId });
        continue;
      }
      ready.push({ row, referralId: referral.referralId });
      continue;
    }

    const candidates = byPatient.get(row.patientId) ?? [];
    if (candidates.length === 0) {
      errors.push({ line: row.line, reason: "referral_not_found", detail: row.patientId });
      continue;
    }
    if (candidates.length > 1) {
      errors.push({
        line: row.line,
        reason: "ambiguous",
        detail: `${row.patientId} (${candidates.length})`,
      });
      continue;
    }
    ready.push({ row, referralId: candidates[0].referralId });
  }

  return { ready, errors };
}

export function summarisePlan(plan: ImportPlan): { ready: number; errors: number } {
  return { ready: plan.ready.length, errors: plan.errors.length };
}
