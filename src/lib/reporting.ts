/**
 * The numbers behind /reports.
 *
 * Everything here is pure: rows in, tallies out, no client and no clock. The
 * page does the querying, this module decides what the numbers mean, and the
 * tests pin the meaning against the shapes the real data actually has —
 * multi-specialty service names, Arabic outcomes, missing due dates and
 * diagnoses carrying zero-width characters.
 */

export type ReportReferral = {
  id: string;
  queue: string;
  severity: string;
  due_at: string | null;
  created_at: string;
  intake_snapshot: unknown;
};

export type ReportService = {
  referral_id: string;
  name: string;
  outcome: string | null;
  pending: boolean;
};

export type ReportBooking = {
  referral_id: string;
  hospital: string | null;
  appointment_date: string | null;
};

export type ReportPatient = {
  id: string;
  residence: string | null;
  phone: string | null;
  whatsapp: string | null;
  palestinian_id: string | null;
  building: string | null;
  apartment: string | null;
};

export type Tally = { key: string; count: number };

export type ReferralSummary = {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
  byQueue: Tally[];
  bySeverity: Tally[];
};

const CLOSED_QUEUE = "Closed";
const SEVERITY_ORDER = ["Emergency", "Urgent", "Routine"];

/** Characters that make two identical-looking strings compare unequal. */
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\ufeff]/g;

