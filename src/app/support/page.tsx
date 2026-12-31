import { PageHeader } from "@/components/page-header";

export default function SupportPage() {
  return (
    <main>
      <PageHeader eyebrow="Healthcare operations" title="Help & Support" />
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
