import { DateField } from "@/components/date-field";
import { allowedActions } from "@/lib/lifecycle";
import { uploadReportScan } from "./scan-actions";
import { recordServiceOutcome } from "./service-actions";
import { SERVICE_OUTCOMES } from "@/lib/services";
import { HEALTH_STATUSES } from "@/lib/follow-up";
import { recordFollowUpCheck } from "./follow-up-actions";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, formatDate, resolveLocale, translator } from "@/lib/i18n";
import { describeChange, snapshotLines } from "@/lib/snapshot-view";
import { applyReferralLifecycleAction } from "./actions";

/**
 * The database refuses a transition with a short English sentence. These are the
 * ones a volunteer can actually meet; anything else still shows as it came, so a
 * new refusal is visible rather than silent.
 */
const ACTION_ERRORS: Record<string, string> = {
  "A written reason is required to move a referral": "referral.error.needsReason",
  "The name of the person who confirmed is required": "referral.error.needsConfirmer",
  "A next follow-up date is required after attendance": "referral.error.needsFollowUp",
  "A reason is required when the patient did not attend": "referral.error.needsMissReason",
  "A hospital and a new date are required": "referral.error.needsNewBooking",
  "A missed appointment goes to Follow-Up or Waiting for New Date": "referral.error.badMissTarget",
  "A written closure reason is required": "referral.error.needsClosureReason",
  "A closure reason is required": "referral.error.needsClosureReason",
  "Only Closed referrals may be reopened": "referral.error.onlyClosedReopens",
  "Someone else changed this referral while you were working on it. Reload the page and check the current state.":
    "referral.error.stale",
};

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
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  if (!configured) {
    return (
      <div className="dashboard-page">
        <header className="page-heading">
          <div>
            <p className="eyebrow">{t("referral.workspace")}</p>
            <h1>{t("referral.unavailable")}</h1>
          </div>
          <Link className="secondary-button" href="/">{t("nav.dashboard")}</Link>
        </header>
        <aside className="notice" role="status">
          {t("reports.unconfigured")}
        </aside>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: referral } = await supabase
    .from("referrals")
    .select("id, queue, severity, due_at, version, intake_snapshot, created_at, updated_at, patients(id, patient_id, name), bookings(id, hospital, appointment_date, revision), requested_services(id, name, outcome, pending)")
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

  /** The stored origin is a machine word; the screen shows what it means. */
  const { data: scanRows } = await supabase
    .from("report_scans")
    .select("id, storage_path, file_name, mime_type, byte_size, created_at")
    .eq("referral_id", id)
    .order("created_at", { ascending: false });

  // Fifteen minutes, per the spec: long enough to open, short enough that a
  // copied link stops working.
  const scans = await Promise.all(
    (scanRows ?? []).map(async (scan) => {
      const { data: signed } = await supabase.storage
        .from("erc-medical-reports")
        .createSignedUrl(scan.storage_path as string, 900);
      return {
        id: scan.id as string,
        name: scan.file_name as string,
        size: scan.byte_size as number | null,
        url: signed?.signedUrl ?? null,
      };
    }),
  );

  // Only the transitions that are legal where this referral sits are offered.
  const actions = allowedActions(referral.queue as string);

  const sourceLabel = (value: string) => {
    const key = `referral.source.${value}`;
    const label = t(key as never) as unknown as string;
    return label === key ? value : label;
  };

  return (
    <div className="dashboard-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">{t("referral.workspace")}</p>
          <h1>{patientRow?.name || t("common.unnamedPatient")}</h1>
        </div>
        <Link className="secondary-button" href={`/patients?selectedPatientId=${patientRow?.id ?? ""}`}>
          {t("referral.openProfile")}
        </Link>
      </header>
      <section className="dashboard-panels">
        <article className="panel recent-panel">
          <div className="panel-heading"><h2>{t("referral.details")}</h2></div>
          <dl className="referral-details">
            <div><dt>{t("referral.patientId")}</dt><dd>{patientRow?.patient_id ?? "-"}</dd></div>
            <div><dt>{t("referral.queue")}</dt><dd>{t(`queue.${referral.queue}` as never)}</dd></div>
            <div><dt>{t("referral.priority")}</dt><dd>{t(`severity.${referral.severity}` as never)}</dd></div>
            <div><dt>{t("referral.dueDate")}</dt><dd dir="ltr">{referral.due_at ? formatDate(locale, referral.due_at) : t("referral.notSet")}</dd></div>
          </dl>
        </article>
        <article className="panel analytics-panel">
          <div className="panel-heading"><h2>{t("referral.snapshot")}</h2></div>
          <dl className="referral-details">
            <div>
              <dt>{t("referral.snap.entered")}</dt>
              <dd dir="ltr">{formatDate(locale, referral.created_at)}</dd>
            </div>
            {snapshotLines(referral.intake_snapshot).map((line) => (
              <div key={line.key}>
                <dt>{t(line.key as never)}</dt>
                <dd>{line.key === "referral.snap.source" ? sourceLabel(line.value) : line.value}</dd>
              </div>
            ))}
          </dl>
          {snapshotLines(referral.intake_snapshot).length === 0 && (
            <p className="muted">{t("referral.snap.empty")}</p>
          )}
        </article>
      </section>
      {search.error && (
        <aside className="notice" role="alert">
          {ACTION_ERRORS[search.error] ? t(ACTION_ERRORS[search.error] as never) : search.error}
        </aside>
      )}
      {search.updated && <aside className="success" role="status">{t("referral.updated")}</aside>}

      <section className="dashboard-panels">
        <article className="panel recent-panel">
          <div className="panel-heading"><h2>{t("referral.actions")}</h2></div>
          <form action={applyReferralLifecycleAction.bind(null, id)} className="intake-form">
            <input type="hidden" name="expectedVersion" value={String(referral.version ?? "")} />
            <label>
              {t("referral.actionLabel")}
              <select name="action" defaultValue={actions[0]}>
                {actions.map((action) => (
                  <option key={action} value={action}>
                    {t(`referral.action.${action}` as never)}
                  </option>
                ))}
              </select>
            </label>
            <label>{t("referral.hospital")}<input name="hospital" /></label>
            <label>{t("referral.appointment")}<DateField name="appointment_date" placeholder={t("form.dateFormat")} /></label>
            <label>{t("referral.postponeDate")}<DateField name="new_date" placeholder={t("form.dateFormat")} /></label>
            <label>{t("referral.nextFollowup")}<DateField name="next_followup_date" placeholder={t("form.dateFormat")} /></label>
            <label>{t("referral.confirmerName")}<input name="confirmer_name" maxLength={120} /></label>
            <label>{t("referral.confirmerRelationship")}<input name="confirmer_relationship" maxLength={120} /></label>
            <label>{t("referral.reason")}<textarea name="reason" rows={3} /></label>
            <label>{t("referral.notes")}<textarea name="details" rows={2} maxLength={500} /></label>
            <label>
              {t("referral.targetQueue")}
              <select name="target_queue" defaultValue="">
                <option value="">{t("referral.selectQueue")}</option>
                <option value="Ready to Send">{t("queue.Ready to Send")}</option>
                <option value="Awaiting Booking">{t("queue.Awaiting Booking")}</option>
                <option value="Awaiting Patient Notification">{t("queue.Awaiting Patient Notification")}</option>
                <option value="Appointment Reminders">{t("queue.Appointment Reminders")}</option>
                <option value="Follow-Up">{t("queue.Follow-Up")}</option>
                <option value="Waiting for New Date">{t("queue.Waiting for New Date")}</option>
              </select>
            </label>
            <label>{t("referral.newDue")}<DateField name="due_date" placeholder={t("form.dateFormat")} /></label>
            <button type="submit">{t("referral.apply")}</button>
          </form>
        </article>

        {referral.queue === "Follow-Up" && (
          <article className="panel">
            <div className="panel-heading"><h2>{t("referral.survey")}</h2></div>
            <p className="muted">{t("referral.surveyBody")}</p>
            <form action={recordFollowUpCheck.bind(null, id)} className="intake-form">
              <label>
                {t("referral.healthStatus")}
                <select name="healthStatus" defaultValue="Better">
                  {HEALTH_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t(`referral.health.${status}` as never)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" name="needsMoreCare" />
                {t("referral.needsMoreCare")}
              </label>
              <label>
                {t("referral.nextFollowup")}
                <DateField name="nextFollowupDate" placeholder={t("form.dateFormat")} />
              </label>
              <label>{t("referral.complaints")}<textarea name="complaints" rows={2} maxLength={500} /></label>
              <label>{t("referral.notes")}<textarea name="notes" rows={2} maxLength={500} /></label>
              <button type="submit">{t("referral.saveSurvey")}</button>
            </form>
          </article>
        )}

        <article className="panel">
          <div className="panel-heading"><h2>{t("referral.scans")}</h2></div>
          {scans.length ? (
            <ul className="support-links">
              {scans.map((scan) => (
                <li key={scan.id}>
                  {scan.url ? (
                    <a href={scan.url} target="_blank" rel="noreferrer">{scan.name}</a>
                  ) : (
                    scan.name
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t("referral.noScans")}</p>
          )}
          <form action={uploadReportScan.bind(null, id)} className="intake-form" encType="multipart/form-data">
            <label>
              {t("referral.uploadScan")}
              <input type="file" name="scan" accept="application/pdf,image/png,image/jpeg,image/webp,image/heic" required />
            </label>
            <button type="submit">{t("referral.upload")}</button>
          </form>
          <p className="muted">{t("referral.scansNote")}</p>
        </article>

        <article className="panel analytics-panel">
          <div className="panel-heading"><h2>{t("referral.bookings")}</h2></div>
          <h3>{t("referral.bookingList")}</h3>
          {bookings.length ? (
            <div className="patient-list">
              {bookings.map((booking) => (
                <div className="patient-row" key={booking.id}>
                  <strong>{booking.hospital}</strong>
                  <span>{booking.appointment_date} ({t("referral.revision")} {booking.revision})</span>
                  {earliestPendingBooking?.id === booking.id && (
                    <span className="status-ready">{t("referral.earliestBooking")}</span>
                  )}
                </div>
              ))}
            </div>
          ) : <p className="muted">{t("referral.noBookings")}</p>}
          <h3>{t("referral.services")}</h3>
          {requestedServices.length ? (
            <div className="patient-list">
              {requestedServices.map((service) => (
                <div className="patient-row" key={service.id}>
                  <strong>{service.name}</strong>
                  <span>{service.pending ? t("referral.servicePending") : service.outcome || t("referral.serviceCompleted")}</span>
                  <form action={recordServiceOutcome.bind(null, id)}>
                    <input type="hidden" name="serviceId" value={service.id} />
                    <select name="outcome" defaultValue={service.pending ? "Pending" : service.outcome || "Completed"}>
                      {SERVICE_OUTCOMES.map((outcome) => (
                        <option key={outcome} value={outcome}>
                          {t(`referral.serviceOutcome.${outcome}` as never)}
                        </option>
                      ))}
                    </select>
                    <button type="submit">{t("referral.saveService")}</button>
                  </form>
                </div>
              ))}
            </div>
          ) : <p className="muted">{t("referral.noServices")}</p>}
        </article>
      </section>

      <section className="panel" style={{ margin: "0 28px 48px", padding: "18px" }}>
        <div className="panel-heading"><h2>{t("referral.audit")}</h2></div>
        {(auditEvents ?? []).length ? (
          <div className="patient-list">
            {(auditEvents ?? []).map((event) => (
              <div className="patient-row" key={event.id}>
                <strong>{event.action}</strong>
                <span>{new Date(event.created_at).toLocaleString()}</span>
                {event.reason && <span>{event.reason}</span>}
                {event.previous_value != null && (
                  <span>
                    {t("referral.before")}: {describeChange(event.previous_value)}
                  </span>
                )}
                {event.new_value != null && (
                  <span>
                    {t("referral.after")}: {describeChange(event.new_value)}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : <p className="muted">{t("referral.noAudit")}</p>}
      </section>
    </div>
  );
}