export function cleanLabel(value: string): string {
  return value.replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

function sortedTallies(counts: Map<string, number>): Tally[] {
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((left, right) => right.count - left.count || left.key.localeCompare(right.key));
}

/** A date-only comparison, so a referral due today is not overdue today. */
function isOverdue(dueAt: string | null, today: string): boolean {
  if (!dueAt) return false;
  return dueAt.slice(0, 10) < today.slice(0, 10);
}

export function summariseReferrals(
  referrals: readonly ReportReferral[],
  today: string,
): ReferralSummary {
  const byQueue = new Map<string, number>();
  const bySeverity = new Map<string, number>();
  let completed = 0;
  let overdue = 0;

  for (const referral of referrals) {
    byQueue.set(referral.queue, (byQueue.get(referral.queue) ?? 0) + 1);
    bySeverity.set(referral.severity, (bySeverity.get(referral.severity) ?? 0) + 1);
    if (referral.queue === CLOSED_QUEUE) completed += 1;
    else if (isOverdue(referral.due_at, today)) overdue += 1;
  }

  return {
    total: referrals.length,
    pending: referrals.length - completed,
    completed,
    overdue,
    byQueue: sortedTallies(byQueue),
    bySeverity: [...bySeverity.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort(
        (left, right) =>
          (SEVERITY_ORDER.indexOf(left.key) + 1 || 99) -
            (SEVERITY_ORDER.indexOf(right.key) + 1 || 99) ||
          right.count - left.count,
      ),
  };
}

/**
 * The share of patient records that are complete enough to act on: a name, a
 * Palestinian ID, a phone and an address. Missing data is the thing the field
 * team chases, so it is a headline number rather than a footnote.
 */
export function completenessPercent(patients: readonly ReportPatient[]): number {
  if (patients.length === 0) return 0;
  const complete = patients.filter(
    (patient) =>
      Boolean(patient.palestinian_id?.trim()) &&
      Boolean((patient.phone ?? patient.whatsapp)?.trim()) &&
      Boolean(patient.residence?.trim()) &&
      Boolean(patient.building?.trim()),
  ).length;
  return Math.round((complete / patients.length) * 100);
}

export function countMissing(patients: readonly ReportPatient[]): Tally[] {
  const counts = new Map<string, number>();
  const bump = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);
  for (const patient of patients) {
    if (!patient.palestinian_id?.trim()) bump("id");
    if (!(patient.phone ?? patient.whatsapp)?.trim()) bump("phone");
    if (!patient.residence?.trim()) bump("residence");
    if (!patient.building?.trim()) bump("building");
  }
  // Declaration order, not count order: the screen lists the fields in the
  // order the intake form asks for them.
  return ["id", "phone", "residence", "building"]
    .map((key) => ({ key, count: counts.get(key) ?? 0 }))
    .filter((entry) => entry.count > 0);
}

/**
 * One service name often carries several specialities: "NCV Rt. low limb -
 * MRJ Rt. Knee Joint - Urologist/Plastic Surgery consultation". Counting the
 * whole string would report every combination as its own speciality, so the
 * parts are counted separately.
 */
export function specialityParts(name: string): string[] {
  const segments = cleanLabel(name)
    .split(/\s+-\s+|\s*\|\s*|\s*\/\s*/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  // "Orthopedics - عظام" is one speciality written twice, not two specialities.
  // A segment that is Arabic only belongs to the Latin segment before it; a
  // segment with Latin in it starts a new speciality.
  const parts: string[] = [];
  for (const segment of segments) {
    const arabicOnly = /[\u0600-\u06FF]/.test(segment) && !/[A-Za-z]/.test(segment);
    const previous = parts[parts.length - 1];
    if (arabicOnly && previous && !/[\u0600-\u06FF]/.test(previous)) {
      parts[parts.length - 1] = `${previous} - ${segment}`;
    } else {
      parts.push(segment);
    }
  }
  return parts;
}

export function tallySpecialities(services: readonly ReportService[], limit = 8): Tally[] {
  const counts = new Map<string, number>();
  for (const service of services) {
    for (const part of specialityParts(service.name)) {
      counts.set(part, (counts.get(part) ?? 0) + 1);
    }
  }
  return sortedTallies(counts).slice(0, limit);
}

export function tallyHospitals(bookings: readonly ReportBooking[], limit = 8): Tally[] {
  const counts = new Map<string, number>();
  for (const booking of bookings) {
    const hospital = cleanLabel(booking.hospital ?? "");
    if (!hospital) continue;
    counts.set(hospital, (counts.get(hospital) ?? 0) + 1);
  }
  return sortedTallies(counts).slice(0, limit);
}

/** Diagnoses live in the intake snapshot, under one of two known shapes. */
export function diagnosisOf(snapshot: unknown): string | null {
  if (!snapshot || typeof snapshot !== "object") return null;
  const record = snapshot as Record<string, unknown>;
  const direct = typeof record.diagnosis === "string" ? record.diagnosis : null;
  const nested = (() => {
    const meta = record.migrationMeta;
    if (!meta || typeof meta !== "object") return null;
    const erc = (meta as Record<string, unknown>).ercReport;
    if (!erc || typeof erc !== "object") return null;
    const value = (erc as Record<string, unknown>).diagnosis;
    return typeof value === "string" ? value : null;
  })();
  const raw = direct ?? nested;
  if (!raw) return null;
  const firstLine = cleanLabel(raw.split("\n")[0] ?? "");
  return firstLine.length > 0 ? firstLine : null;
}

export function tallyDiagnoses(referrals: readonly ReportReferral[], limit = 8): Tally[] {
  const counts = new Map<string, number>();
  for (const referral of referrals) {
    const diagnosis = diagnosisOf(referral.intake_snapshot);
    if (!diagnosis) continue;
    counts.set(diagnosis, (counts.get(diagnosis) ?? 0) + 1);
  }
  return sortedTallies(counts).slice(0, limit);
}

export function tallyResidences(patients: readonly ReportPatient[], limit = 8): Tally[] {
  const counts = new Map<string, number>();
  for (const patient of patients) {
    const residence = cleanLabel(patient.residence ?? "");
    if (!residence) continue;
    counts.set(residence, (counts.get(residence) ?? 0) + 1);
  }
  return sortedTallies(counts).slice(0, limit);
}

/**
 * Service outcomes arrive as English words, Arabic phrases and compounds such
 * as "غسيل كلى | جيدة". The screen groups by the outcome as written and keeps
 * pending services separate, because a pending outcome is not a result.
 */
export function tallyServiceOutcomes(services: readonly ReportService[]): {
  pending: number;
  outcomes: Tally[];
} {
  const counts = new Map<string, number>();
  let pending = 0;
  for (const service of services) {
    if (service.pending || !service.outcome) {
      pending += 1;
      continue;
    }
    const outcome = cleanLabel(service.outcome.split("|")[0] ?? service.outcome);
    counts.set(outcome, (counts.get(outcome) ?? 0) + 1);
  }
  return { pending, outcomes: sortedTallies(counts) };
}

/** The last `months` calendar months, oldest first, with empty months kept. */
export function monthlyTrend(
  referrals: readonly ReportReferral[],
  today: string,
  months = 6,
): { month: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const referral of referrals) {
    const month = referral.created_at.slice(0, 7);
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  const [year, month] = today.slice(0, 7).split("-").map(Number);
  const series: { month: string; count: number }[] = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - offset, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    series.push({ month: key, count: counts.get(key) ?? 0 });
  }
  return series;
}
