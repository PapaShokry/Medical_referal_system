/**
 * Outreach: reaching the patient, and the five-minute contact lease that stops
 * two volunteers calling the same person at once.
 *
 * The number rule and the template placeholders come from the spec. Egyptian
 * numbers are written locally as 01037688239 and WhatsApp needs them as
 * 201037688239, so the conversion is one tested function rather than string
 * surgery scattered through the page.
 */

export const LEASE_MINUTES = 5;

/**
 * "01037688239", "0103 768 8239" and "+20 103 768 8239" all become
 * "201037688239". Anything that is not an Egyptian mobile number is returned
 * with its digits only, so a landline still produces a usable link.
 */
export function normalizeEgyptianPhone(input: string | null | undefined): string {
  const digits = (input ?? "").replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `20${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("1")) return `20${digits}`;
  return digits;
}

/** A wa.me link, with the message encoded. No message means a plain chat link. */
export function whatsappLink(phone: string | null | undefined, message?: string): string | null {
  const number = normalizeEgyptianPhone(phone);
  if (!number) return null;
  const text = message?.trim();
  return text
    ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${number}`;
}

export type TemplateVars = {
  patientName?: string | null;
  hospital?: string | null;
  appointmentDate?: string | null;
  appointmentTime?: string | null;
  speciality?: string | null;
  instructions?: string | null;
};

/**
 * Fills {{placeholders}}. An unknown placeholder is left as written, so a
 * missing value is visible in the message instead of silently blank.
 */
/** The placeholder names the spec uses, and the value each one draws on. */
const PLACEHOLDERS: Record<string, keyof TemplateVars> = {
  patient_name: "patientName",
  hospital_name: "hospital",
  appointment_date: "appointmentDate",
  appointment_time: "appointmentTime",
  specialty: "speciality",
  instructions: "instructions",
};

export function renderTemplate(template: string, vars: TemplateVars): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) => {
    const field = PLACEHOLDERS[name];
    if (!field) return match;
    const value = vars[field];
    return value === null || value === undefined || String(value).trim() === ""
      ? match
      : String(value);
  });
}

export type Lease = {
  /** The other volunteer holding it, or null when it is free or ours. */
  heldBy: string | null;
  /** Minutes left on a lease somebody else holds. */
  minutesLeft: number;
  /** True when the caller may log contact: free, expired, or held by them. */
  available: boolean;
};

export function leaseStatus(
  lock: { ownerId: string; ownerName: string; startedAt: string } | null,
  viewerId: string | null,
  now: Date,
  minutes = LEASE_MINUTES,
): Lease {
  if (!lock) return { heldBy: null, minutesLeft: 0, available: true };
  const started = new Date(lock.startedAt).getTime();
  const elapsed = (now.getTime() - started) / 60000;
  const left = minutes - elapsed;
  if (!Number.isFinite(left) || left <= 0) {
    return { heldBy: null, minutesLeft: 0, available: true };
  }
  if (lock.ownerId === viewerId) {
    return { heldBy: lock.ownerName, minutesLeft: Math.ceil(left), available: true };
  }
  return { heldBy: lock.ownerName, minutesLeft: Math.ceil(left), available: false };
}

/** The queues whose referrals are waiting on a human to contact the patient. */
export const OUTREACH_QUEUES = [
  "Awaiting Patient Notification",
  "Appointment Reminders",
  "Follow-Up",
  "Waiting for New Date",
] as const;

export function needsContact(queue: string): boolean {
  return (OUTREACH_QUEUES as readonly string[]).includes(queue);
}
