import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";
import { QUEUES } from "@/lib/referral-domain";

const HELP_QUEUES = QUEUES;

export default async function SupportPage() {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const version = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local";

  return (
    <div>
      <PageHeader eyebrow={t("dash.eyebrow")} title={t("support.title")} backLabel={t("nav.dashboard")} />

      <section className="intake-grid">
        <article className="panel">
          <h2>{t("support.contact")}</h2>
          <p className="muted">{t("support.contactBody")}</p>
          <p className="muted">{t("support.version", { version })}</p>
        </article>

        <article className="panel">
          <h2>{t("support.tasksTitle")}</h2>
          <ul className="support-links">
            <li><Link href="/patients">{t("support.taskIntake")}</Link></li>
            <li><Link href="/agency">{t("support.taskAgency")}</Link></li>
            <li><Link href="/outreach">{t("support.taskOutreach")}</Link></li>
            <li><Link href="/reports">{t("support.taskReports")}</Link></li>
          </ul>
        </article>
      </section>

      <section className="panel support-glossary">
        <h2>{t("support.glossaryTitle")}</h2>
        <p className="muted">{t("support.glossaryBody")}</p>
        <dl className="settings-facts">
          {HELP_QUEUES.map((queue) => (
            <div key={queue}>
              <dt>{t(`queue.${queue}` as never)}</dt>
              <dd>{t(`support.queue.${queue}` as never)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
