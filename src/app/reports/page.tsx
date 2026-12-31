import { cookies } from "next/headers";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE, formatNumber, resolveLocale, translator } from "@/lib/i18n";
import { cairoToday } from "@/lib/identity-domain";
import {
  completenessPercent,
  countMissing,
  monthlyTrend,
  summariseReferrals,
  tallyDiagnoses,
  tallyHospitals,
  tallyResidences,
  tallyServiceOutcomes,
  tallySpecialities,
  type ReportBooking,
  type ReportPatient,
  type ReportReferral,
  type ReportService,
  type Tally,
} from "@/lib/reporting";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let referrals: ReportReferral[] = [];
  let services: ReportService[] = [];
  let bookings: ReportBooking[] = [];
  let patients: ReportPatient[] = [];
  let dataError = false;

  if (configured) {
    const supabase = await createClient();
    const [referralResult, serviceResult, bookingResult, patientResult] = await Promise.all([
      supabase
        .from("referrals")
        .select("id, queue, severity, due_at, created_at, intake_snapshot"),
      supabase.from("requested_services").select("referral_id, name, outcome, pending"),
      supabase.from("bookings").select("referral_id, hospital, appointment_date"),
      supabase
        .from("patients")
        .select("id, residence, phone, whatsapp, palestinian_id, building, apartment"),
    ]);
    dataError = Boolean(
      referralResult.error || serviceResult.error || bookingResult.error || patientResult.error,
    );
    if (!dataError) {
      referrals = (referralResult.data ?? []) as ReportReferral[];
      services = (serviceResult.data ?? []) as ReportService[];
      bookings = (bookingResult.data ?? []) as ReportBooking[];
      patients = (patientResult.data ?? []) as ReportPatient[];
    }
  }

  const today = cairoToday();
  const summary = summariseReferrals(referrals, today);
  const completeness = completenessPercent(patients);
  const missing = countMissing(patients);
  const outcomes = tallyServiceOutcomes(services);
  const trend = monthlyTrend(referrals, today);
  const peak = Math.max(1, ...trend.map((point) => point.count));

  const queueLabel = (queue: string) => {
    const key = `queue.${queue}`;
    const labels = t(key as never) as unknown as string;
    return labels === key ? queue : labels;
  };

  /**
   * Service outcomes are stored as written by whoever recorded them, English
   * and Arabic mixed. The stored value is never rewritten; only the known
   * English statuses get a display label, and anything else shows as recorded.
   */
  const outcomeLabel = (outcome: string) => {
    const key = `outcome.${outcome}`;
    const label = t(key as never) as unknown as string;
    return label === key ? outcome : label;
  };

  const severityLabel = (severity: string) => {
    const key = `severity.${severity}`;
    const labels = t(key as never) as unknown as string;
    return labels === key ? severity : labels;
  };

  const monthLabel = (month: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
      month: "short",
      year: "numeric",
    }).format(new Date(`${month}-01T00:00:00Z`));

  const barList = (title: string, rows: Tally[], label: (key: string) => string) => {
    const max = Math.max(1, ...rows.map((row) => row.count));
    return (
      <article className="panel">
        <div className="panel-heading">
          <h2>{title}</h2>
        </div>
        {rows.length === 0 ? (
          <p className="muted">{t("reports.nothing")}</p>
        ) : (
          <ul className="tally-list">
            {rows.map((row) => (
              <li className="tally-row" key={row.key}>
                <span className="tally-label" title={label(row.key)}>
                  {label(row.key)}
                </span>
                <span className="tally-track">
                  <span
                    className="tally-bar"
                    style={{ inlineSize: `${Math.round((row.count / max) * 100)}%` }}
                  />
                </span>
                <span className="tally-value">{formatNumber(locale, row.count)}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    );
  };

  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={t("dash.eyebrow")}
        title={t("reports.title")}
        backLabel={t("nav.dashboard")}
      />

      {!configured ? (
        <p className="muted" role="status">
          {t("reports.unconfigured")}
        </p>
      ) : dataError ? (
        <p className="notice" role="alert">
          {t("reports.error")}
        </p>
      ) : (
        <>
          <section className="summary-grid reports-kpi" aria-label={t("reports.kpiLabel")}>
            <article className="summary-card">
              <span className="summary-label">{t("reports.total")}</span>
              <strong className="summary-value">{formatNumber(locale, summary.total)}</strong>
            </article>
            <article className="summary-card">
              <span className="summary-label">{t("reports.pending")}</span>
              <strong className="summary-value">{formatNumber(locale, summary.pending)}</strong>
            </article>
            <article className="summary-card">
              <span className="summary-label">{t("reports.completed")}</span>
              <strong className="summary-value">{formatNumber(locale, summary.completed)}</strong>
            </article>
            <article className="summary-card">
              <span className="summary-label">{t("reports.completeness")}</span>
              <strong className="summary-value">{formatNumber(locale, completeness)}%</strong>
            </article>
            <article className="summary-card">
              <span className="summary-label">{t("reports.overdue")}</span>
              <strong className="summary-value">{formatNumber(locale, summary.overdue)}</strong>
            </article>
            <article className="summary-card">
              <span className="summary-label">{t("reports.complaints")}</span>
              <strong className="summary-value">—</strong>
            </article>
          </section>

          <p className="muted reports-note">{t("reports.complaintsNote")}</p>

          <section className="reports-grid">
            {barList(t("reports.queues"), summary.byQueue, queueLabel)}
            {barList(t("reports.severity"), summary.bySeverity, severityLabel)}
            {barList(t("reports.residences"), tallyResidences(patients), (key) => key)}
            {barList(t("reports.hospitals"), tallyHospitals(bookings), (key) => key)}
            {barList(t("reports.specialities"), tallySpecialities(services), (key) => key)}
            {barList(t("reports.diagnoses"), tallyDiagnoses(referrals), (key) => key)}
            {barList(t("reports.outcomes"), outcomes.outcomes, outcomeLabel)}
          </section>

          <section className="reports-grid">
            <article className="panel">
              <div className="panel-heading">
                <h2>{t("reports.trend")}</h2>
              </div>
              <ul className="trend-list">
                {trend.map((point) => (
                  <li className="trend-row" key={point.month}>
                    <span className="tally-label">{monthLabel(point.month)}</span>
                    <span className="tally-track">
                      <span
                        className="tally-bar"
                        style={{ inlineSize: `${Math.round((point.count / peak) * 100)}%` }}
                      />
                    </span>
                    <span className="tally-value">{formatNumber(locale, point.count)}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="panel">
              <div className="panel-heading">
                <h2>{t("reports.missingData")}</h2>
              </div>
              {missing.length === 0 ? (
                <p className="muted">{t("reports.nothing")}</p>
              ) : (
                <ul className="tally-list">
                  {missing.map((entry) => (
                    <li className="tally-row" key={entry.key}>
                      <span className="tally-label">{t(`reports.missing.${entry.key}` as never)}</span>
                      <span className="tally-track" />
                      <span className="tally-value">{formatNumber(locale, entry.count)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="muted reports-note">
                {t("reports.pendingServices")}: {formatNumber(locale, outcomes.pending)}
              </p>
            </article>
          </section>
        </>
      )}
    </div>
  );
}
