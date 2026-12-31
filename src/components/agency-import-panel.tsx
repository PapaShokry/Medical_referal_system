"use client";

import { useState, useTransition } from "react";
import {
  mapColumns,
  parseCsv,
  parseRows,
  planImport,
  type ImportErrorReason,
  type OpenReferral,
} from "@/lib/agency-import";
import { commitAgencyImport, type CommitResult } from "@/app/agency/import/actions";

type Props = {
  openReferrals: OpenReferral[];
  labels: {
    choose: string;
    preview: string;
    ready: string;
    errors: string;
    commit: string;
    nothing: string;
    line: string;
    reason: string;
    detail: string;
    done: string;
    failed: string;
    reasons: Record<ImportErrorReason, string>;
  };
};

export function AgencyImportPanel({ openReferrals, labels }: Props) {
  const [plan, setPlan] = useState<ReturnType<typeof planImport> | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [result, setResult] = useState<CommitResult | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(file: File | undefined) {
    setResult(null);
    if (!file) {
      setPlan(null);
      setFileName("");
      return;
    }
    const text = await file.text();
    const table = parseCsv(text);
    if (table.length === 0) {
      setPlan({ ready: [], errors: [] });
      setFileName(file.name);
      return;
    }
    const columns = mapColumns(table[0]);
    const rows = parseRows(table.slice(1), columns);
    setPlan(planImport(rows, openReferrals));
    setFileName(file.name);
  }

  function commit() {
    if (!plan) return;
    const rows = plan.ready.map((entry) => ({
      line: entry.row.line,
      referralId: entry.referralId,
      hospital: entry.row.hospital,
      appointmentDate: entry.row.appointmentDate,
      appointmentTime: entry.row.appointmentTime,
      note: entry.row.note,
    }));
    startTransition(async () => {
      const outcome = await commitAgencyImport(rows);
      setResult(outcome);
      setPlan(null);
    });
  }

  return (
    <div>
      <label className="file-field">
        {labels.choose}
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => void onFile(event.target.files?.[0])}
        />
      </label>
      {fileName && <p className="muted">{fileName}</p>}

      {plan && (
        <>
          <p className="muted">
            {labels.ready}: {plan.ready.length} · {labels.errors}: {plan.errors.length}
          </p>

          {plan.ready.length > 0 && (
            <>
              <h3>{labels.preview}</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{labels.line}</th>
                      <th scope="col">{labels.ready}</th>
                      <th scope="col">{labels.detail}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.ready.map((entry) => (
                      <tr key={entry.row.line}>
                        <td>{entry.row.line}</td>
                        <td>{entry.row.patientId}</td>
                        <td>
                          {[entry.row.hospital, entry.row.appointmentDate, entry.row.appointmentTime]
                            .filter(Boolean)
                            .join(" · ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button type="button" className="primary-button" onClick={commit} disabled={pending}>
                {labels.commit.replace("{count}", String(plan.ready.length))}
              </button>
            </>
          )}

          {plan.errors.length > 0 && (
            <>
              <h3>{labels.errors}</h3>
              <ul className="tally-list">
                {plan.errors.map((error) => (
                  <li key={`${error.line}-${error.reason}`} className="patient-row">
                    <strong>
                      {labels.line} {error.line}
                    </strong>
                    <span>{labels.reasons[error.reason]}</span>
                    {error.detail && <span>{error.detail}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}

          {plan.ready.length === 0 && plan.errors.length === 0 && (
            <p className="muted">{labels.nothing}</p>
          )}
        </>
      )}

      {result && (
        <p className={result.failed.length > 0 ? "notice" : "success"} role="status">
          {labels.done}: {result.committed}
          {result.failed.length > 0 &&
            ` · ${labels.failed}: ${result.failed.map((failure) => `#${failure.line} ${failure.message}`).join(" · ")}`}
        </p>
      )}
    </div>
  );
}
