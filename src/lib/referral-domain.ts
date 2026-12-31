export const REFERRAL_SEVERITIES = ["Emergency", "Urgent", "Routine"] as const;

/** The lifecycle stages, in the order a referral passes through them. */
export const QUEUES = [
  "Ready to Send",
  "Awaiting Booking",
  "Awaiting Patient Notification",
  "Appointment Reminders",
  "Follow-Up",
  "Waiting for New Date",
  "Closed",
] as const;

export type ReferralSeverity = (typeof REFERRAL_SEVERITIES)[number];

export function isReferralSeverity(value: string): value is ReferralSeverity {
  return (REFERRAL_SEVERITIES as readonly string[]).includes(value);
}

export type WorkQueue =
  | "Ready to Send"
  | "Awaiting Booking"
  | "Awaiting Patient Notification"
  | "Appointment Reminders"
  | "Follow-Up"
  | "Waiting for New Date"
  | "Closed";

export type Referral = {
  id: string;
  queue: WorkQueue;
  pendingServices: string[];
  closureReviewStatus: "pending" | "approved" | "rejected" | null;
};

export type ReferralAction =
  | "generate_export"
  | "confirm_dispatch"
  | "commit_booking"
  | "postpone"
  | "close"
  | "reopen";

export function applyReferralAction(
  referral: Referral,
  action: ReferralAction,
  details: Record<string, unknown> = {},
): Referral {
  switch (action) {
    case "generate_export":
      return { ...referral };
    case "confirm_dispatch":
      if (referral.queue !== "Ready to Send") {
        throw new Error("Only Ready to Send referrals may be confirmed as dispatched");
      }
      return { ...referral, queue: "Awaiting Booking" };
    case "commit_booking":
      if (referral.queue !== "Awaiting Booking") {
        throw new Error("A booking can only be committed from Awaiting Booking");
      }
      return { ...referral, queue: "Awaiting Patient Notification" };
    case "postpone":
      if (referral.queue !== "Appointment Reminders" && referral.queue !== "Awaiting Patient Notification") {
        throw new Error("Postponement must originate from an active appointment queue");
      }
      return {
        ...referral,
        queue: typeof details.newDate === "string"
          ? "Awaiting Patient Notification"
          : "Waiting for New Date",
      };
    case "close": {
      if (
        referral.pendingServices.length > 0 &&
        (typeof details.reason !== "string" || details.reason.trim().length === 0)
      ) {
        throw new Error("A written closure reason is required");
      }
      return {
        ...referral,
        queue: referral.queue,
        closureReviewStatus: "pending",
      };
    }
    case "reopen": {
      if (referral.queue !== "Closed") {
        throw new Error("Only Closed referrals may be reopened");
      }
      const activeQueues: WorkQueue[] = [
        "Ready to Send",
        "Awaiting Booking",
        "Awaiting Patient Notification",
        "Appointment Reminders",
        "Follow-Up",
        "Waiting for New Date",
      ];
      if (
        typeof details.targetQueue !== "string" ||
        !activeQueues.includes(details.targetQueue as WorkQueue)
      ) {
        throw new Error("A target active queue is required");
      }
      if (typeof details.reason !== "string" || details.reason.trim().length === 0) {
        throw new Error("A written reopening reason is required");
      }
      if (typeof details.dueDate !== "string" || details.dueDate.trim().length === 0) {
        throw new Error("A newly relevant due date is required");
      }
      return {
        ...referral,
        queue: referral.queue,
        closureReviewStatus: "pending",
      };
    }
  }
}

export function normalizeEgyptianPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const local = digits.startsWith("20") ? digits.slice(2) : digits;
  return `20${local.replace(/^0/, "")}`;
}

export type SharePointReferral = {
  name: string;
  patientId: string;
  gender: string;
  age: number | "";
  residence: string;
  building: string;
  apartment: string;
  whatsapp: string;
  phone: string;
  diagnosis: string;
  services: string[];
  severity: string;
  reportDate: string;
  notes: string;
};

export function sharePointCsvRows(referrals: SharePointReferral[]): Array<(string | number)[]> {
  return referrals.map((referral) => [
    referral.name,
    referral.patientId,
    referral.gender,
    referral.age,
    referral.residence,
    referral.building,
    referral.apartment,
    referral.whatsapp,
    referral.phone,
    referral.diagnosis,
    referral.services.join("، "),
    referral.severity,
    referral.reportDate,
    referral.notes,
  ]);
}

export type CompactEmailReferral = {
  name: string;
  patientId: string;
  age: number | "";
  gender: string;
  residence: string;
  contacts: string;
  diagnosis: string;
  services: string[];
  severity: string;
  notes: string;
};

export function compactEmailTableRows(
  referrals: CompactEmailReferral[],
): Array<(string | number)[]> {
  return referrals.map((referral, index) => [
    index + 1,
    referral.name,
    referral.patientId,
    `${referral.age || ""}${referral.age && referral.gender ? " / " : ""}${referral.gender}`,
    referral.residence,
    referral.contacts,
    referral.diagnosis,
    referral.services.join("، "),
    referral.severity,
    referral.notes,
  ]);
}
