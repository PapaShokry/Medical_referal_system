/**
 * Live search: what to send to the database for each keystroke.
 *
 * Arabic names are written several ways for the same person - أ/ا, ة/ه, ى/ي,
 * with or without diacritics - so the search normalises the typed text the
 * same way the stored `name_key` was normalised, and matches on that as well
 * as on the numbers. Without this, typing a name without the hamza finds
 * nothing even though the record is there.
 */

const DIACRITICS = /[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g;
const LETTER_VARIANTS = /[\u0622\u0623\u0625\u0671\u0649\u0629]/g;
const VARIANT_MAP: Record<string, string> = {
  "\u0622": "\u0627",
  "\u0623": "\u0627",
  "\u0625": "\u0627",
  "\u0671": "\u0627",
  "\u0649": "\u064A",
  "\u0629": "\u0647",
};

export function arabicKey(value: string): string {
  return value
    .replace(DIACRITICS, "")
    .replace(LETTER_VARIANTS, (character) => VARIANT_MAP[character] ?? character)
    .replace(/\s+/g, " ")
    .trim();
}

/** PostgREST syntax characters must never reach the query as themselves. */
const POSTGREST_SYNTAX = /[(),*%"'\\]/g;

export function searchPattern(value: string): string | null {
  const cleaned = value.replace(POSTGREST_SYNTAX, " ").replace(/\s+/g, " ").trim();
  return cleaned ? `%${cleaned}%` : null;
}

export type SearchFilters = { or: string; nameKey: string | null };

/**
 * Builds the filter for one query. Numbers are matched as typed, because a
 * patient number, an ID and a phone are all digits; the name is matched twice,
 * as typed and normalised.
 */
export function liveSearchFilters(query: string): SearchFilters | null {
  const typed = query.trim();
  if (typed.length < 2) return null;

  const conditions: string[] = [];
  const digits = typed.replace(/\D/g, "");
  if (digits.length >= 2) {
    for (const column of ["patient_id", "palestinian_id", "phone", "whatsapp"]) {
      const pattern = searchPattern(digits);
      if (pattern) conditions.push(`${column}.ilike.${pattern}`);
    }
  }

  const namePattern = searchPattern(typed);
  if (namePattern) conditions.push(`name.ilike.${namePattern}`);

  const key = arabicKey(typed);
  const nameKey = key ? searchPattern(key) : null;
  if (nameKey) conditions.push(`name_key.ilike.${nameKey}`);

  if (conditions.length === 0) return null;
  return { or: conditions.join(","), nameKey };
}
