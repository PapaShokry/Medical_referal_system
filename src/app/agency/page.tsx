import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE, formatNumber, resolveLocale, translator } from "@/lib/i18n";
import { buildExportRows, type ExportSource } from "@/lib/agency-export";
import { diagnosisOf } from "@/lib/reporting";
import { AgencyImportPanel } from "@/components/agency-import-panel";
import type { OpenReferral } from "@/lib/agency-import";
import { cairoToday } from "@/lib/identity-domain";

export const dynamic = "force-dynamic";

type ReadyRow = {
  id: string;
  severity: string;
  created_at: string;
  intake_snapshot: unknown;
  patients:
    | {
        name: string | null;
        palestinian_id: string | null;
        gender: string | null;
        date_of_birth: string | null;
        residence: string | null;
        building: string | null;
        apartment: string | null;
        phone: string | null;
        whatsapp: string | null;
      }
    | null;
  requested_services: { name: string }[] | null;
};

export default async function AgencyPage() {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let ready: ReadyRow[] = [];
  let openReferrals: OpenReferral[] = [];
  let dataError = false;

  if (configured) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("referrals")
      .select(
        "id, severity, created_at, intake_snapshot, patients(name, palestinian_id, gender, date_of_birth, residence, building, apartment, phone, whatsapp), requested_services(name)",
      )
      .eq("queue", "Ready to Send")
      .order("created_at", { ascending: true });
    const openResult = await supabase
      .from("referrals")
      .select("id, queue, patients(palestinian_id)")
      .eq("queue", "Awaiting Booking");
    dataError = Boolean(error || openResult.error);
    ready = (data ?? []) as unknown as ReadyRow[];
    openReferrals = ((openResult.data ?? []) as unknown as {
      id: string;
      queue: string;
      patients: { palestinian_id: string | null } | null;
    }[])
      .filter((row) => row.patients?.palestinian_id)
      .map((row) => ({
        referralId: row.id,
        patientId: row.patients?.palestinian_id ?? "",
        queue: row.queue,
      }));
  }

  const today = cairoToday();
  const sources: ExportSource[] = ready.map((referral) => ({
    referralId: referral.id,
    patientName: referral.patients?.name ?? null,
    palestinianId: referral.patients?.palestinian_id ?? null,
    gender: referral.patients?.gender ?? null,
    dateOfBirth: referral.patients?.date_of_birth ?? null,
    residence: referral.patients?.residence ?? null,
    building: referral.patients?.building ?? null,
    apartment: referral.patients?.apartment ?? null,
    phone: referral.patients?.phone ?? null,
    whatsapp: referral.patients?.whatsapp ?? null,
    secondaryPhone: null,
    diagnosis: diagnosisOf(referral.intake_snapshot),
    services: (referral.requested_services ?? []).map((service) => service.name),
    severity: referral.severity,
    reportDate: null,
    createdAt: referral.created_at,
    notes: null,
  }));
  const { rows, missing, blocked } = buildExportRows(sources, today);
  const missingByReferral = new Map<string, string[]>();
  for (const entry of missing) {
    missingByReferral.set(entry.referralId, [
      ...(missingByReferral.get(entry.referralId) ?? []),
      entry.field,
    ]);
  }

  return (
    <div className="dashboard-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">{t("agency.eyebrow")}</p>
          <h1>{t("agency.title")}</h1>
        </div>
        <Link className="secondary-button" href="/">{t("patients.workQueues")}</Link>
      </header>

      {!configured ? (
        <p className="muted" role="status">{t("reports.unconfigured")}</p>
      ) : dataError ? (
        <p className="notice" role="alert">{t("reports.error")}</p>
      ) : (
        <>
          <section className="panel">
            <div className="panel-heading">
              <h2>{t("agency.exportHeading")}</h2>
              <span className="muted">
                {t("agency.readyCount")}: {formatNumber(locale, ready.length)}
              </span>
            </div>

            {ready.length === 0 ? (
              <p className="muted">{t("agency.nothingReady")}</p>
            ) : (
              <form method="get" action="/agency/export">
                <div className="table-wrap">
                  <table className="agency-table">
                    <thead>
                      <tr>
                        <th scope="col">{t("agency.select")}</th>
                        <th scope="col">{t("table.patient")}</th>
                        <th scope="col">{t("table.patientId")}</th>
                        <th scope="col">{t("agency.service")}</th>
                        <th scope="col">{t("table.priority")}</th>
                        <th scope="col">{t("agency.missingHeader")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => {
                        const gaps = missingByReferral.get(row.referralId) ?? [];
                        return (
                          <tr key={row.referralId}>
                            <td>
                              <input
                                type="checkbox"
                                name="referral"
                                value={row.referralId}
                                defaultChecked={gaps.length === 0}
                                aria-label={row.name || t("common.unnamedPatient")}
                              />
                            </td>
                            <td>{row.name || t("common.unnamedPatient")}</td>
                            <td>{row.id || "—"}</td>
                            <td>{row.services || "—"}</td>
                            <td>{t(`severity.${row.severity}` as never)}</td>
                            <td>
                              {gaps.length === 0 ? (
                                <span className="status-ready">{t("agency.complete")}</span>
                              ) : (
                                <span className="status-blocked">
                                  {gaps
                                    .map((field) => t(`reports.missing.${field}` as never))
                                    .join("، ")}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {blocked.length > 0 && (
                  <p className="notice" role="status">
                    {t("agency.blockedNote")}
                  </p>
                )}

                <div className="actions">
                  <label className="inline-choice">
                    <input type="radio" name="format" value="csv" defaultChecked />
                    {t("agency.formatCsv")}
                  </label>
                  <label className="inline-choice">
                    <input type="radio" name="format" value="email" />
                    {t("agency.formatEmail")}
                  </label>
                  <button type="submit" className="primary-button">
                    {t("agency.download")}
                  </button>
                </div>
                <p className="muted">
                  {t("agency.exportNote")}
                </p>
              </form>
            )}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>{t("agency.importHeading")}</h2>
            </div>
            <p className="muted">{t("agency.importNote")}</p>
            <AgencyImportPanel
              openReferrals={openReferrals}
              labels={{
                choose: t("agency.importChoose"),
                preview: t("agency.importPreview"),
                ready: t("agency.importReady"),
                errors: t("agency.importErrors"),
                commit: t("agency.importCommit"),
                nothing: t("agency.importNothing"),
                line: t("agency.importLine"),
                reason: t("agency.importReason"),
                detail: t("agency.importDetail"),
                done: t("agency.importDone"),
                failed: t("agency.importFailed"),
                reasons: {
                  no_patient_id: t("agency.importReason.noPatientId"),
                  referral_not_found: t("agency.importReason.notFound"),
                  ambiguous: t("agency.importReason.ambiguous"),
                  bad_date: t("agency.importReason.badDate"),
                  empty_row: t("agency.importReason.empty"),
                  closed_referral: t("agency.importReason.closed"),
                },
              }}
            />
          </section>
        </>
      )}
    </div>
  );
}
