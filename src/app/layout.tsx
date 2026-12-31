import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Medical Referral System",
  description: "Operational referral coordination",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  let role: "volunteer" | "system_lead" = "volunteer";
  let displayName = "Authorized User";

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
    <html lang="en">
      <body>
        <AppShell pathname="/" role={role} displayName={displayName}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
