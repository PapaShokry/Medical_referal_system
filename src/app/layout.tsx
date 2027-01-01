import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { LOCALE_COOKIE, direction, resolveLocale, translator } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { signOut } from "@/app/login/actions";
import { THEME_COOKIE, THEME_INIT_SCRIPT, appliedTheme, resolveTheme } from "@/lib/theme";

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  return {
    title: `${t("dash.title")} · ${t("shell.brand")}`,
    description: t("dash.allSubtitle"),
    applicationName: t("shell.brand"),
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        { url: "/icons/favicon.ico", sizes: "16x16 32x32 48x48" },
        { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icons/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
    },
  };
}

/** The brand red, so a mobile browser's chrome matches the app. */
export const viewport: Viewport = {
  themeColor: "#68131d",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const theme = resolveTheme(cookieStore.get(THEME_COOKIE)?.value);
  const t = translator(locale);
  let role: "volunteer" | "system_lead" = "volunteer";
  let displayName = locale === "ar" ? "مستخدم مصرح" : "Authorized User";

  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let hasAccess = true;
  let signedIn = false;
  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    signedIn = Boolean(user);
    if (user) {
      // One lookup for the profile: the row's presence is the access check, and
      // it carries the role and the name the shell shows.
      const { data } = await supabase
        .from("application_users")
        .select("id, role, display_name")
        .eq("id", user.id)
        .maybeSingle();
      // An anonymous session has no application row by design; a named one
      // without a row is an account that was never provisioned.
      hasAccess = user.is_anonymous ? true : Boolean(data);
      if (data?.role === "system_lead") role = "system_lead";
      if (data?.display_name) displayName = data.display_name;
    }
  }

  // The sign-in page is the one screen that must not sit inside the shell.
  if (!signedIn) {
    return (
      <html lang={locale} dir={direction(locale)} data-theme={appliedTheme(theme)} suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        </head>
        <body>{children}</body>
      </html>
    );
  }

  if (!hasAccess) {
    return (
      <html lang={locale} dir={direction(locale)} data-theme={appliedTheme(theme)} suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        </head>
        <body>
          <div className="login-page">
            <div className="login-card" role="alert">
              <h1>{t("noaccess.title")}</h1>
              <p className="login-subtitle">{t("noaccess.body")}</p>
              <form action={signOut}>
                <button type="submit" className="primary-button">{t("login.signOut")}</button>
              </form>
            </div>
          </div>
        </body>
      </html>
    );
  }

  return (
    <html lang={locale} dir={direction(locale)} data-theme={appliedTheme(theme)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <AppShell pathname="/" role={role} displayName={displayName} locale={locale} theme={theme} signOutAction={signOut}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
