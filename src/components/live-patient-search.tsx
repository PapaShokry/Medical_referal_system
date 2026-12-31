"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Result = {
  id: string;
  patientNumber: string;
  name: string;
  phone: string;
  residence: string;
  openReferrals: number;
};

/**
 * Search that answers while you type. The list is fetched from the database on
 * each settled keystroke rather than filtered in the browser, so a patient who
 * is not in the fifty rows already on screen is still found. Submitting the
 * form still runs the ordinary server-side search, so nothing is lost if the
 * request fails.
 */
export function LivePatientSearch({
  defaultValue,
  labels,
}: {
  defaultValue: string;
  labels: { hint: string; empty: string; open: string; searching: string };
}) {
  const [query, setQuery] = useState(defaultValue);
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);

  function change(next: string) {
    setQuery(next);
    if (next.trim().length < 2) {
      setResults(null);
      setBusy(false);
    } else {
      setBusy(true);
    }
  }

  useEffect(() => {
    const typed = query.trim();
    if (typed.length < 2) return;
    const ticket = ++latest.current;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/patients/search?q=${encodeURIComponent(typed)}`);
        const body = (await response.json()) as { results?: Result[] };
        if (ticket === latest.current) setResults(body.results ?? []);
      } catch {
        if (ticket === latest.current) setResults(null);
      } finally {
        if (ticket === latest.current) setBusy(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="live-search">
      <input
        name="query"
        value={query}
        onChange={(event) => change(event.target.value)}
        placeholder={labels.hint}
        autoComplete="off"
        maxLength={100}
      />
      {busy && <p className="live-search-note">{labels.searching}</p>}
      {results && results.length === 0 && !busy && (
        <p className="live-search-note">{labels.empty}</p>
      )}
      {results && results.length > 0 && (
        <ul className="live-search-results">
          {results.map((result) => (
            <li key={result.id}>
              <Link href={`/patients?query=${encodeURIComponent(result.patientNumber)}`}>
                <strong>{result.name || result.patientNumber}</strong>
                <span>{result.patientNumber}</span>
                {result.phone && <span>{result.phone}</span>}
                {result.openReferrals > 0 && (
                  <span className="badge">
                    {labels.open.replace("{count}", String(result.openReferrals))}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
