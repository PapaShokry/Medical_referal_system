"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateDisplayName } from "@/lib/profile";
import { requireApplicationUser } from "@/lib/session";

export async function updateDisplayName(formData: FormData) {
  const { supabase, user } = await requireApplicationUser({ returnPath: "/settings" });
  const parsed = validateDisplayName(String(formData.get("displayName") ?? ""));
  if (!parsed.ok) redirect(`/settings?error=${parsed.error}`);

  // Ask for the row back: an update the database refuses matches no row and
  // returns no error, which would let the screen say "saved" over nothing.
  const { data, error } = await supabase
    .from("application_users")
    .update({ display_name: parsed.value })
    .eq("id", user.id)
    .select("display_name")
    .maybeSingle();

  if (error) redirect(`/settings?error=${encodeURIComponent(error.message)}`);
  if (!data) redirect("/settings?error=refused");

  revalidatePath("/settings");
  revalidatePath("/");
  redirect("/settings?saved=1");
}
