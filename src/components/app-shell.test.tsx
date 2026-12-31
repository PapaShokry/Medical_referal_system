import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "./app-shell";

// The shell switches language by refreshing the route; the router is a
// framework boundary, so it is the one thing stubbed here.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

describe("AppShell", () => {
  it("renders the primary navigation and marks the active route", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/patients" role="volunteer" displayName="Test Volunteer" locale="en">
        <p>Patient registry</p>
      </AppShell>,
    );

    expect(html).toContain("Patient Registry");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Patient registry");
  });

  it("keeps System Lead-only destinations out of volunteer navigation", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/reviews" role="volunteer" displayName="Test Volunteer" locale="en">
        <p>Restricted</p>
      </AppShell>,
    );

    expect(html).not.toContain("System Lead reviews");
  });

  it("renders the authorized display name instead of a generic identity", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/" role="volunteer" displayName="Mona Hassan" locale="en">
        <p>Dashboard</p>
      </AppShell>,
    );

    expect(html).toContain("Mona Hassan");
    expect(html).not.toContain("Authorized User");
  });

  it("renders the navigation in Arabic when Arabic is the language", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/patients" role="volunteer" displayName="مستخدم" locale="ar">
        <p>السجل</p>
      </AppShell>,
    );

    expect(html).toContain("سجل المرضى");
    expect(html).toContain("لوحة التحكم");
    expect(html).toContain("English");
  });

  it("uses distinct operational destinations for primary navigation", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/reports" role="volunteer" displayName="Test Volunteer" locale="en">
        <p>Reports</p>
      </AppShell>,
    );

    expect(html).toContain('href="/reports"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/agency"');
    expect(html).toContain('href="/settings"');
    expect(html).toContain('href="/support"');
  });
});
