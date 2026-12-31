import Link from "next/link";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";

const referrals = [
  {
    name: "Synthetic Patient A",
    patientId: "DEMO-1001",
    gender: "Female",
    age: 34,
    residence: "Cairo",
    building: "12",
    apartment: "5",
    whatsapp: "201000000001",
    phone: "201000000002",
    diagnosis: "Synthetic report",
    services: ["MRI"],
    severity: "Urgent",
    reportDate: "2026-12-28",
    notes: "Coverage review pending",
  },
  {
    name: "Synthetic Patient B",
    patientId: "DEMO-1002",
    gender: "Male",
    age: 41,
    residence: "Giza",
    building: "8",
    apartment: "2",
    whatsapp: "201000000003",
    phone: "201000000004",
    diagnosis: "Synthetic report",
    services: ["Oncology review"],
    severity: "Emergency",
    reportDate: "2026-12-30",
    notes: "Transfer assessment completed",
  },
] as const;

export default async function AgencyPage() {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  return (
    <div>
      <header className="topbar">
        <div>
          <p className="eyebrow">ERC Referral Coordination</p>
          <h1>{t("agency.title")}</h1>
        </div>
        <Link className="topbar-link" href="/">Work queues</Link>
      </header>

      <aside className="notice" role="status">
        Prototype data only. Names and IDs are synthetic and must be removed before
        operational use.
      </aside>

      <section className="intake-grid">
        <article className="panel">
          <h2>{t("agency.dispatch")}</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("table.patient")}</th>
                  <th>{t("table.patientId")}</th>
                  <th>{t("agency.service")}</th>
                  <th>{t("table.priority")}</th>
                  <th>{t("agency.completeness")}</th>
                </tr>
              </thead>
              <tbody>
                {referrals.map((referral) => (
                  <tr key={referral.patientId}>
                    <td>{referral.name}</td>
                    <td>{referral.patientId}</td>
                    <td>{referral.services.join(", ")}</td>
                    <td>{referral.severity}</td>
                    <td><span className="status-ready">Ready</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="actions">
            <button type="button" disabled>{t("agency.download")}</button>
            <button type="button" disabled>{t("agency.copy")}</button>
            <button type="button" disabled>{t("agency.confirm")}</button>
          </div>
          <p className="muted">
            Persistence and environment-backed dispatch confirmation are available
            when Supabase is configured.
          </p>
        </article>

        <article className="panel">
          <h2>{t("agency.import")}</h2>
          <form className="intake-form">
            <label>
              Patient ID
              <input name="patientId" placeholder="DEMO-1001" />
            </label>
            <label>
              Hospital or agency
              <input name="hospital" placeholder="Synthetic hospital" />
            </label>
            <label>
              Appointment date
              <input name="appointmentDate" type="date" />
            </label>
            <button type="button" disabled>{t("agency.previewImport")}</button>
          </form>
        </article>
      </section>
    </div>
  );
}
