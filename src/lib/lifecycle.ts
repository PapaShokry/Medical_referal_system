/**
 * The referral lifecycle, as the spec states it (S01-S20).
 *
 * One table decides three things: which actions a referral may take from the
 * queue it is in, where each action sends it, and what the action must capture
 * before it is allowed. The screen reads this table to offer only the legal
 * buttons, the database enforces the same rules, and the tests check the pairs
 * the spec forbids rather than trusting the happy path.
 */

export type Queue =
  | "Ready to Send"
  | "Awaiting Booking"
  | "Awaiting Patient Notification"
  | "Appointment Reminders"
  | "Follow-Up"
  | "Waiting for New Date"
  | "Closed";

export type LifecycleAction =
  | "confirm_dispatch"
  | "commit_booking"
  | "postpone"
  | "mark_sent"
  | "confirm_notification"
  | "appointment_unreached"
  | "attended"
  | "did_not_attend"
  | "agency_check"
  | "follow_up_check"
  | "transfer_queue"
  | "close"
  | "reopen";

export type LifecycleRule = {
  action: LifecycleAction;
  /** The queues this action may be taken from. */
  from: Queue[];
  /** Where the referral lands, or null when it stays where it is. */
  to: Queue | null;
  /** Fields the action cannot be saved without. */
  requires: string[];
  /** True when the action stays in its queue but records something. */
  stays: boolean;
};

export const LIFECYCLE: Record<LifecycleAction, LifecycleRule> = {
  confirm_dispatch: {
    action: "confirm_dispatch",
    from: ["Ready to Send"],
    to: "Awaiting Booking",
    requires: [],
    stays: false,
  },
  commit_booking: {
    action: "commit_booking",
    // S06: a booking is committed from Awaiting Booking, which is where a
    // dispatched referral sits. The database refuses it anywhere else.
    from: ["Awaiting Booking"],
    to: "Awaiting Patient Notification",
    requires: ["hospital", "appointment_date"],
    stays: false,
  },
  postpone: {
    action: "postpone",
    from: ["Awaiting Patient Notification", "Appointment Reminders", "Waiting for New Date"],
    to: "Awaiting Patient Notification",
    requires: ["new_date", "hospital"],
    stays: false,
  },
  mark_sent: {
    action: "mark_sent",
    from: ["Awaiting Patient Notification"],
    to: null,
    requires: [],
    stays: true,
  },
  confirm_notification: {
    action: "confirm_notification",
    from: ["Awaiting Patient Notification"],
    to: "Appointment Reminders",
    requires: ["confirmer_name"],
    stays: false,
  },
  appointment_unreached: {
    action: "appointment_unreached",
    from: ["Appointment Reminders"],
    to: null,
    requires: [],
    stays: true,
  },
  attended: {
    action: "attended",
    from: ["Appointment Reminders"],
    to: "Follow-Up",
    requires: ["next_followup_date"],
    stays: false,
  },
  did_not_attend: {
    action: "did_not_attend",
    from: ["Appointment Reminders"],
    to: "Follow-Up",
    requires: ["reason"],
    stays: false,
  },
  agency_check: {
    action: "agency_check",
    from: ["Waiting for New Date"],
    to: "Awaiting Patient Notification",
    requires: ["new_date", "hospital"],
    stays: false,
  },
  follow_up_check: {
    action: "follow_up_check",
    from: ["Follow-Up"],
    to: null,
    requires: [],
    stays: true,
  },
  transfer_queue: {
    action: "transfer_queue",
    from: [
      "Ready to Send",
      "Awaiting Booking",
      "Awaiting Patient Notification",
      "Appointment Reminders",
      "Follow-Up",
      "Waiting for New Date",
    ],
    to: null,
    requires: ["target_queue", "reason"],
    stays: false,
  },
  close: {
    action: "close",
    from: [
      "Ready to Send",
      "Awaiting Booking",
      "Awaiting Patient Notification",
      "Appointment Reminders",
      "Follow-Up",
      "Waiting for New Date",
    ],
    to: "Closed",
    requires: ["reason"],
    stays: false,
  },
  reopen: {
    action: "reopen",
    from: ["Closed"],
    to: null,
    requires: ["target_queue", "reason", "due_date"],
    stays: false,
  },
};

export const LIFECYCLE_ACTIONS = Object.keys(LIFECYCLE) as LifecycleAction[];

/**
 * Which database function runs the action. The five actions in use before the
 * stage actions existed keep their own function, so a working transition is not
 * rewritten just because it has neighbours now.
 */
const STAGE_ACTIONS: LifecycleAction[] = [
  "mark_sent",
  "confirm_notification",
  "appointment_unreached",
  "attended",
  "did_not_attend",
  "agency_check",
  "follow_up_check",
  "transfer_queue",
];

export function usesStageFunction(action: LifecycleAction): boolean {
  return STAGE_ACTIONS.includes(action);
}

export function allowedActions(queue: string): LifecycleAction[] {
  return LIFECYCLE_ACTIONS.filter((action) => LIFECYCLE[action].from.includes(queue as Queue));
}

/** Where the referral ends up. A transfer reads its destination from the form. */
export function nextQueue(
  action: LifecycleAction,
  current: string,
  details: Record<string, string>,
): Queue | null {
  const rule = LIFECYCLE[action];
  if (rule.stays) return current as Queue;
  if (rule.to) return rule.to;
  const target = details.target_queue as Queue | undefined;
  return target ?? null;
}

export type MissingField = { field: string };

/**
 * What the action still needs. Checked before the form is submitted, so a
 * volunteer learns what is missing from the button they pressed rather than
 * from a database error.
 */
export function missingFields(
  action: LifecycleAction,
  details: Record<string, string>,
): MissingField[] {
  const rule = LIFECYCLE[action];
  return rule.requires
    .filter((field) => !(details[field] ?? "").trim())
    .map((field) => ({ field }));
}

/** The pairs the spec forbids, used by the tests and by the screen. */
export function isAllowed(action: LifecycleAction, queue: string): boolean {
  return LIFECYCLE[action].from.includes(queue as Queue);
}
