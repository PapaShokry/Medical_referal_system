"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  classifyPatientMatch,
  createIntakeSnapshot,
  patientSearchFilter,
} from "@/lib/patient-domain";
import { isReferralSeverity } from "@/lib/referral-domain";
import { validateIdentity } from "@/lib/identity-domain";
import { cairoToday } from "@/lib/identity-domain";
import { requireApplicationUser } from "@/lib/session";

export async function createPatientReferral(formData: FormData) {
  const { supabase } = await requireApplicationUser({ returnPath: "/patients" });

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

  if (!isReferralSeverity(severity)) {
    redirect("/patients?error=Select a valid severity");
  }

  const palestinianId = String(formData.get("palestinianId") ?? "").trim() || null;
  const secondaryPhone = String(formData.get("secondaryPhone") ?? "").trim();
  const beneficiaryType = String(formData.get("beneficiaryType") ?? "").trim();
  const age = String(formData.get("age") ?? "").trim();
  const sex = gender ?? "";

  // The same rules the registration form applied, in one place: nine digits with
  // a Luhn check, an Egyptian mobile, a real date of birth that is not in the
  // future on the Cairo calendar, a four-word Arabic name, and the form's own
  // lists for the residence centre, the beneficiary type and sex.
  const identity = validateIdentity(
    {
      fullName: name ?? "",
      palestinianId: palestinianId ?? "",
      primaryPhone: phone ?? "",
      secondaryPhone,
      dateOfBirth: dateOfBirth ?? "",
      beneficiaryType,
      sex,
      residenceCenter: residence ?? "",
      buildingNumber: building ?? "",
      apartmentNumber: apartment ?? "",
      age,
    },
    cairoToday(),
  );

  if (!identity.ok) {
    const first = Object.keys(identity.errors)[0] ?? "identity";
    redirect(`/patients?error=${encodeURIComponent(`identity:${first}`)}`);
  }

  const { data: candidates, error: searchError } = await supabase
    .from("patients")
    .select("id, patient_id, name, phone")
    .or(patientSearchFilter({ patientId, name, phone }))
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
  if (selectedPatientId && match.kind === "candidate") {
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
      p_name: identity.value.fullName,
      p_phone: identity.value.primaryPhone,
      p_gender: identity.value.sex,
      p_date_of_birth: dateOfBirth,
      p_residence: identity.value.residenceCenter,
      p_building: identity.value.buildingNumber,
      p_apartment: identity.value.apartmentNumber,
      p_severity: severity,
      p_intake_snapshot: intakeSnapshot,
      p_requested_services: requestedServices,
      p_palestinian_id: identity.value.palestinianId,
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
