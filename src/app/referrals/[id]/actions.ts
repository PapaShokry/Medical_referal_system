"use server";

import { toStoredDate } from "@/lib/dates";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireApplicationUser } from "@/lib/session";
import { usesStageFunction, type LifecycleAction } from "@/lib/lifecycle";

export async function applyReferralLifecycleAction(
  referralId: string,
  formData: FormData,
) {
  const { supabase } = await requireApplicationUser({
    returnPath: `/referrals/${referralId}`,
  });

  const action = String(formData.get("action") ?? "") as LifecycleAction;
  const details: Record<string, string> = {};
  const DATE_FIELDS = new Set([
    "appointment_date",
    "new_date",
    "due_date",
    "next_followup_date",
  ]);

  for (const field of [
    "hospital",
    "appointment_date",
    "new_date",
    "reason",
    "target_queue",
    "due_date",
    "confirmer_name",
    "confirmer_relationship",
    "next_followup_date",
    "details",
  ]) {
    const value = String(formData.get(field) ?? "").trim();
    if (!value) continue;
    details[field] = DATE_FIELDS.has(field) ? (toStoredDate(value) ?? value) : value;
  }

  // The action itself decides which function runs it: the five original
  // transitions keep their own, the eight stage transitions have their own.
  // The version the page was rendered with: if the row has moved on, the
  // database refuses rather than overwriting somebody else's work.
  const expectedVersion = Number(formData.get("expectedVersion") ?? "");
  const stage = usesStageFunction(action);
  const { error } = await supabase.rpc(
    stage ? "apply_referral_stage_action" : "apply_referral_lifecycle_action",
    {
      p_referral_id: referralId,
      p_action: action,
      p_details: details,
      p_expected_version: Number.isFinite(expectedVersion) ? expectedVersion : null,
    },
  );

  if (error) {
    redirect(
      `/referrals/${referralId}?error=${encodeURIComponent(error.message)}`,
    );
  }

  revalidatePath(`/referrals/${referralId}`);
  revalidatePath("/");
  redirect(`/referrals/${referralId}?updated=1`);
}
