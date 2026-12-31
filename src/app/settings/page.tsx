import { PageHeader } from "@/components/page-header";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";

export default async function SettingsPage() {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  return (
    <div>
      <PageHeader eyebrow={t("dash.eyebrow")} title={t("settings.title")} backLabel={t("nav.dashboard")} />
      <section className="intake-grid">
        <article className="panel">
          <h2>{t("settings.display")}</h2>
          <p className="muted">{t("settings.body")}</p>
        </article>
      </section>
    </div>
  );
}
