"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateFollowUp } from "@/lib/follow-up";
import { requireApplicationUser } from "@/lib/session";

/** S17: record the post-care survey and move the next check to the date it sets. */
export async function recordFollowUpCheck(referralId: string, formData: FormData) {
  const { supabase, user } = await requireApplicationUser({
    returnPath: `/referrals/${referralId}`,
  });

  const parsed = validateFollowUp({
    healthStatus: String(formData.get("healthStatus") ?? ""),
    needsMoreCare: formData.get("needsMoreCare") === "on",
    nextFollowupDate: String(formData.get("nextFollowupDate") ?? "") || null,
    complaints: String(formData.get("complaints") ?? "") || null,
    notes: String(formData.get("notes") ?? "") || null,
  });

  if (!parsed.ok) {
    redirect(`/referrals/${referralId}?error=followup:${parsed.error}`);
  }

  const { error } = await supabase.from("follow_up_checks").insert({
    referral_id: referralId,
    health_status: parsed.value.healthStatus,
    needs_more_care: parsed.value.needsMoreCare,
    next_followup_date: parsed.value.nextFollowupDate,
    complaints: parsed.value.complaints,
    notes: parsed.value.notes,
    actor_id: user.id,
  });

  if (error) redirect(`/referrals/${referralId}?error=${encodeURIComponent(error.message)}`);

  // The survey is what sets the next date, so the referral follows it.
  if (parsed.value.nextFollowupDate) {
    const { error: stageError } = await supabase.rpc("apply_referral_stage_action", {
      p_referral_id: referralId,
      p_action: "follow_up_check",
      p_details: { next_followup_date: parsed.value.nextFollowupDate },
    });
    if (stageError) {
      redirect(`/referrals/${referralId}?error=${encodeURIComponent(stageError.message)}`);
    }
  }

  revalidatePath(`/referrals/${referralId}`);
  redirect(`/referrals/${referralId}?updated=1`);
}
