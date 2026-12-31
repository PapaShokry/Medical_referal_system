import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import type { WorkQueue } from "@/lib/referral-domain";

export default async function ReportsPage() {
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
    <main>
      <PageHeader eyebrow="Healthcare operations" title="Reports & Analytics" />
      <section className="intake-grid">
        <article className="panel">
          <h2>Operational reporting</h2>
          {!configured ? (
            <p className="muted" role="status">
              Connect Supabase to display authorized referral totals.
            </p>
          ) : dataError ? (
            <p className="notice" role="alert">
              Referral totals are unavailable. Check your authorization and
              Supabase connection.
            </p>
          ) : (
            <dl className="referral-details">
              <div>
                <dt>Total referrals</dt>
                <dd>{totals.referrals}</dd>
              </div>
              <div>
                <dt>Completed referrals</dt>
                <dd>{totals.completed}</dd>
              </div>
              <div>
                <dt>Pending referrals</dt>
                <dd>{totals.pending}</dd>
              </div>
            </dl>
          )}
        </article>
      </section>
    </main>
  );
}
