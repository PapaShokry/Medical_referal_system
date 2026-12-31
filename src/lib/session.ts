import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ApplicationRole = "volunteer" | "system_lead";

export type ApplicationUser = {
  id: string;
  role: ApplicationRole;
  displayName: string | null;
};

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Resolves the signed-in application user for a server action, or redirects.
 *
 * Every action needs the same three facts before it does anything: there is a
 * Supabase session, that session has an `application_users` row, and the row is
 * active and holds one of the roles the action allows. Keeping that in one
 * place stops the checks drifting apart, which is how the patient action ended
 * up not checking `active` at all.
 */
export async function requireApplicationUser(options: {
  /** Kept so callers say where they were going; the guard no longer redirects there. */
  returnPath: string;
  allowedRoles?: ApplicationRole[];
}): Promise<{ supabase: SupabaseClient; user: ApplicationUser }> {
  const { allowedRoles = ["volunteer", "system_lead"] } = options;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // A guard that redirects to its own page redirects forever: the browser
  // gives up with ERR_TOO_MANY_REDIRECTS and the person sees a browser error
  // instead of a sign-in form.
  if (!user) {
    redirect("/login");
  }

  const { data: appUser } = await supabase
    .from("application_users")
    .select("role, active, display_name")
    .eq("id", user.id)
    .maybeSingle();

  const role = appUser?.role as ApplicationRole | undefined;
  if (!appUser?.active || !role || !allowedRoles.includes(role)) {
    // The layout already renders the no-access screen for a role-less account,
    // so send them somewhere that renders it rather than back to this page.
    redirect("/");
  }

  return {
    supabase,
    user: { id: user.id, role, displayName: appUser.display_name ?? null },
  };
}
