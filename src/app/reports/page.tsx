import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";
import type { WorkQueue } from "@/lib/referral-domain";

export default async function ReportsPage() {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let totals = { referrals: 0, completed: 0, pending: 0 };
  let dataError = false;

  if (configured) {
    const supabase = await createClient();
    const closedQueue: WorkQueue = "Closed";
    const [referrals, completed, pending] = await Promise.all([
      supabase.from("referrals").select("id", { count: "exact", head: true }),
      supabase.from("referrals").select("id", { count: "exact", head: true }).eq("queue", closedQueue),
      supabase.from("referrals").select("id", { count: "exact", head: true }).neq("queue", closedQueue),
    ]);
    dataError = Boolean(referrals.error || completed.error || pending.error);

    if (!dataError) {
      totals = {
        referrals: referrals.count ?? 0,
        completed: completed.count ?? 0,
        pending: pending.count ?? 0,
      };
    }
  }

  return (
    <div>
      <PageHeader eyebrow={t("dash.eyebrow")} title={t("reports.title")} backLabel={t("nav.dashboard")} />
      <section className="intake-grid">
        <article className="panel">
          <h2>{t("reports.heading")}</h2>
          {!configured ? (
            <p className="muted" role="status">
              {t("reports.unconfigured")}
            </p>
          ) : dataError ? (
            <p className="notice" role="alert">
              {t("reports.error")}
            </p>
          ) : (
            <dl className="referral-details">
              <div>
                <dt>{t("reports.total")}</dt>
                <dd>{totals.referrals}</dd>
              </div>
              <div>
                <dt>{t("reports.completed")}</dt>
                <dd>{totals.completed}</dd>
              </div>
              <div>
                <dt>{t("reports.pending")}</dt>
                <dd>{totals.pending}</dd>
              </div>
            </dl>
          )}
        </article>
      </section>
    </div>
  );
}
