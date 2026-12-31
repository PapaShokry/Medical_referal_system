import { PageHeader } from "@/components/page-header";

export default function SettingsPage() {
  return (
    <main>
      <PageHeader eyebrow="Healthcare operations" title="Settings" />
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
