import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { LOCALE_COOKIE, direction, resolveLocale, translator } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  return {
    title: `${t("dash.title")} · ${t("shell.brand")}`,
    description: t("dash.allSubtitle"),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  let role: "volunteer" | "system_lead" = "volunteer";
  let displayName = locale === "ar" ? "مستخدم مصرح" : "Authorized User";

  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("application_users")
        .select("role, display_name")
        .eq("id", user.id)
        .maybeSingle();
      if (data?.role === "system_lead") role = "system_lead";
      if (data?.display_name) displayName = data.display_name;
    }
  }

  return (
    <html lang={locale} dir={direction(locale)}>
      <body>
        <AppShell pathname="/" role={role} displayName={displayName} locale={locale}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
