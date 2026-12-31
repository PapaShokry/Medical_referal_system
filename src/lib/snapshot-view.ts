/**
 * Turns an intake snapshot into lines a coordinator can read.
 *
 * The snapshot is a JSON record of what was typed at intake, and it used to be
 * printed to the screen as JSON, braces and key names and all. Nobody reads
 * that. This pulls out the handful of things a coordinator looks for and names
 * them in their own words; anything it does not recognise is left out rather
 * than dumped.
 */

export type SnapshotLine = { key: string; value: string };

const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\ufeff]/g;

export function cleanText(value: unknown): string {
  return typeof value === "string" ? value.replace(INVISIBLE, "").replace(/\s+/g, " ").trim() : "";
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    const text = cleanText(value);
    if (text) return text;
  }
  return "";
}

export function snapshotLines(snapshot: unknown): SnapshotLine[] {
  if (!snapshot || typeof snapshot !== "object") return [];
  const record = snapshot as Record<string, unknown>;
  const meta =
    record.migrationMeta && typeof record.migrationMeta === "object"
      ? (record.migrationMeta as Record<string, unknown>)
      : {};
  const erc =
    meta.ercReport && typeof meta.ercReport === "object"
      ? (meta.ercReport as Record<string, unknown>)
      : {};
  const followUp =
    meta.followUp && typeof meta.followUp === "object"
      ? (meta.followUp as Record<string, unknown>)
      : {};

  const services = Array.isArray(record.requestedServices)
    ? record.requestedServices.map(cleanText).filter(Boolean)
    : [];

  const lines: SnapshotLine[] = [
    { key: "referral.snap.diagnosis", value: firstString(record.diagnosis, erc.diagnosis) },
    { key: "referral.snap.speciality", value: firstString(erc.specialty, erc.subSpecialty) },
    { key: "referral.snap.services", value: services.join(" · ") },
    { key: "referral.snap.reportDate", value: firstString(erc.reportDate, record.reportDate) },
    { key: "referral.snap.doctor", value: firstString(erc.doctorName) },
    { key: "referral.snap.notes", value: firstString(erc.medicalRecommendations, record.notes) },
    { key: "referral.snap.source", value: firstString(meta.origin, erc.sourceSheet, followUp.sourceSheet) },
  ];

  return lines.filter((line) => line.value !== "");
}

/**
 * A lifecycle change as a sentence: the fields that actually changed, with
 * their values, rather than the JSON object the audit row stores.
 */
const INTERNAL_KEYS = new Set(["origin", "erc_row", "follow_up_row", "migrationMeta", "source"]);

export function describeChange(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return cleanText(String(value));
  }
  if (Array.isArray(value)) {
    return value.map(describeChange).filter(Boolean).join(" · ");
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      // Bookkeeping the migration wrote for itself, not something a
      // coordinator reads: the sheet row numbers and the internal origin tag.
      .filter(([key]) => !INTERNAL_KEYS.has(key))
      .map(([key, entry]) => {
        const text = describeChange(entry);
        return text ? `${key}: ${text}` : "";
      })
      .filter(Boolean);
    return entries.join(" · ");
  }
  return "";
}
