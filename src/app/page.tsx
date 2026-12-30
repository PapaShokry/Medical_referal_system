const queues = [
  ["Ready to Send", 3],
  ["Awaiting Booking", 5],
  ["Awaiting Patient Notification", 4],
  ["Appointment Reminders", 8],
  ["Follow-Up", 2],
  ["Waiting for New Date", 6],
  ["Closed", 12],
] as const;

export default function Home() {
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">ERC Referral Coordination</p>
          <h1>Work queues</h1>
        </div>
        <button type="button" lang="ar" dir="rtl">العربية</button>
      </header>

      {!configured && (
        <aside className="notice" role="status">
          Supabase is not configured. Copy <code>.env.example</code> to{" "}
          <code>.env.local</code>, add the publishable key and project URL, then
          apply the migration in <code>supabase/migrations</code>.
        </aside>
      )}

      <section className="summary" aria-label="Queue summary">
        {queues.map(([name, count]) => (
          <article key={name} className="queue-card">
            <span>{count}</span>
            <h2>{name}</h2>
          </article>
        ))}
      </section>

      <section className="workspace">
        <h2>Operational workbench</h2>
        <div className="actions">
          <a href="/patients">Patient profiles</a>
          <a href="/agency">Agency exchange</a>
          <a href="/outreach">Outreach</a>
          <a href="/reviews">System Lead reviews</a>
        </div>
      </section>
    </main>
  );
}
