"use client";

import Link from "next/link";
import { useState } from "react";

type AppShellProps = {
  children: React.ReactNode;
  pathname: string;
  role?: "volunteer" | "system_lead";
  displayName?: string;
};

const navItems = [
  { href: "/", label: "Dashboard", icon: "grid" },
  { href: "/patients", label: "Patient Registry", icon: "users" },
  { href: "/?view=referrals", label: "Referrals", icon: "file" },
  { href: "/outreach", label: "Follow-ups", icon: "clock" },
  { href: "/agency", label: "Medical Centers", icon: "building" },
  { href: "/reports", label: "Reports & Analytics", icon: "chart" },
  { href: "/settings", label: "Settings", icon: "settings" },
  { href: "/support", label: "Help & Support", icon: "help" },
] as const;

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
  displayName = "Authorized User",
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [arabic, setArabic] = useState(false);
  const [currentPathname] = useState(() =>
    typeof window === "undefined" ? pathname : window.location.pathname,
  );

  function switchLanguage() {
    const next = !arabic;
    setArabic(next);
    document.documentElement.lang = next ? "ar" : "en";
    document.documentElement.dir = next ? "rtl" : "ltr";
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
    ? [...navItems, { href: "/reviews", label: "System Lead reviews", icon: "settings" } as const]
    : navItems;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Close navigation"
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside className={`sidebar${drawerOpen ? " open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">ERC</span>
          <div>
            <strong>ERC</strong>
            <span>Referral System</span>
          </div>
        </div>
        <nav className="primary-nav" aria-label="Primary navigation">
          {visibleNav.map((item) => (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              className={`nav-link${activeClass(item.href)}`}
              aria-current={activeClass(item.href) ? "page" : undefined}
              onClick={() => setDrawerOpen(false)}
            >
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-profile">
          <span className="avatar">
            {displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
          </span>
          <div>
            <strong>{displayName}</strong>
            <span>{role === "system_lead" ? "System Lead" : "Operational Volunteer"}</span>
          </div>
        </div>
      </aside>

      <section className="workspace">
        <header className="top-header">
          <button type="button" className="menu-button" aria-label="Open navigation" onClick={() => setDrawerOpen(true)}>
            <span />
            <span />
            <span />
          </button>
          {searchesThisPage && (
            <form className="global-search" role="search" action={currentPathname} method="get">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
              <input name="query" aria-label="Search this page" placeholder="Search patients or referrals" />
            </form>
          )}
          <div className="header-actions">
            <span className="header-greeting">Welcome, {displayName}</span>
            <button type="button" className="language-button" onClick={switchLanguage}>
              {arabic ? "English" : "العربية"}
            </button>
            <button type="button" className="icon-button" aria-label="Notifications">
              <span className="notification-dot" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
            </button>
            <details className="profile-menu">
              <summary className="header-avatar" aria-label="Open profile menu">
                {displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
              </summary>
              <div className="profile-menu-panel">
                <strong>{displayName}</strong>
                <span>{role === "system_lead" ? "System Lead" : "Operational Volunteer"}</span>
                {role === "system_lead" && <Link href="/reviews">System Lead reviews</Link>}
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
