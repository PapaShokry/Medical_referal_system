import Link from "next/link";

export default function ReportsPage() {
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
          <p className="muted">
            Authorized queue totals, aging, and outcome reports will appear here.
          </p>
        </article>
      </section>
    </main>
  );
}
