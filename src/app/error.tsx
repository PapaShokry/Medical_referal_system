"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { translator, type Locale } from "@/lib/i18n";

/** The error boundary has no server context, so it reads the page language. */
export default function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<Locale>("ar");

  useEffect(() => {
    const lang = document.documentElement.lang;
    if (lang === "en" || lang === "ar") setLocale(lang);
  }, []);

  const t = translator(locale);

  return (
    <section className="error-boundary" role="alert">
      <div className="error-card">
        <p className="eyebrow">{t("error.eyebrow")}</p>
        <h1>{t("error.title")}</h1>
        <p>{t("error.body")}</p>
        {error.digest && (
          <p className="muted" dir="ltr">
            {t("error.reference")}: {error.digest}
          </p>
        )}
        <div className="error-actions">
          <button type="button" className="primary-button" onClick={reset}>
            {t("error.retry")}
          </button>
          <Link href="/" className="secondary-button">
            {t("nav.dashboard")}
          </Link>
        </div>
      </div>
    </section>
  );
}
