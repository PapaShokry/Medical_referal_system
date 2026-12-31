"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { classifyPatientMatch, createIntakeSnapshot } from "@/lib/patient-domain";
import { createClient } from "@/lib/supabase/server";

export async function createPatientReferral(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/patients?error=Sign-in required");
  }

  const patientId = String(formData.get("patientId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const gender = String(formData.get("gender") ?? "").trim() || null;
  const dateOfBirth = String(formData.get("dateOfBirth") ?? "").trim() || null;
  const residence = String(formData.get("residence") ?? "").trim() || null;
  const building = String(formData.get("building") ?? "").trim() || null;
  const apartment = String(formData.get("apartment") ?? "").trim() || null;
  const selectedPatientId = String(formData.get("selectedPatientId") ?? "").trim();
  const diagnosis = String(formData.get("diagnosis") ?? "").trim() || null;
  const severity = String(formData.get("severity") ?? "Routine");
  const requestedServices = String(formData.get("requestedServices") ?? "")
    .split("\n")
    .map((service) => service.trim())
    .filter(Boolean);

  if (!patientId) {
    redirect("/patients?error=A patient ID is required");
  }

  if (!["Emergency", "Urgent", "Routine"].includes(severity)) {
    redirect("/patients?error=Select a valid severity");
  }

  const { data: candidates, error: searchError } = await supabase
    .from("patients")
    .select("id, patient_id, name, phone")
    .or(
      `patient_id.ilike.%${patientId}%,name.ilike.%${name ?? ""}%,phone.ilike.%${phone ?? ""}%`,
    )
    .limit(20);

  if (searchError) {
    redirect(`/patients?error=${encodeURIComponent(searchError.message)}`);
  }

  const profiles = (candidates ?? []).map((candidate) => ({
    id: candidate.id,
    patientId: candidate.patient_id,
    name: candidate.name,
    phone: candidate.phone,
  }));

  const match = classifyPatientMatch(
    { patientId, name, phone },
    profiles,
    { allowCreate: true },
  );

  let selectedProfile = match.kind === "exact" ? match.patient : null;
  if (selectedPatientId && (match.kind === "candidate" || match.kind === "conflict")) {
    selectedProfile =
      profiles.find((profile) => profile.id === selectedPatientId) ?? null;
  }

  if (!selectedProfile && match.kind === "conflict") {
    redirect("/patients?error=Conflicting identity evidence requires review");
  }

  if (!selectedProfile && match.kind === "candidate") {
    redirect("/patients?error=Possible patient matches require manual selection");
  }

  const intakeSnapshot = createIntakeSnapshot({
    patientId,
    name,
    phone,
    diagnosis,
    requestedServices,
    gender,
    dateOfBirth,
    residence,
    building,
    apartment,
  });

  const { data: referralId, error: rpcError } = await supabase.rpc(
    "create_patient_referral",
    {
      p_existing_patient_id: selectedProfile?.id ?? null,
      p_patient_id: patientId,
      p_name: name,
      p_phone: phone,
      p_gender: gender,
      p_date_of_birth: dateOfBirth,
      p_residence: residence,
      p_building: building,
      p_apartment: apartment,
      p_severity: severity,
      p_intake_snapshot: intakeSnapshot,
      p_requested_services: requestedServices,
    },
  );

  if (rpcError || !referralId) {
    redirect(
      `/patients?error=${encodeURIComponent(rpcError?.message ?? "Referral creation failed")}`,
    );
  }

  revalidatePath("/patients");
  redirect(`/patients?created=${encodeURIComponent(String(referralId))}`);
}
