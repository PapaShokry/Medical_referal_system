import { parseDayFirstDate } from "./dates";

/**
 * One recorded attempt to reach a patient.
 *
 * The spec allows several channels in a day but counts the day once (AT-09), so
 * the attempt is stored per channel and the daily count is derived. A confirmed
 * appointment has to name who confirmed it, because the clinic will ask.
 */

export const CHANNELS = ["Phone", "WhatsApp", "Field Visit"] as const;
export type Channel = (typeof CHANNELS)[number];

export const OUTCOMES = [
  "No Answer",
  "Sent",
  "Confirmed",
  "Declined",
  "Wrong Number",
  "Attended",
  "Complaint",
] as const;
export type Outcome = (typeof OUTCOMES)[number];

/** Outcomes that need a named person behind them. */
const NEEDS_CONFIRMER: Outcome[] = ["Confirmed", "Declined"];

export type AttemptInput = {
  referralId: string;
  patientId: string;
  channel: string;
  outcome: string;
  details?: string | null;
  retryDate?: string | null;
  confirmerName?: string | null;
  confirmerRelationship?: string | null;
};

export type AttemptValue = {
  referralId: string;
  patientId: string;
  channel: Channel;
  outcome: Outcome;
  details: string | null;
  retryDate: string | null;
  confirmerName: string | null;
  confirmerRelationship: string | null;
};

export type AttemptErrors = Partial<Record<keyof AttemptInput, string>>;

const MAX_DETAILS = 500;
const MAX_NAME = 120;

export function validateAttempt(
  input: AttemptInput,
  today: Date,
): { ok: true; value: AttemptValue } | { ok: false; errors: AttemptErrors } {
  const errors: AttemptErrors = {};

  if (!input.referralId) errors.referralId = "required";
  if (!input.patientId) errors.patientId = "required";
  if (!(CHANNELS as readonly string[]).includes(input.channel)) errors.channel = "invalid-channel";
  if (!(OUTCOMES as readonly string[]).includes(input.outcome)) errors.outcome = "invalid-outcome";

  const details = (input.details ?? "").trim() || null;
  if (details && details.length > MAX_DETAILS) errors.details = "too-long";

  const retryText = (input.retryDate ?? "").trim();
  let retryDate: string | null = null;
  if (retryText) {
    retryDate = parseDayFirstDate(retryText);
    if (!retryDate) errors.retryDate = "invalid-date";
    else if (retryDate < isoDay(today)) errors.retryDate = "in-the-past";
  }

  const confirmerName = (input.confirmerName ?? "").trim() || null;
  const confirmerRelationship = (input.confirmerRelationship ?? "").trim() || null;
  if (confirmerName && confirmerName.length > MAX_NAME) errors.confirmerName = "too-long";
  if (confirmerRelationship && confirmerRelationship.length > MAX_NAME) {
    errors.confirmerRelationship = "too-long";
  }
  const outcome = input.outcome as Outcome;
  if (NEEDS_CONFIRMER.includes(outcome) && !confirmerName) errors.confirmerName = "required";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      referralId: input.referralId,
      patientId: input.patientId,
      channel: input.channel as Channel,
      outcome,
      details,
      retryDate,
      confirmerName,
      confirmerRelationship,
    },
  };
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * The spec counts a day once however many channels were tried (AT-09), so the
 * daily figure is the number of distinct days with an attempt, not the number
 * of rows.
 */
export function dailyAttemptCount(
  attempts: readonly { createdAt: string }[],
  cairoDayOf: (iso: string) => string,
): number {
  const days = new Set<string>();
  for (const attempt of attempts) days.add(cairoDayOf(attempt.createdAt));
  return days.size;
}
