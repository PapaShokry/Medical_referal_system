/**
 * The one thing a volunteer can change about their own account: the name other
 * volunteers see. Role and password are set by a System Lead, because accounts
 * are provisioned and there is no self-service reset.
 */

const MAX_NAME = 60;
const MIN_NAME = 2;

export function validateDisplayName(
  input: string | null | undefined,
): { ok: true; value: string } | { ok: false; error: "empty" | "too-short" | "too-long" | "not-a-name" } {
  const value = (input ?? "").replace(/\s+/g, " ").trim();
  if (!value) return { ok: false, error: "empty" };
  // Control characters would let a name break the layout it is printed in.
  if (/[\u0000-\u001F\u007F]/.test(input ?? "")) return { ok: false, error: "not-a-name" };
  if (value.length < MIN_NAME) return { ok: false, error: "too-short" };
  if (value.length > MAX_NAME) return { ok: false, error: "too-long" };
  if (!/\p{L}/u.test(value)) return { ok: false, error: "not-a-name" };
  return { ok: true, value };
}

/** The role as the interface shows it; the stored value never changes. */
export function roleLabelKey(role: string): string {
  return role === "system_lead" ? "settings.roleLead" : "settings.roleVolunteer";
}
