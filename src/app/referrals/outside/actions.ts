"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toStoredDate } from "@/lib/dates";
import { isValidEgyptianMobile, isValidPalestinianId } from "@/lib/identity-domain";
import { validateOutside } from "@/lib/outside-intake";
import { requireApplicationUser } from "@/lib/session";

/**
 * S02 and S03: a referral that arrives without a digitalised report.
 *
 * The identity rules are lighter here on purpose: a case coordinated offline
 * often arrives with a name and a phone and nothing else, and an agency booking
 * arrives with whatever the agency had. What is given must still be valid.
 */
export async function createOutsideReferral(formData: FormData) {
  const { supabase } = await requireApplicationUser({ returnPath: "/referrals/outside" });

  const field = (name: string) => String(formData.get(name) ?? "").trim();
  const name = field("name");
  const phone = field("phone") || null;
  const palestinianId = field("palestinianId") || null;

  if (name.length < 3) redirect("/referrals/outside?error=name");

  const parsed = validateOutside(
    {
      source: field("source"),
      queue: field("queue"),
      severity: field("severity"),
      historicalDate: field("historicalDate") || null,
      hospital: field("hospital") || null,
      appointmentDate: field("appointmentDate") || null,
    },
    new Date(),
  );
  if (!parsed.ok) {
    const first = Object.entries(parsed.errors)[0];
    redirect(`/referrals/outside?error=${encodeURIComponent(`${first[0]}:${first[1]}`)}`);
  }

  if (phone && !isValidEgyptianMobile(phone)) redirect("/referrals/outside?error=phone");
  if (palestinianId && !isValidPalestinianId(palestinianId)) {
    redirect("/referrals/outside?error=palestinianId");
  }

  const services = field("requestedServices")
    .split("\n")
    .map((service) => service.trim())
    .filter(Boolean);

  const { data, error } = await supabase.rpc("create_outside_referral", {
    p_source: parsed.value.source,
    p_patient_id: "",
    p_name: name,
    p_phone: phone,
    p_gender: field("gender") || null,
    p_date_of_birth: toStoredDate(field("dateOfBirth")),
    p_residence: field("residence") || null,
    p_building: field("building") || null,
    p_apartment: field("apartment") || null,
    p_palestinian_id: palestinianId,
    p_severity: parsed.value.severity,
    p_queue: parsed.value.queue,
    p_due_date: parsed.value.dueDate,
    p_hospital: parsed.value.hospital,
    p_appointment_date: parsed.value.appointmentDate,
    p_intake_snapshot: { note: field("note") || null, entered_by: "volunteer" },
    p_requested_services: services,
  });

  if (error || !data) {
    redirect(`/referrals/outside?error=${encodeURIComponent(error?.message ?? "failed")}`);
  }

  revalidatePath("/referrals/outside");
  revalidatePath("/");
  redirect(`/referrals/${data}?updated=1`);
}
