import Link from "next/link";

export default function SettingsPage() {
  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">Healthcare operations</p>
          <h1>Settings</h1>
        </div>
        <Link className="topbar-link" href="/">Dashboard</Link>
      </header>
      <section className="intake-grid">
        <article className="panel">
          <h2>Display preferences</h2>
          <p className="muted">
            Use the header language control to switch presentation between English
            and Arabic.
          </p>
        </article>
      </section>
    </main>
  );
}
