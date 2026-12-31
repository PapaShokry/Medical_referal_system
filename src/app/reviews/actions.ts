"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireApplicationUser } from "@/lib/session";

export async function decideReferralReview(
  reviewId: string,
  formData: FormData,
) {
  const { supabase } = await requireApplicationUser({
    returnPath: "/reviews",
    allowedRoles: ["system_lead"],
  });

  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  const { error } = await supabase.rpc("decide_referral_review", {
    p_review_id: reviewId,
    p_decision: decision,
    p_reason: reason || null,
  });

  if (error) {
    redirect(`/reviews?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/reviews");
  revalidatePath("/");
  redirect("/reviews?updated=1");
}
