/**
 * Dates on a screen read day first, in Arabic and in English alike: a date
 * field shows يوم/شهر/سنة and a typed 07/01/2027 means 7 January. The native
 * date input cannot do that, because it formats itself in the browser's own
 * locale, so the field is plain text and the conversion happens here.
 */

const ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const DAY_FIRST = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/;

function iso(year: string, month: string, day: string): string | null {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return null;
  }
  return `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** `07/01/2027` and `2027-01-07` both become `2027-01-07`; nonsense becomes null. */
export function parseDayFirstDate(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  if (!text) return null;
  const dayFirst = DAY_FIRST.exec(text);
  if (dayFirst) return iso(dayFirst[3], dayFirst[2], dayFirst[1]);
  const standard = ISO.exec(text);
  if (standard) return iso(standard[1], standard[2], standard[3]);
  return null;
}

/** `2027-01-07` becomes `07/01/2027`, which is what the field shows. */
export function formatDayFirstDate(value: string | null | undefined): string {
  const text = (value ?? "").trim().slice(0, 10);
  const standard = ISO.exec(text);
  if (!standard) return "";
  return `${standard[3].padStart(2, "0")}/${standard[2].padStart(2, "0")}/${standard[1]}`;
}

/**
 * A field's value as the database wants it. Text that cannot be read is passed
 * through unchanged, so the validator that owns the field reports it rather
 * than the date being quietly dropped.
 */
export function toStoredDate(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  if (!text) return null;
  return parseDayFirstDate(text) ?? text;
}
