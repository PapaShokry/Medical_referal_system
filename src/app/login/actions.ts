"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/login?error=missing");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // The database distinguishes an unconfirmed address from a wrong password,
    // and so must the screen: "wrong password" sends a new colleague to guess
    // at a password that was never the problem.
    const reason =
      error.code === "email_not_confirmed"
        ? "unconfirmed"
        : error.status === 429 || error.code === "over_request_rate_limit"
          ? "rate"
          : "invalid";
    redirect(`/login?error=${reason}`);
  }

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
