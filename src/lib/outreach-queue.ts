import { needsContact } from "./outreach";

/**
 * Who to call today, and why.
 *
 * The follow-up screen is not a list of every referral: it is the work that is
 * waiting on a volunteer to pick up the phone. A referral joins that list for a
 * reason the volunteer can read, and the list is ordered by how long the person
 * has been waiting, so the oldest case is at the top.
 */

export type OutreachReferral = {
  id: string;
  queue: string;
  patientName: string;
  patientNumber: string;
  phone: string | null;
  appointmentDate: string | null;
  createdAt: string;
  lastAttempt: {
    channel: string;
    outcome: string;
    createdAt: string;
    retryDate: string | null;
  } | null;
};

export type OutreachReason =
  | "never-contacted"
  | "no-answer"
  | "retry-due"
  | "appointment-reminder"
  | "missed-appointment";

export type OutreachRow = {
  referral: OutreachReferral;
  reason: OutreachReason;
  /** Days since the referral entered the queue, or since the last attempt. */
  waitingDays: number;
};

const NO_ANSWER = new Set(["No Answer", "no_answer", "Busy", "busy"]);

function daysBetween(from: string, to: Date): number {
  const start = new Date(from).getTime();
  if (!Number.isFinite(start)) return 0;
  return Math.max(0, Math.floor((to.getTime() - start) / 86_400_000));
}

function isPast(date: string | null, today: Date): boolean {
  if (!date) return false;
  const value = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(value)) return false;
  return value <= today.getTime();
}

/**
 * The reason, in the order that decides what the volunteer does first: a missed
 * appointment is the most urgent thing on the list, a retry the volunteer
 * promised comes next, then an appointment that is due soon, then the person
 * nobody has reached.
 */
export function outreachReason(
  referral: OutreachReferral,
  today: Date,
): OutreachReason | null {
  const attempt = referral.lastAttempt;

  if (
    referral.queue === "Waiting for New Date" &&
    referral.appointmentDate &&
    isPast(referral.appointmentDate, today)
  ) {
    return "missed-appointment";
  }

  if (attempt?.retryDate && isPast(attempt.retryDate, today)) return "retry-due";

  if (referral.queue === "Appointment Reminders") return "appointment-reminder";

  if (!needsContact(referral.queue)) return null;

  if (!attempt) return "never-contacted";
  if (NO_ANSWER.has(attempt.outcome)) return "no-answer";
  return null;
}

const ORDER: Record<OutreachReason, number> = {
  "missed-appointment": 0,
  "retry-due": 1,
  "appointment-reminder": 2,
  "no-answer": 3,
  "never-contacted": 4,
};

export function buildOutreachQueue(
  referrals: readonly OutreachReferral[],
  today: Date,
): OutreachRow[] {
  const rows: OutreachRow[] = [];
  for (const referral of referrals) {
    const reason = outreachReason(referral, today);
    if (!reason) continue;
    const since = referral.lastAttempt?.createdAt ?? referral.createdAt;
    rows.push({ referral, reason, waitingDays: daysBetween(since, today) });
  }
  return rows.sort((a, b) => {
    const byReason = ORDER[a.reason] - ORDER[b.reason];
    if (byReason !== 0) return byReason;
    if (b.waitingDays !== a.waitingDays) return b.waitingDays - a.waitingDays;
    return a.referral.patientNumber.localeCompare(b.referral.patientNumber);
  });
}

/** Counts per reason, for the row of figures above the list. */
export function countByReason(rows: readonly OutreachRow[]): Record<OutreachReason, number> {
  const counts: Record<OutreachReason, number> = {
    "missed-appointment": 0,
    "retry-due": 0,
    "appointment-reminder": 0,
    "no-answer": 0,
    "never-contacted": 0,
  };
  for (const row of rows) counts[row.reason] += 1;
  return counts;
}
