"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function decideReferralReview(
  reviewId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/reviews?error=Sign-in required");
  }
  const { data: appUser } = await supabase
    .from("application_users")
    .select("role, active")
    .eq("id", user.id)
    .maybeSingle();
  if (appUser?.role !== "system_lead" || !appUser.active) {
    redirect("/reviews?error=System Lead authorization required");
  }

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
