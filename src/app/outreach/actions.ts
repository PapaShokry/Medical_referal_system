"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateAttempt } from "@/lib/contact-attempt";
import { leaseStatus } from "@/lib/outreach";
import { requireApplicationUser } from "@/lib/session";

/** Takes the five-minute lease on a patient, or says who holds it. */
export async function startContact(formData: FormData) {
  const referralId = String(formData.get("referralId") ?? "").trim();
  const patientId = String(formData.get("patientId") ?? "").trim();
  if (!referralId || !patientId) redirect("/outreach?error=missing");

  const { supabase, user } = await requireApplicationUser({ returnPath: "/outreach" });

  const { data: lock } = await supabase
    .from("contact_locks")
    .select("owner_id, started_at, application_users(display_name)")
    .eq("patient_id", patientId)
    .maybeSingle();

  const ownerName =
    (lock?.application_users as { display_name?: string } | null)?.display_name ?? "—";
  const status = leaseStatus(
    lock ? { ownerId: lock.owner_id as string, ownerName, startedAt: lock.started_at as string } : null,
    user.id,
    new Date(),
  );

  if (!status.available) {
    redirect(
      `/outreach?error=${encodeURIComponent(`contact-locked:${status.heldBy}`)}`,
    );
  }

  const { error } = await supabase.from("contact_locks").upsert(
    {
      patient_id: patientId,
      referral_id: referralId,
      owner_id: user.id,
      started_at: new Date().toISOString(),
    },
    { onConflict: "patient_id" },
  );

  if (error) redirect(`/outreach?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/outreach");
  redirect(`/outreach?contact=${referralId}`);
}

/** Records one attempt. Several channels in a day are several rows, one day. */
export async function logContactAttempt(formData: FormData) {
  const referralId = String(formData.get("referralId") ?? "").trim();
  const patientId = String(formData.get("patientId") ?? "").trim();
  const { supabase, user } = await requireApplicationUser({ returnPath: "/outreach" });

  const parsed = validateAttempt(
    {
      referralId,
      patientId,
      channel: String(formData.get("channel") ?? ""),
      outcome: String(formData.get("outcome") ?? ""),
      details: String(formData.get("details") ?? ""),
      retryDate: String(formData.get("retryDate") ?? ""),
      confirmerName: String(formData.get("confirmerName") ?? ""),
      confirmerRelationship: String(formData.get("confirmerRelationship") ?? ""),
    },
    new Date(),
  );

  if (!parsed.ok) {
    const first = Object.values(parsed.errors)[0] ?? "invalid";
    redirect(`/outreach?error=${encodeURIComponent(`attempt:${first}`)}`);
  }

  const { data: lock } = await supabase
    .from("contact_locks")
    .select("owner_id, started_at")
    .eq("patient_id", patientId)
    .maybeSingle();

  const status = leaseStatus(
    lock ? { ownerId: lock.owner_id as string, ownerName: "", startedAt: lock.started_at as string } : null,
    user.id,
    new Date(),
  );
  if (!status.available) {
    redirect("/outreach?error=contact-locked");
  }

  const { error } = await supabase.from("contact_attempts").insert({
    patient_id: parsed.value.patientId,
    referral_id: parsed.value.referralId,
    channel: parsed.value.channel,
    outcome: parsed.value.outcome,
    details: parsed.value.details,
    retry_date: parsed.value.retryDate,
    confirmer_name: parsed.value.confirmerName,
    confirmer_relationship: parsed.value.confirmerRelationship,
    actor_id: user.id,
  });

  if (error) redirect(`/outreach?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/outreach");
  redirect("/outreach?logged=1");
}
