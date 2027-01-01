"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOCALE_COOKIE, translator, type Locale } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import {
  THEME_COOKIE,
  nextThemePreference,
  type ThemePreference,
} from "@/lib/theme";

type AppShellProps = {
  children: React.ReactNode;
  pathname: string;
  role?: "volunteer" | "system_lead";
  displayName?: string;
  locale?: Locale;
  theme?: ThemePreference;
  signOutAction?: () => Promise<void>;
};

const navItems = [
  { href: "/", label: "nav.dashboard", icon: "grid" },
  { href: "/patients", label: "nav.patients", icon: "users" },
  { href: "/?view=referrals", label: "nav.referrals", icon: "file" },
  { href: "/outreach", label: "nav.followups", icon: "clock" },
  { href: "/agency", label: "nav.centers", icon: "building" },
  { href: "/reports", label: "nav.reports", icon: "chart" },
  { href: "/missing", label: "nav.missing", icon: "users" },
  { href: "/settings", label: "nav.settings", icon: "settings" },
  { href: "/support", label: "nav.support", icon: "help" },
] as const satisfies ReadonlyArray<{ href: string; label: MessageKey; icon: string }>;

function NavIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    building: <><path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M15 9h.01M9 13h.01M15 13h.01M9 17h.01M15 17h.01" /></>,
    chart: <><path d="M3 3v18h18M7 16l4-5 4 3 5-7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06-1.42 1.42-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V19.5h-2v-.08a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06-1.42-1.42.06-.06A1.65 1.65 0 0 0 9.6 15a1.65 1.65 0 0 0-1.51-1H8v-2h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06L10.63 7.7l.06.06a1.65 1.65 0 0 0 1.82.33 1.65 1.65 0 0 0 1-1.51V6.5h2v.08a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06 1.42 1.42-.06.06A1.65 1.65 0 0 0 19.4 11c.2.6.8 1 1.51 1H21v2h-.09A1.65 1.65 0 0 0 19.4 15z" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.4 9a3 3 0 1 1 4.8 2.4c-1.2.8-2.2 1.4-2.2 2.6M12 17h.01" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="nav-icon">
      {paths[name]}
    </svg>
  );
}

export function AppShell({
  children,
  pathname,
  role = "volunteer",
  displayName,
  locale = "ar",
  theme = "system",
  signOutAction,
}: AppShellProps) {
  const t = translator(locale);
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentPathname] = useState(() =>
    typeof window === "undefined" ? pathname : window.location.pathname,
  );
  const resolvedName = displayName ?? (locale === "ar" ? "مستخدم مصرح" : "Authorized User");

  function switchLanguage() {
    const next: Locale = locale === "ar" ? "en" : "ar";
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  /**
   * Steps system -> light -> dark. The attribute is set here so the change is
   * immediate, and the refresh carries the new cookie into the next page.
   */
  function switchTheme() {
    const next = nextThemePreference(theme);
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    const systemDark =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const applied = next === "system" ? (systemDark ? "dark" : "light") : next;
    document.documentElement.setAttribute("data-theme", applied);
    document.documentElement.style.colorScheme = applied;
    router.refresh();
  }

  // Only the pages that read a query parameter get a search field; a search box
  // on a page that ignores it is a control that does nothing.
  const searchesThisPage = currentPathname === "/" || currentPathname === "/patients";

  const activeClass = (href: string) =>
    currentPathname === href ||
    (currentPathname === "/" && typeof window !== "undefined" && window.location.search.includes("view=referrals") && href === "/?view=referrals")
      ? " active"
      : "";

  const visibleNav = role === "system_lead"
    ? [...navItems, { href: "/reviews", label: "nav.reviews" as MessageKey, icon: "settings" }]
    : navItems;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">{t("shell.skip")}</a>
      <button
        type="button"
        className="drawer-backdrop"
        aria-label={t("shell.closeNav")}
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside className={`sidebar${drawerOpen ? " open" : ""}`}>
        <div className="brand">
          <span className="brand-plate">
            <Image
              src="/brand/erc-lockup.png"
              alt={t("shell.org")}
              width={1600}
              height={443}
              priority
            />
          </span>
        </div>
        <nav className="primary-nav" aria-label={t("shell.nav.primary")}>
          {visibleNav.map((item) => (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              className={`nav-link${activeClass(item.href)}`}
              aria-current={activeClass(item.href) ? "page" : undefined}
              onClick={() => setDrawerOpen(false)}
            >
              <NavIcon name={item.icon} />
              <span>{t(item.label)}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-profile">
          <span className="avatar">
            {resolvedName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
          </span>
          <div>
            <strong>{resolvedName}</strong>
            <span>{role === "system_lead" ? t("shell.role.systemLead") : t("shell.role.volunteer")}</span>
          </div>
        </div>
      </aside>

      <section className="workspace">
        <header className="top-header">
          <button type="button" className="menu-button" aria-label={t("shell.openNav")} onClick={() => setDrawerOpen(true)}>
            <span />
            <span />
            <span />
          </button>
          {searchesThisPage && (
            <form className="global-search" role="search" action={currentPathname} method="get">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
              <input name="query" aria-label={t("shell.search.label")} placeholder={t("shell.search.placeholder")} />
            </form>
          )}
          <div className="header-actions">
            <span className="header-greeting">{t("shell.welcome", { name: resolvedName })}</span>
            <button type="button" className="language-button" onClick={switchLanguage} lang={locale === "ar" ? "en" : "ar"}>
              {t("shell.language")}
            </button>
            <button
              type="button"
              className="icon-button theme-button"
              onClick={switchTheme}
              aria-label={t("shell.theme.toggle", { theme: t(`shell.theme.${theme}` as never) })}
              title={t("shell.theme.toggle", { theme: t(`shell.theme.${theme}` as never) })}
            >
              {theme === "dark" ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8" /></svg>
              ) : theme === "light" ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18" fill="currentColor" stroke="none" /></svg>
              )}
            </button>
            <button type="button" className="icon-button" aria-label={t("shell.notifications")}>
              <span className="notification-dot" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
            </button>
            <details className="profile-menu">
              <summary className="header-avatar" aria-label={t("shell.profileMenu")}>
                {resolvedName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
              </summary>
              <div className="profile-menu-panel">
                <strong>{resolvedName}</strong>
                <span>{role === "system_lead" ? t("shell.role.systemLead") : t("shell.role.volunteer")}</span>
                {role === "system_lead" && <Link href="/reviews">{t("nav.reviews")}</Link>}
                {signOutAction && (
                  <form action={signOutAction}>
                    <button type="submit" className="profile-signout">{t("login.signOut")}</button>
                  </form>
                )}
              </div>
            </details>
          </div>
        </header>
        <main id="main" className="page-content">
          {children}
        </main>
      </section>
    </div>
  );
}
