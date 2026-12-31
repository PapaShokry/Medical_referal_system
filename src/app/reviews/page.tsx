import Link from "next/link";

const reviews = [
  {
    kind: "Closure",
    patient: "Synthetic Patient A",
    patientId: "DEMO-1001",
    reason: "Pending service moved to external follow-up",
  },
  {
    kind: "Identity correction",
    patient: "Synthetic Patient B",
    patientId: "DEMO-1002",
    reason: "Accommodations corrected from verified intake record",
  },
] as const;

export default function ReviewsPage() {
  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">ERC Referral Coordination</p>
          <h1>System Lead reviews</h1>
        </div>
        <Link className="topbar-link" href="/">Work queues</Link>
      </header>

      <aside className="notice" role="status">
        Prototype review queue. Approval actions require authenticated Supabase
        roles and database review procedures.
      </aside>

      <section className="panel">
        <h2>Pending decisions</h2>
        <div className="patient-list">
          {reviews.map((review) => (
            <article className="patient-row" key={`${review.kind}-${review.patientId}`}>
              <strong>{review.kind}</strong>
              <span>{review.patient} ({review.patientId})</span>
              <span>{review.reason}</span>
              <div className="actions">
                <button type="button" disabled>Approve</button>
                <button type="button" disabled>Reject</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
