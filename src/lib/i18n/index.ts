import { messages, type MessageKey } from "./messages";

export type Locale = "ar" | "en";

/** Arabic is the default language; the toggle in the header switches to English. */
export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_COOKIE = "locale";

export function resolveLocale(value: string | undefined): Locale {
  return value === "en" ? "en" : value === "ar" ? "ar" : DEFAULT_LOCALE;
}

export function direction(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

/**
 * A translator for one locale. A missing Arabic key falls back to the English
 * string rather than rendering the key, so a gap shows as English in the page
 * instead of breaking it.
 */
export function translator(locale: Locale): Translate {
  return (key, vars) => {
    const template: string = messages[locale][key] ?? messages.en[key] ?? key;
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
      name in vars ? String(vars[name]) : match,
    );
  };
}

/** Latin digits for identifiers, counts and dates, whatever the language. */
export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB").format(value);
}

export function formatDate(locale: Locale, value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
