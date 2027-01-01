export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">جارٍ تحميل التبادل مع الجهات — Loading the agency exchange</span>
      <header className="page-heading" aria-hidden="true">
        <div>
          <span className="skeleton-line is-eyebrow" />
          <span className="skeleton-line is-title" />
        </div>
        <span className="skeleton-block" />
      </header>
      <section className="skeleton-grid" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <article className="skeleton-card" key={index}>
            <span className="skeleton-circle" />
            <div className="skeleton-card-body">
              <span className="skeleton-line is-medium" />
              <span className="skeleton-line is-short" />
            </div>
          </article>
        ))}
      </section>
      <section className="panel" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="skeleton-row" key={index}>
            <span className="skeleton-circle" style={{ width: 34, height: 34 }} />
            <div className="skeleton-row-text">
              <span className="skeleton-line is-long" />
              <span className="skeleton-line is-short" />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
