import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE, formatNumber, resolveLocale, translator } from "@/lib/i18n";
import { countByField, missingRows, type MissingPatient } from "@/lib/missing-data";
import { requireApplicationUser } from "@/lib/session";

type MissingPageProps = { searchParams: Promise<{ field?: string }> };

export default async function MissingPage({ searchParams }: MissingPageProps) {
  const params = await searchParams;
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const { supabase } = await requireApplicationUser({ returnPath: "/missing" });

  const { data } = await supabase
    .from("patients")
    .select("id, patient_id, name, phone, whatsapp, palestinian_id, residence, building, apartment")
    .order("patient_id", { ascending: true })
    .limit(1000);

  const rows = missingRows((data ?? []) as MissingPatient[]);
  const counts = countByField(rows);
  const filter = params.field;
  const shown = filter ? rows.filter((row) => row.missing.includes(filter as never)) : rows;

  return (
    <div>
      <header className="topbar">
        <div>
          <p className="eyebrow">{t("patients.eyebrow")}</p>
          <h1>{t("missing.title")}</h1>
        </div>
        <div className="table-controls">
          <a className="topbar-link" href="/missing/export">{t("missing.export")}</a>
          <Link className="topbar-link" href="/reports">{t("reports.title")}</Link>
        </div>
      </header>

      <section className="panel outreach-summary">
        <p className="muted">{t("missing.body")}</p>
        <ul className="outreach-counts">
          <li><strong>{formatNumber(locale, rows.length)}</strong>{t("missing.total")}</li>
          <li><strong>{formatNumber(locale, counts.id)}</strong>{t("missing.field.id")}</li>
          <li><strong>{formatNumber(locale, counts.phone)}</strong>{t("missing.field.phone")}</li>
          <li><strong>{formatNumber(locale, counts.residence)}</strong>{t("missing.field.residence")}</li>
          <li><strong>{formatNumber(locale, counts.building)}</strong>{t("missing.field.building")}</li>
          <li><strong>{formatNumber(locale, counts.apartment)}</strong>{t("missing.field.apartment")}</li>
        </ul>
      </section>

      <section className="panel">
        {shown.length === 0 ? (
          <p className="muted">{t("missing.empty")}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("missing.patientNumber")}</th>
                  <th>{t("patients.name")}</th>
                  <th>{t("patients.phone")}</th>
                  <th>{t("missing.missingFields")}</th>
                  <th>{t("missing.lookup")}</th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, 200).map(({ patient, missing }) => (
                  <tr key={patient.id}>
                    <td>{patient.patient_id}</td>
                    <td>{patient.name ?? "—"}</td>
                    <td>{patient.phone ?? patient.whatsapp ?? "—"}</td>
                    <td>{missing.map((field) => t(`missing.field.${field}` as never)).join(" · ")}</td>
                    <td>
                      <Link
                        href={`/patients?selectedPatientId=${patient.id}&patientId=${encodeURIComponent(patient.patient_id)}&name=${encodeURIComponent(patient.name ?? "")}&phone=${encodeURIComponent(patient.phone ?? "")}`}
                      >
                        {t("missing.openRegistry")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
