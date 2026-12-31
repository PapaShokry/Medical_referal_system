import Link from "next/link";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";

const SUMMARY_ICONS: Record<string, ReactNode> = {
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <path d="M16.5 11.2a2.6 2.6 0 1 0 0-5.2" />
      <path d="M17 14.4c2.2.5 3.7 2.3 3.7 4.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.6v4.8l3.2 1.9" />
    </>
  ),
  chart: (
    <>
      <path d="M4 19.5h16" />
      <path d="M7.5 19.5v-6" />
      <path d="M12 19.5V8" />
      <path d="M16.5 19.5v-4" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.8 3.8 19h16.4L12 4.8Z" />
      <path d="M12 10v4" />
      <path d="M12 16.6h.01" />
    </>
  ),
};

function SummaryIcon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {SUMMARY_ICONS[name] ?? SUMMARY_ICONS.chart}
    </svg>
  );
}

type HomeProps = {
  searchParams: Promise<{ query?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let totals = { patients: 0, referrals: 0, pending: 0, urgent: 0, completed: 0 };
  let recentReferrals: Array<{
    id: string;
    queue: string;
    severity: string;
    created_at: string;
    patients: {
      id: string;
      patient_id: string;
      name: string | null;
      gender: string | null;
      date_of_birth: string | null;
    } | null;
    bookings: Array<{ hospital: string }> ;
  }> = [];

  if (configured) {
    const supabase = await createClient();
    const [patients, referrals, pending, urgent, completed, recent] = await Promise.all([
      supabase.from("patients").select("id", { count: "exact", head: true }),
      supabase.from("referrals").select("id", { count: "exact", head: true }),
      supabase.from("referrals").select("id", { count: "exact", head: true }).in("queue", [
        "Awaiting Patient Notification",
        "Appointment Reminders",
        "Follow-Up",
      ]),
      supabase.from("referrals").select("id", { count: "exact", head: true }).in("severity", ["Emergency", "Urgent"]),
      supabase.from("referrals").select("id", { count: "exact", head: true }).eq("queue", "Closed"),
      supabase
        .from("referrals")
        .select("id, queue, severity, created_at, patients(id, patient_id, name, gender, date_of_birth), bookings(hospital)")
        .order("updated_at", { ascending: false })
        .limit(6),
    ]);

    totals = {
      patients: patients.count ?? 0,
      referrals: referrals.count ?? 0,
      pending: pending.count ?? 0,
      urgent: urgent.count ?? 0,
      completed: completed.count ?? 0,
    };
    recentReferrals = (recent.data ?? []).map((referral) => {
      const patientRow = Array.isArray(referral.patients)
        ? referral.patients[0]
        : referral.patients;
      return {
        id: referral.id,
        queue: referral.queue,
        severity: referral.severity,
        created_at: referral.created_at,
        patients: patientRow
          ? {
              id: patientRow.id,
              patient_id: patientRow.patient_id,
              name: patientRow.name,
              gender: patientRow.gender,
              date_of_birth: patientRow.date_of_birth,
            }
          : null,
        bookings: (referral.bookings ?? []) as Array<{ hospital: string }>,
      };
    });
  }

  const filteredReferrals = params.query?.trim()
    ? recentReferrals.filter((referral) =>
        [referral.patients?.name, referral.patients?.patient_id, referral.id]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(params.query!.trim().toLowerCase())),
      )
    : recentReferrals;

  const cards = [
    { label: "Total Patients", value: totals.patients, icon: "users" },
    { label: "Total Referrals", value: totals.referrals, icon: "file" },
    { label: "Pending Follow-ups", value: totals.pending, icon: "clock" },
    { label: "Urgent Cases", value: totals.urgent, icon: "alert" },
  ];
  const completedPercent =
    totals.referrals > 0
      ? Math.round((totals.completed / totals.referrals) * 100)
      : 0;

  return (
    <main className="dashboard-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Healthcare operations</p>
          <h1>Dashboard</h1>
        </div>
        <Link className="primary-button" href="/patients"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg> New Referral</Link>
      </header>

      {!configured && (
        <aside className="notice" role="status">
          Prototype mode: summary values are unavailable until Supabase is configured.
        </aside>
      )}

      <section className="summary-grid" aria-label="Operational summary">
        {cards.map((card) => (
          <article className="summary-card" key={card.label}>
            <div className={`summary-icon ${card.icon}`} aria-hidden="true">
              <SummaryIcon name={card.icon} />
            </div>
            <div>
              <span className="summary-label">{card.label}</span>
              <strong className="summary-value">{card.value}</strong>
            </div>
          </article>
        ))}
      </section>

      <section className="dashboard-panels">
        <article className="panel recent-panel">
          <div className="panel-heading">
            <h2>Recent Patient Referrals</h2>
            <Link href="/?view=referrals">View all</Link>
          </div>
          <div className="recent-list">
            {filteredReferrals.map((referral) => {
              const patient = referral.patients;
              const name = patient?.name || "Unnamed patient";
              return (
                <div className="recent-row" key={referral.id}>
                  <span className="person-avatar">{name.charAt(0).toUpperCase()}</span>
                  <div className="recent-identity">
                    <Link href={`/patients?selectedPatientId=${patient?.id ?? ""}`}>{name}</Link>
                    <span>{patient?.patient_id ?? "Patient ID unavailable"}</span>
                    <Link href={`/referrals/${referral.id}`}>Open referral</Link>
                  </div>
                  <span className={`status-badge status-${referral.queue.toLowerCase().replaceAll(" ", "-")}`}>
                    {referral.queue}
                  </span>
                </div>
              );
            })}
            {filteredReferrals.length === 0 && (
              <p className="empty-state">
                No referrals yet. A referral appears here once a patient&apos;s report is entered.
              </p>
            )}
          </div>
        </article>

        <article className="panel analytics-panel">
          <div className="panel-heading">
            <h2>Referral Statistics</h2>
            <button type="button" className="period-button">Monthly</button>
          </div>
          <div className="analytics-content">
            <div
              className="donut"
              role="img"
              aria-label={`${totals.referrals} total referrals`}
              style={{
                background:
                  totals.referrals === 0
                    ? "var(--line)"
                    : `conic-gradient(var(--blue) 0 ${completedPercent}%, var(--red-700) ${completedPercent}% 100%)`,
              }}
            >
              <div>
                <strong>{totals.referrals}</strong>
                <span>Total</span>
              </div>
            </div>
            <div className="analytics-legend">
              <span><i className="legend-blue" />Completed <strong>{totals.completed}</strong></span>
              <span><i className="legend-red" />Pending <strong>{totals.pending}</strong></span>
            </div>
          </div>
        </article>
      </section>

      <section className="panel referral-table-panel">
        <div className="panel-heading table-heading">
          <div>
            <h2>All Referrals</h2>
            <p>Authorized referral coordination records</p>
          </div>
          <div className="table-controls">
            <Link href="/agency" className="secondary-button">Export</Link>
            <Link href="/patients" className="primary-button"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg> New Referral</Link>
          </div>
        </div>
        <form className="table-toolbar" method="get">
          <label>
            <span className="sr-only">Search referrals</span>
            <input name="query" defaultValue={params.query ?? ""} placeholder="Search referral or patient..." />
          </label>
          <button type="submit">Search</button>
        </form>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th><input type="checkbox" aria-label="Select all referrals" /></th>
                <th>Patient</th>
                <th>Patient ID</th>
                <th>Age / Gender</th>
                <th>Condition</th>
                <th>Destination</th>
                <th>Referral Date</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReferrals.map((referral) => {
                const patient = referral.patients;
                const name = patient?.name || "Unnamed patient";
                return (
                  <tr key={referral.id}>
                    <td><input type="checkbox" aria-label={`Select referral ${referral.id}`} /></td>
                    <td>
                      <div className="table-patient">
                        <span className="person-avatar">{name.charAt(0).toUpperCase()}</span>
                        <Link href={`/patients?selectedPatientId=${patient?.id ?? ""}`}>{name}</Link>
                      </div>
                    </td>
                    <td>{patient?.patient_id ?? "-"}</td>
                    <td>
                      {patient?.date_of_birth
                        ? `${Math.max(0, new Date().getFullYear() - new Date(patient.date_of_birth).getFullYear())} / ${patient.gender ?? "Not specified"}`
                        : patient?.gender ?? "Not specified"}
                    </td>
                    <td>Intake snapshot</td>
                    <td>{referral.bookings[0]?.hospital ?? "Not specified"}</td>
                    <td>{new Date(referral.created_at).toLocaleDateString()}</td>
                    <td><span className="status-badge">{referral.queue}</span></td>
                    <td><span className={`priority priority-${referral.severity.toLowerCase()}`}>{referral.severity}</span></td>
                    <td><Link href={`/referrals/${referral.id}`}>Open referral</Link></td>
                  </tr>
                );
              })}
              {filteredReferrals.length === 0 && (
                <tr>
                  <td colSpan={10}>
                    <p className="empty-state">No referral records match this view.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
