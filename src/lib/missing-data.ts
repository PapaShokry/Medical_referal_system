/**
 * The missing-data list: patients whose record cannot be acted on because a
 * field the field team needs is empty.
 *
 * The reports screen counts these; this module produces the rows and the file a
 * field team can take with them.
 */

export type MissingPatient = {
  id: string;
  patient_id: string;
  name: string | null;
  phone: string | null;
  whatsapp: string | null;
  palestinian_id: string | null;
  residence: string | null;
  building: string | null;
  apartment: string | null;
};

export const MISSING_FIELDS = ["id", "phone", "residence", "building", "apartment"] as const;
export type MissingField = (typeof MISSING_FIELDS)[number];

const has = (value: string | null | undefined) => Boolean((value ?? "").trim());

export function missingFields(patient: MissingPatient): MissingField[] {
  const missing: MissingField[] = [];
  if (!has(patient.palestinian_id)) missing.push("id");
  if (!has(patient.phone) && !has(patient.whatsapp)) missing.push("phone");
  if (!has(patient.residence)) missing.push("residence");
  if (!has(patient.building)) missing.push("building");
  if (!has(patient.apartment)) missing.push("apartment");
  return missing;
}

export function missingRows(patients: readonly MissingPatient[]): Array<{
  patient: MissingPatient;
  missing: MissingField[];
}> {
  return patients
    .map((patient) => ({ patient, missing: missingFields(patient) }))
    .filter((row) => row.missing.length > 0)
    .sort((a, b) => b.missing.length - a.missing.length || a.patient.patient_id.localeCompare(b.patient.patient_id));
}

export function countByField(
  rows: readonly { missing: MissingField[] }[],
): Record<MissingField, number> {
  const counts = Object.fromEntries(MISSING_FIELDS.map((field) => [field, 0])) as Record<MissingField, number>;
  for (const row of rows) for (const field of row.missing) counts[field] += 1;
  return counts;
}

const HEADERS: Record<MissingField, string> = {
  id: "رقم الهوية",
  phone: "الهاتف",
  residence: "مركز الإقامة",
  building: "رقم العمارة",
  apartment: "رقم الشقة",
};

const CELL_LABELS: Record<MissingField, string> = HEADERS;

/**
 * A CSV a field team can open in Excel. The number of missing fields is a
 * column of its own so the list can be sorted by how much work a visit is.
 */
export function missingCsv(rows: readonly { patient: MissingPatient; missing: MissingField[] }[]): string {
  const header = [
    "رقم المريض",
    "الاسم",
    "الهاتف",
    "مركز الإقامة",
    "عدد الحقول الناقصة",
    "الحقول الناقصة",
  ];
  const escape = (value: string) =>
    /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const lines = [header.map(escape).join(",")];
  for (const { patient, missing } of rows) {
    lines.push(
      [
        patient.patient_id,
        patient.name ?? "",
        patient.phone ?? patient.whatsapp ?? "",
        patient.residence ?? "",
        String(missing.length),
        missing.map((field) => CELL_LABELS[field]).join(" / "),
      ]
        .map(escape)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}
