import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ReportsPage() {
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let totals = { referrals: 0, completed: 0, pending: 0 };

  if (configured) {
    const supabase = await createClient();
    const [referrals, completed, pending] = await Promise.all([
      supabase.from("referrals").select("id", { count: "exact", head: true }),
      supabase.from("referrals").select("id", { count: "exact", head: true }).eq("queue", "Closed"),
      supabase.from("referrals").select("id", { count: "exact", head: true }).neq("queue", "Closed"),
    ]);

    totals = {
      referrals: referrals.count ?? 0,
      completed: completed.count ?? 0,
      pending: pending.count ?? 0,
    };
  }

  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">Healthcare operations</p>
          <h1>Reports &amp; Analytics</h1>
        </div>
        <Link className="topbar-link" href="/">Dashboard</Link>
      </header>
      <section className="intake-grid">
        <article className="panel">
          <h2>Operational reporting</h2>
          {!configured ? (
            <p className="muted" role="status">
              Connect Supabase to display authorized referral totals.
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
