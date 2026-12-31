import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { applyReferralLifecycleAction } from "./actions";

type ReferralPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; updated?: string }>;
};

export default async function ReferralPage({
  params,
  searchParams,
}: ReferralPageProps) {
  const { id } = await params;
  const search = await searchParams;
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
    .select("id, queue, severity, due_at, intake_snapshot, created_at, updated_at, patients(id, patient_id, name), bookings(id, hospital, appointment_date, revision), requested_services(id, name, outcome, pending)")
    .eq("id", id)
    .maybeSingle();

  if (!referral) notFound();

  const { data: auditEvents } = await supabase
    .from("audit_events")
    .select("id, actor_id, action, previous_value, new_value, reason, created_at")
    .eq("entity_type", "referral")
    .eq("entity_id", id)
    .order("created_at", { ascending: false })
    .limit(20);

  const patientRow = Array.isArray(referral.patients)
    ? referral.patients[0]
    : referral.patients;
  const bookings = (referral.bookings ?? []) as Array<{
    id: string;
    hospital: string;
    appointment_date: string;
    revision: number;
  }>;
  const requestedServices = (referral.requested_services ?? []) as Array<{
    id: string;
    name: string;
    outcome: string | null;
    pending: boolean;
  }>;
  const cairoDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date()).replaceAll("/", "-");
  const latestRevision = bookings.reduce(
    (latest, booking) => Math.max(latest, booking.revision),
    0,
  );
  const earliestPendingBooking = [...bookings]
    .filter(
      (booking) =>
        booking.revision === latestRevision &&
        booking.appointment_date >= cairoDate,
    )
    .sort((left, right) => left.appointment_date.localeCompare(right.appointment_date))[0];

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
      {search.error && <aside className="notice" role="alert">{search.error}</aside>}
      {search.updated && <aside className="success" role="status">Referral updated.</aside>}

      <section className="dashboard-panels">
        <article className="panel recent-panel">
          <div className="panel-heading"><h2>Approved lifecycle actions</h2></div>
          <form action={applyReferralLifecycleAction.bind(null, id)} className="intake-form">
            <label>
              Action
              <select name="action" defaultValue="confirm_dispatch">
                <option value="confirm_dispatch">Confirm dispatch</option>
                <option value="commit_booking">Commit booking</option>
                <option value="postpone">Record postponement</option>
                <option value="close">Close referral</option>
                <option value="reopen">Request reopening</option>
              </select>
            </label>
            <label>Hospital<input name="hospital" /></label>
            <label>Appointment date<input name="appointment_date" type="date" /></label>
            <label>New postponement date<input name="new_date" type="date" /></label>
            <label>Closure or reopening reason<textarea name="reason" rows={3} /></label>
            <label>
              Reopening target queue
              <select name="target_queue" defaultValue="">
                <option value="">Select a queue</option>
                <option>Ready to Send</option>
                <option>Awaiting Booking</option>
                <option>Awaiting Patient Notification</option>
                <option>Appointment Reminders</option>
                <option>Follow-Up</option>
                <option>Waiting for New Date</option>
              </select>
            </label>
            <label>New due date<input name="due_date" type="date" /></label>
            <button type="submit">Apply action</button>
          </form>
        </article>

        <article className="panel analytics-panel">
          <div className="panel-heading"><h2>Bookings and requested services</h2></div>
          <h3>Bookings</h3>
          {bookings.length ? (
            <div className="patient-list">
              {bookings.map((booking) => (
                <div className="patient-row" key={booking.id}>
                  <strong>{booking.hospital}</strong>
                  <span>{booking.appointment_date} (revision {booking.revision})</span>
                  {earliestPendingBooking?.id === booking.id && (
                    <span className="status-ready">Earliest pending booking</span>
                  )}
                </div>
              ))}
            </div>
          ) : <p className="muted">No bookings recorded.</p>}
          <h3>Requested services</h3>
          {requestedServices.length ? (
            <div className="patient-list">
              {requestedServices.map((service) => (
                <div className="patient-row" key={service.id}>
                  <strong>{service.name}</strong>
                  <span>{service.pending ? "Pending" : service.outcome || "Completed"}</span>
                </div>
              ))}
            </div>
          ) : <p className="muted">No requested services recorded.</p>}
        </article>
      </section>

      <section className="panel" style={{ margin: "0 28px 48px", padding: "18px" }}>
        <div className="panel-heading"><h2>Referral audit history</h2></div>
        {(auditEvents ?? []).length ? (
          <div className="patient-list">
            {(auditEvents ?? []).map((event) => (
              <div className="patient-row" key={event.id}>
                <strong>{event.action}</strong>
                <span>{new Date(event.created_at).toLocaleString()}</span>
                {event.reason && <span>{event.reason}</span>}
                {event.previous_value != null && (
                  <span>Before: {JSON.stringify(event.previous_value)}</span>
                )}
                {event.new_value != null && (
                  <span>After: {JSON.stringify(event.new_value)}</span>
                )}
              </div>
            ))}
          </div>
        ) : <p className="muted">No audit events recorded.</p>}
      </section>
    </main>
  );
}
