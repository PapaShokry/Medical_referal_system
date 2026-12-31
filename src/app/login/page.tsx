import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { signIn } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);

  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) redirect("/");
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="brand login-brand">
          <Image
            src="/brand/erc-lockup.png"
            alt={t("shell.org")}
            width={1600}
            height={443}
            priority
          />
        </div>

        <h1>{t("login.title")}</h1>
        <p className="login-subtitle">{t("login.subtitle")}</p>

        {!configured && (
          <aside className="notice" role="status">{t("login.unconfigured")}</aside>
        )}

        {params.error === "invalid" && (
          <aside className="notice" role="alert">{t("login.error.invalid")}</aside>
        )}
        {params.error === "unconfirmed" && (
          <aside className="notice" role="alert">{t("login.error.unconfirmed")}</aside>
        )}
        {params.error === "rate" && (
          <aside className="notice" role="alert">{t("login.error.rate")}</aside>
        )}
        {params.error === "missing" && (
          <aside className="notice" role="alert">{t("login.error.missing")}</aside>
        )}

        <form action={signIn} className="login-form">
          <label>
            {t("login.email")}
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            {t("login.password")}
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button type="submit" className="primary-button" disabled={!configured}>
            {t("login.submit")}
          </button>
        </form>

        <p className="login-help">{t("login.help")}</p>
      </div>
    </div>
  );
}
