import Link from "next/link";

export default function SupportPage() {
  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">Healthcare operations</p>
          <h1>Help &amp; Support</h1>
        </div>
        <Link className="topbar-link" href="/">Dashboard</Link>
      </header>
      <section className="intake-grid">
        <article className="panel">
          <h2>Operational support</h2>
          <p className="muted">
            Contact the System Lead for account access, review decisions, or
            protected operational records.
          </p>
        </article>
      </section>
    </main>
  );
}
