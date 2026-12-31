"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function applyReferralLifecycleAction(
  referralId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/referrals/${referralId}?error=Sign-in required`);
  }

  const { data: appUser } = await supabase
    .from("application_users")
    .select("role, active")
    .eq("id", user.id)
    .maybeSingle();
  if (appUser?.role !== "volunteer" && appUser?.role !== "system_lead") {
    redirect(`/referrals/${referralId}?error=Active application role required`);
  }
  if (!appUser?.active) {
    redirect(`/referrals/${referralId}?error=Active application role required`);
  }

  const action = String(formData.get("action") ?? "");
  const details: Record<string, string> = {};

  for (const field of [
    "hospital",
    "appointment_date",
    "new_date",
    "reason",
    "target_queue",
    "due_date",
  ]) {
    const value = String(formData.get(field) ?? "").trim();
    if (value) details[field] = value;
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
