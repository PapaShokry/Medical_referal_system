import { PageHeader } from "@/components/page-header";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";
import { roleLabelKey } from "@/lib/profile";
import { requireApplicationUser } from "@/lib/session";
import { updateDisplayName } from "./actions";

type SettingsPageProps = {
  searchParams: Promise<{ error?: string; saved?: string }>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const params = await searchParams;
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const { user } = await requireApplicationUser({ returnPath: "/settings" });

  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  const version = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local";

  return (
    <div>
      <PageHeader eyebrow={t("dash.eyebrow")} title={t("settings.title")} backLabel={t("nav.dashboard")} />

      {params.error && (
        <aside className="notice" role="alert">
          {params.error === "refused"
            ? t("settings.refused")
            : params.error === "empty"
            ? t("settings.nameEmpty")
            : params.error === "too-short" || params.error === "too-long" || params.error === "not-a-name"
              ? t("settings.nameInvalid")
              : params.error}
        </aside>
      )}
      {params.saved && <aside className="success" role="status">{t("settings.saved")}</aside>}

      <section className="intake-grid">
        <article className="panel">
          <h2>{t("settings.account")}</h2>
          <form action={updateDisplayName} className="intake-form">
            <label>
              {t("settings.display")}
              <input name="displayName" defaultValue={user.displayName ?? ""} maxLength={60} required />
            </label>
            <button type="submit">{t("settings.save")}</button>
          </form>
          <dl className="settings-facts">
            <div>
              <dt>{t("settings.email")}</dt>
              <dd>{authUser?.email ?? "—"}</dd>
            </div>
            <div>
              <dt>{t("settings.role")}</dt>
              <dd>{t(roleLabelKey(user.role) as never)}</dd>
            </div>
            <div>
              <dt>{t("settings.language")}</dt>
              <dd>{locale === "ar" ? t("settings.languageArabic") : t("settings.languageEnglish")}</dd>
            </div>
            <div>
              <dt>{t("settings.version")}</dt>
              <dd>{version}</dd>
            </div>
          </dl>
        </article>

        <article className="panel">
          <h2>{t("settings.managedTitle")}</h2>
          <p className="muted">{t("settings.managedBody")}</p>
        </article>
      </section>
    </div>
  );
}
