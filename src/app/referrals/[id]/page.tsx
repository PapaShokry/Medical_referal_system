import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type ReferralPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReferralPage({ params }: ReferralPageProps) {
  const { id } = await params;
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  if (!configured) {
    return (
      <main className="dashboard-page">
        <header className="page-heading">
          <div>
            <p className="eyebrow">Referral workspace</p>
            <h1>Referral unavailable</h1>
          </div>
          <Link className="secondary-button" href="/">Back to dashboard</Link>
        </header>
        <aside className="notice" role="status">
          Configure Supabase to open authorized Referral records.
        </aside>
      </main>
    );
  }

  const supabase = await createClient();
  const { data: referral } = await supabase
    .from("referrals")
    .select("id, queue, severity, due_at, intake_snapshot, created_at, updated_at, patients(id, patient_id, name)")
    .eq("id", id)
    .maybeSingle();

  if (!referral) notFound();

  const patientRow = Array.isArray(referral.patients)
    ? referral.patients[0]
    : referral.patients;

  return (
    <main className="dashboard-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Referral workspace</p>
          <h1>{patientRow?.name || "Unnamed patient"}</h1>
        </div>
        <Link className="secondary-button" href={`/patients?selectedPatientId=${patientRow?.id ?? ""}`}>
          Open patient profile
        </Link>
      </header>
      <section className="dashboard-panels">
        <article className="panel recent-panel">
          <div className="panel-heading"><h2>Referral details</h2></div>
          <dl className="referral-details">
            <div><dt>Patient ID</dt><dd>{patientRow?.patient_id ?? "-"}</dd></div>
            <div><dt>Queue</dt><dd>{referral.queue}</dd></div>
            <div><dt>Priority</dt><dd>{referral.severity}</dd></div>
            <div><dt>Due date</dt><dd>{referral.due_at ?? "Not set"}</dd></div>
          </dl>
        </article>
        <article className="panel analytics-panel">
          <div className="panel-heading"><h2>Intake snapshot</h2></div>
          <pre className="intake-snapshot">{JSON.stringify(referral.intake_snapshot, null, 2)}</pre>
        </article>
      </section>
    </main>
  );
}
