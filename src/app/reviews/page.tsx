import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { decideReferralReview } from "./actions";

type ReviewsPageProps = {
  searchParams: Promise<{ error?: string; updated?: string }>;
};

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const search = await searchParams;
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  if (!configured) {
    return (
      <main>
        <header className="topbar">
          <div>
            <p className="eyebrow">ERC Referral Coordination</p>
            <h1>System Lead reviews</h1>
          </div>
          <Link className="topbar-link" href="/">Work queues</Link>
        </header>
        <aside className="notice" role="status">Configure Supabase to open review requests.</aside>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The review queue is a System Lead surface. Hiding the navigation link is
  // not access control: the route has to refuse on the server.
  const { data: profile } = user
    ? await supabase
        .from("application_users")
        .select("role, active")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };
  if (user && (profile?.role !== "system_lead" || !profile.active)) {
    return (
      <div>
        <header className="topbar"><h1>System Lead reviews</h1></header>
        <aside className="notice" role="alert">
          This review queue is limited to System Leads.
        </aside>
      </div>
    );
  }

  if (!user) {
    return (
      <main>
        <header className="topbar"><h1>System Lead reviews</h1></header>
        <aside className="notice" role="alert">Sign-in required.</aside>
      </main>
    );
  }

  const { data: appUser } = await supabase
    .from("application_users")
    .select("role, active")
    .eq("id", user.id)
    .maybeSingle();
  if (appUser?.role !== "system_lead" || !appUser.active) {
    return (
      <main>
        <header className="topbar"><h1>System Lead reviews</h1></header>
        <aside className="notice" role="alert">System Lead authorization required.</aside>
      </main>
    );
  }

  const { data: reviews, error } = await supabase
    .from("review_requests")
    .select("id, kind, status, reason, payload, referral_id, created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  const { data: decisionHistory } = await supabase
    .from("review_requests")
    .select("id, kind, status, reason, payload, referral_id, reviewed_by, reviewed_at")
    .neq("status", "pending")
    .order("reviewed_at", { ascending: false })
    .limit(20);

  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">ERC Referral Coordination</p>
          <h1>System Lead reviews</h1>
        </div>
        <Link className="topbar-link" href="/">Work queues</Link>
      </header>

      {error && <aside className="notice" role="alert">{error.message}</aside>}
      {search.error && <aside className="notice" role="alert">{search.error}</aside>}
      {search.updated && <aside className="success" role="status">Review decision saved.</aside>}

      <section className="panel">
        <h2>Pending decisions</h2>
        <div className="patient-list">
          {(reviews ?? []).map((review) => (
            <article className="patient-row" key={review.id}>
              <strong>{review.kind}</strong>
              <span>Referral {review.referral_id}</span>
              <span>{review.reason}</span>
              {review.payload?.target_queue && (
                <span>Target queue: {String(review.payload.target_queue)}</span>
              )}
              {review.payload?.due_date && (
                <span>New due date: {String(review.payload.due_date)}</span>
              )}
              <form action={decideReferralReview.bind(null, review.id)} className="intake-form">
                <label>
                  Decision
                  <select name="decision" defaultValue="approved">
                    <option value="approved">Approve</option>
                    <option value="rejected">Reject</option>
                  </select>
                </label>
                <label>Decision reason<textarea name="reason" rows={2} /></label>
                <button type="submit">Save decision</button>
              </form>
            </article>
          ))}
          {(reviews ?? []).length === 0 && <p className="muted">No pending review requests.</p>}
        </div>
      </section>

      <section className="panel">
        <h2>Recent decisions</h2>
        <div className="patient-list">
          {(decisionHistory ?? []).map((review) => (
            <article className="patient-row" key={review.id}>
              <strong>{review.kind}: {review.status}</strong>
              <span>Referral {review.referral_id}</span>
              {review.reviewed_at && (
                <span>{new Date(review.reviewed_at).toLocaleString()}</span>
              )}
              {review.reviewed_by && <span>Reviewed by: {review.reviewed_by}</span>}
            </article>
          ))}
          {(decisionHistory ?? []).length === 0 && <p className="muted">No review decisions recorded.</p>}
        </div>
      </section>
    </main>
  );
}
