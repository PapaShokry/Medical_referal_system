"use server";

import { toStoredDate } from "@/lib/dates";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireApplicationUser } from "@/lib/session";

export async function applyReferralLifecycleAction(
  referralId: string,
  formData: FormData,
) {
  const { supabase } = await requireApplicationUser({
    returnPath: `/referrals/${referralId}`,
  });

  const action = String(formData.get("action") ?? "");
  const details: Record<string, string> = {};
  const DATE_FIELDS = new Set(["appointment_date", "new_date", "due_date"]);

  for (const field of [
    "hospital",
    "appointment_date",
    "new_date",
    "reason",
    "target_queue",
    "due_date",
  ]) {
    const value = String(formData.get(field) ?? "").trim();
    if (!value) continue;
    details[field] = DATE_FIELDS.has(field) ? (toStoredDate(value) ?? value) : value;
  }

  const { error } = await supabase.rpc("apply_referral_lifecycle_action", {
    p_referral_id: referralId,
    p_action: action,
    p_details: details,
  });

  if (error) {
    redirect(
      `/referrals/${referralId}?error=${encodeURIComponent(error.message)}`,
    );
  }

  revalidatePath(`/referrals/${referralId}`);
  revalidatePath("/");
  redirect(`/referrals/${referralId}?updated=1`);
}
