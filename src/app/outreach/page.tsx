import Link from "next/link";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";

const attempts = [
  {
    patient: "Synthetic Patient A",
    patientId: "DEMO-1001",
    channel: "Phone",
    outcome: "No answer",
    when: "2026-12-31 09:40",
  },
  {
    patient: "Synthetic Patient B",
    patientId: "DEMO-1002",
    channel: "WhatsApp",
    outcome: "Sent - awaiting confirmation",
    when: "2026-12-31 10:05",
  },
] as const;

export default async function OutreachPage() {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  return (
    <div>
      <header className="topbar">
        <div>
          <p className="eyebrow">{t("patients.eyebrow")}</p>
          <h1>{t("outreach.title")}</h1>
        </div>
        <Link className="topbar-link" href="/">{t("patients.workQueues")}</Link>
      </header>

      <aside className="notice" role="status">
        Prototype mode: all outreach records are synthetic. No patient messages are
        sent automatically.
      </aside>

      <section className="intake-grid">
        <article className="panel">
          <h2>{t("outreach.lock")}</h2>
          <p>
            <strong>Synthetic Patient B</strong> {t("outreach.lockBody")}
            volunteer contact workflow.
          </p>
          <div className="status-row">
            <span className="status-ready">Locked</span>
            <span>{t("outreach.lockStarted")}</span>
          </div>
          <button type="button" disabled>{t("outreach.record")}</button>
          <button type="button" disabled>{t("outreach.whatsapp")}</button>
        </article>

        <article className="panel">
          <h2>{t("outreach.recent")}</h2>
          <div className="patient-list">
            {attempts.map((attempt) => (
              <article className="patient-row" key={attempt.patientId}>
                <strong>{attempt.patient}</strong>
                <span>{attempt.patientId}</span>
                <span>{attempt.channel}: {attempt.outcome}</span>
                <span>{attempt.when}</span>
              </article>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
