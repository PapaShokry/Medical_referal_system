import { parseDayFirstDate } from "./dates";

/** How the patient is doing after care, as the survey records it. */
export const HEALTH_STATUSES = ["Better", "Same", "Worse", "Recovered"] as const;
export type HealthStatus = (typeof HEALTH_STATUSES)[number];

export type FollowUpInput = {
  healthStatus: string;
  needsMoreCare: boolean;
  nextFollowupDate: string | null;
  complaints: string | null;
  notes: string | null;
};

export type FollowUpValue = {
  healthStatus: HealthStatus;
  needsMoreCare: boolean;
  nextFollowupDate: string | null;
  complaints: string | null;
  notes: string | null;
};

/**
 * The spec's rule: if the patient needs more care, the next date is mandatory.
 * The database enforces it too; this is what the volunteer sees first.
 */
export function validateFollowUp(
  input: FollowUpInput,
): { ok: true; value: FollowUpValue } | { ok: false; error: string } {
  if (!(HEALTH_STATUSES as readonly string[]).includes(input.healthStatus)) return { ok: false, error: "status" };
  const next = parseDayFirstDate(input.nextFollowupDate);
  if (input.nextFollowupDate && !next) return { ok: false, error: "date" };
  if (input.needsMoreCare && !next) return { ok: false, error: "next-required" };
  return {
    ok: true,
    value: {
      healthStatus: input.healthStatus as HealthStatus,
      needsMoreCare: input.needsMoreCare,
      nextFollowupDate: next,
      complaints: (input.complaints ?? "").trim() || null,
      notes: (input.notes ?? "").trim() || null,
    },
  };
}
