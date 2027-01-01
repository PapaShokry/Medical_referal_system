"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireApplicationUser } from "@/lib/session";
import { SERVICE_OUTCOMES } from "@/lib/services";

/**
 * Per-service verification (AT-10).
 *
 * A referral can carry several services and each is verified on its own: one can
 * be completed while another is still pending, and the record has to say which
 * is which rather than collapsing them into one status.
 */

export async function recordServiceOutcome(referralId: string, formData: FormData) {
  const { supabase } = await requireApplicationUser({ returnPath: `/referrals/${referralId}` });

  const serviceId = String(formData.get("serviceId") ?? "").trim();
  const outcome = String(formData.get("outcome") ?? "").trim();
  if (!serviceId) redirect(`/referrals/${referralId}?error=service:missing`);
  if (!(SERVICE_OUTCOMES as readonly string[]).includes(outcome)) {
    redirect(`/referrals/${referralId}?error=service:outcome`);
  }

  const pending = outcome === "Pending";

  const { data, error } = await supabase
    .from("requested_services")
    .update({ outcome, pending })
    .eq("id", serviceId)
    .eq("referral_id", referralId)
    .select("id")
    .maybeSingle();

  if (error) redirect(`/referrals/${referralId}?error=${encodeURIComponent(error.message)}`);
  // An update the database refuses matches no row and returns no error.
  if (!data) redirect(`/referrals/${referralId}?error=service:refused`);

  revalidatePath(`/referrals/${referralId}`);
  redirect(`/referrals/${referralId}?updated=1`);
}
