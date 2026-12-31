import Link from "next/link";

const attempts = [
  {
    patient: "Synthetic Patient A",
    patientId: "DEMO-1001",
    channel: "Phone",
    outcome: "No answer",
    when: "2026-12-31 09:40",
  },
  {
    patient: "Synthetic Patient B",
    patientId: "DEMO-1002",
    channel: "WhatsApp",
    outcome: "Sent - awaiting confirmation",
    when: "2026-12-31 10:05",
  },
] as const;

export default function OutreachPage() {
  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">ERC Referral Coordination</p>
          <h1>Outreach and follow-up</h1>
        </div>
        <Link className="topbar-link" href="/">Work queues</Link>
      </header>

      <aside className="notice" role="status">
        Prototype mode: all outreach records are synthetic. No patient messages are
        sent automatically.
      </aside>

      <section className="intake-grid">
        <article className="panel">
          <h2>Shared contact lock</h2>
          <p>
            <strong>Synthetic Patient B</strong> is linked to an active
            volunteer contact workflow.
          </p>
          <div className="status-row">
            <span className="status-ready">Locked</span>
            <span>Started 10:05 Africa/Cairo</span>
          </div>
          <button type="button" disabled>Record phone attempt</button>
          <button type="button" disabled>Open WhatsApp link</button>
        </article>

        <article className="panel">
          <h2>Recent attempts</h2>
          <div className="patient-list">
            {attempts.map((attempt) => (
              <article className="patient-row" key={attempt.patientId}>
                <strong>{attempt.patient}</strong>
                <span>{attempt.patientId}</span>
                <span>{attempt.channel}: {attempt.outcome}</span>
                <span>{attempt.when}</span>
              </article>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
