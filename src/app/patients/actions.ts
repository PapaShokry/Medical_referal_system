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

  let patient = selectedProfile ? { id: selectedProfile.id } : null;

  if (!patient) {
    const { data: createdPatient, error: patientError } = await supabase
      .from("patients")
      .insert({
        patient_id: patientId,
        name,
        phone,
        gender,
        date_of_birth: dateOfBirth,
        residence,
        building,
        apartment,
      })
      .select("id")
      .single();

    if (patientError || !createdPatient) {
      redirect(
        `/patients?error=${encodeURIComponent(patientError?.message ?? "Patient creation failed")}`,
      );
    }

    patient = createdPatient;

    const { error: auditError } = await supabase.from("audit_events").insert({
      actor_id: user.id,
      entity_type: "patient",
      entity_id: createdPatient.id,
      action: "patient_created",
      previous_value: null,
      new_value: { patient_id: patientId, name, phone },
    });
    if (auditError) {
      redirect(
        `/patients?error=${encodeURIComponent(`Audit record failed: ${auditError.message}`)}`,
      );
    }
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

  const { data: referral, error: referralError } = await supabase
    .from("referrals")
    .insert({
      patient_id: patient.id,
      queue: "Ready to Send",
      severity,
      intake_snapshot: intakeSnapshot,
    })
    .select("id")
    .single();

  if (referralError || !referral) {
    redirect(
      `/patients?error=${encodeURIComponent(referralError?.message ?? "Referral creation failed")}`,
    );
  }

  if (requestedServices.length > 0) {
    const { error: servicesError } = await supabase
      .from("requested_services")
      .insert(
        requestedServices.map((service) => ({
          referral_id: referral.id,
          name: service,
          pending: true,
        })),
      );

    if (servicesError) {
      redirect(
        `/patients?error=${encodeURIComponent(servicesError.message)}`,
      );
    }
  }

  const { error: referralAuditError } = await supabase.from("audit_events").insert({
    actor_id: user.id,
    entity_type: "referral",
    entity_id: referral.id,
    action: "referral_created",
    previous_value: null,
    new_value: { patient_id: patient.id, severity, intake_snapshot: intakeSnapshot },
  });
  if (referralAuditError) {
    redirect(
      `/patients?error=${encodeURIComponent(`Audit record failed: ${referralAuditError.message}`)}`,
    );
  }

  revalidatePath("/patients");
  redirect(`/patients?created=${encodeURIComponent(referral.id)}`);
}
