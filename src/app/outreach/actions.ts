"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { leaseStatus } from "@/lib/outreach";

export type LogResult = { ok: true } | { ok: false; reason: "signin" | "locked" | "invalid" | "failed"; detail?: string };

/**
 * Logs a contact attempt. The five-minute lease is checked here, against the
 * database, so two volunteers cannot both log the same patient: whoever holds
 * the lock owns the next five minutes.
 */
export async function logContactAttempt(formData: FormData): Promise<LogResult> {
  const patientId = String(formData.get("patient_id") ?? "");
  const referralId = String(formData.get("referral_id") ?? "");
  const channel = String(formData.get("channel") ?? "Phone");
  const outcome = String(formData.get("outcome") ?? "").trim();
  const details = String(formData.get("details") ?? "").trim();
  const retryDate = String(formData.get("retry_date") ?? "").trim();

  if (!patientId || !referralId || !outcome) return { ok: false, reason: "invalid" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "signin" };

  const { data: lock } = await supabase
    .from("contact_locks")
    .select("patient_id, owner_id, referral_id, started_at")
    .eq("patient_id", patientId)
    .maybeSingle();

  if (lock) {
    const { data: owner } = await supabase
      .from("application_users")
      .select("display_name")
      .eq("id", lock.owner_id)
      .maybeSingle();
    const status = leaseStatus(
      {
        ownerId: lock.owner_id,
        ownerName: owner?.display_name ?? "",
        startedAt: lock.started_at,
      },
      user.id,
      new Date(),
    );
    if (!status.available) {
      return { ok: false, reason: "locked", detail: `${status.heldBy}|${status.minutesLeft}` };
    }
  }

  const { error: lockError } = await supabase.from("contact_locks").upsert(
    {
      patient_id: patientId,
      owner_id: user.id,
      referral_id: referralId,
      started_at: new Date().toISOString(),
    },
    { onConflict: "patient_id" },
  );
  if (lockError) return { ok: false, reason: "failed", detail: lockError.message };

  const { error } = await supabase.from("contact_attempts").insert({
    patient_id: patientId,
    referral_id: referralId,
    channel,
    outcome,
    details: details || null,
    retry_date: retryDate || null,
    actor_id: user.id,
  });
  if (error) return { ok: false, reason: "failed", detail: error.message };

  revalidatePath("/outreach");
  return { ok: true };
}
