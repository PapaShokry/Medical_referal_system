import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createPatientReferral } from "./actions";

type PatientsPageProps = {
  searchParams: Promise<{
    query?: string;
    error?: string;
    created?: string;
    selectedPatientId?: string;
    patientId?: string;
    name?: string;
    phone?: string;
    gender?: string;
    residence?: string;
    building?: string;
    apartment?: string;
  }>;
};

export default async function PatientsPage({ searchParams }: PatientsPageProps) {
  const params = await searchParams;
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let patients:
    | Array<{
        id: string;
        patient_id: string;
        name: string | null;
        phone: string | null;
        referrals: Array<{ id: string; queue: string }>;
      }>
    | null = null;

  if (configured) {
    const supabase = await createClient();
    let query = supabase
      .from("patients")
      .select("id, patient_id, name, phone, referrals(id, queue)")
      .order("updated_at", { ascending: false })
      .limit(50);

    if (params.query?.trim()) {
      const search = params.query.trim();
      query = query.or(
        `patient_id.ilike.%${search}%,name.ilike.%${search}%,phone.ilike.%${search}%`,
      );
    }

    const { data } = await query;
    patients = data;
  }

  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">ERC Referral Coordination</p>
          <h1>Patient intake</h1>
        </div>
        <Link className="topbar-link" href="/">Work queues</Link>
      </header>

      {!configured && (
        <aside className="notice" role="status">
          Supabase is not configured. Patient intake cannot use the database until
          the environment and migration are available.
        </aside>
      )}

      {params.error && (
        <aside className="notice" role="alert">{params.error}</aside>
      )}

      {params.created && (
        <aside className="success" role="status">
          Referral created: {params.created}
        </aside>
      )}

      <section className="intake-grid">
        <article className="panel">
          <h2>Create patient and referral</h2>
          <form action={createPatientReferral} className="intake-form">
            <input
              type="hidden"
              name="selectedPatientId"
              value={params.selectedPatientId ?? ""}
            />
            <label>
              Patient ID *
              <input name="patientId" required maxLength={100} defaultValue={params.patientId ?? ""} />
            </label>
            <label>
              Name
              <input name="name" maxLength={200} defaultValue={params.name ?? ""} />
            </label>
            <label>
              Phone
              <input name="phone" maxLength={50} defaultValue={params.phone ?? ""} />
            </label>
            <label>
              Gender
              <input name="gender" maxLength={50} defaultValue={params.gender ?? ""} />
            </label>
            <label>
              Date of birth
              <input name="dateOfBirth" type="date" />
            </label>
            <label>
              Residence
              <input name="residence" maxLength={200} defaultValue={params.residence ?? ""} />
            </label>
            <label>
              Building
              <input name="building" maxLength={100} defaultValue={params.building ?? ""} />
            </label>
            <label>
              Apartment
              <input name="apartment" maxLength={100} defaultValue={params.apartment ?? ""} />
            </label>
            <label>
              Severity
              <select name="severity" defaultValue="Routine">
                <option>Emergency</option>
                <option>Urgent</option>
                <option>Routine</option>
              </select>
            </label>
            <label>
              Diagnosis or report content
              <textarea name="diagnosis" rows={4} />
            </label>
            <label>
              Requested services (one per line)
              <textarea name="requestedServices" rows={4} />
            </label>
            <button type="submit" disabled={!configured}>Create referral</button>
          </form>
        </article>

        <article className="panel">
          <h2>Find a patient</h2>
          <form method="get" className="search-form">
            <label>
              Patient ID, name, or phone
              <input name="query" defaultValue={params.query ?? ""} />
            </label>
            <button type="submit" disabled={!configured}>Search</button>
          </form>

          {configured && (
            <div className="patient-list">
              {(patients ?? []).map((patient) => (
                <article key={patient.id} className="patient-row">
                  <strong>{patient.name || "Unnamed patient"}</strong>
                  <span>{patient.patient_id}</span>
                  {patient.phone && <span>{patient.phone}</span>}
                  <span>
                    {patient.referrals.length} referral
                    {patient.referrals.length === 1 ? "" : "s"}
                  </span>
                  <form method="get">
                    <input type="hidden" name="selectedPatientId" value={patient.id} />
                    <input type="hidden" name="patientId" value={patient.patient_id} />
                    <input type="hidden" name="name" value={patient.name ?? ""} />
                    <input type="hidden" name="phone" value={patient.phone ?? ""} />
                    <button type="submit">Prefill intake</button>
                  </form>
                </article>
              ))}
              {patients?.length === 0 && <p>No matching patients.</p>}
            </div>
          )}
        </article>
      </section>
    </main>
  );
}
