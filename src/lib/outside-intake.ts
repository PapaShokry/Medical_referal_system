import { parseDayFirstDate } from "./dates";

/**
 * The two ways a referral arrives without a report being digitalised first.
 *
 * S02 retroactive emergency: coordinated offline, entered afterwards with its
 * true date, landing in the queue it has actually reached.
 * S03 external agency intake: the agency booked without ERC having a report, so
 * it starts at awaiting notification with that booking.
 */

export const OUTSIDE_SOURCES = ["retroactive_offline", "external_agency_no_report"] as const;
export type OutsideSource = (typeof OUTSIDE_SOURCES)[number];

/** Where a retroactive case may land: anywhere it has actually got to. */
export const RETROACTIVE_QUEUES = [
  "Ready to Send",
  "Awaiting Patient Notification",
  "Appointment Reminders",
  "Follow-Up",
  "Waiting for New Date",
] as const;

export type OutsideInput = {
  source: string;
  queue: string;
  severity: string;
  historicalDate: string | null;
  hospital: string | null;
  appointmentDate: string | null;
};

export type OutsideValue = {
  source: OutsideSource;
  queue: string;
  severity: string;
  dueDate: string | null;
  hospital: string | null;
  appointmentDate: string | null;
};

export type OutsideErrors = Record<string, string>;

const SEVERITIES = ["Emergency", "Urgent", "Routine"];

export function validateOutside(
  input: OutsideInput,
  today: Date,
): { ok: true; value: OutsideValue } | { ok: false; errors: OutsideErrors } {
  const errors: OutsideErrors = {};

  if (!(OUTSIDE_SOURCES as readonly string[]).includes(input.source)) {
    errors.source = "invalid-source";
  }
  if (!SEVERITIES.includes(input.severity)) errors.severity = "invalid-severity";

  const todayIso = today.toISOString().slice(0, 10);
  const hospital = (input.hospital ?? "").trim() || null;

  if (input.source === "retroactive_offline") {
    if (!(RETROACTIVE_QUEUES as readonly string[]).includes(input.queue)) {
      errors.queue = "invalid-queue";
    }
    const date = parseDayFirstDate(input.historicalDate);
    if (!date) errors.historicalDate = "invalid-date";
    // The whole point of a retroactive case is that it happened already.
    else if (date > todayIso) errors.historicalDate = "in-the-future";

    if (Object.keys(errors).length > 0) return { ok: false, errors };
    return {
      ok: true,
      value: {
        source: "retroactive_offline",
        queue: input.queue,
        severity: input.severity,
        dueDate: parseDayFirstDate(input.historicalDate),
        hospital,
        appointmentDate: null,
      },
    };
  }

  const appointment = parseDayFirstDate(input.appointmentDate);
  if (!hospital) errors.hospital = "required";
  if (!appointment) errors.appointmentDate = "invalid-date";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      source: "external_agency_no_report",
      queue: "Awaiting Patient Notification",
      severity: input.severity,
      dueDate: appointment,
      hospital,
      appointmentDate: appointment,
    },
  };
}
