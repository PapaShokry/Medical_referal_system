import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AppShell } from "./app-shell";

describe("AppShell", () => {
  it("renders the primary navigation and marks the active route", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/patients" role="volunteer" displayName="Test Volunteer">
        <p>Patient registry</p>
      </AppShell>,
    );

    expect(html).toContain("Patient Registry");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Patient registry");
  });

  it("keeps System Lead-only destinations out of volunteer navigation", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/reviews" role="volunteer" displayName="Test Volunteer">
        <p>Restricted</p>
      </AppShell>,
    );

    expect(html).not.toContain("System Lead reviews");
  });

  it("renders the authorized display name instead of a generic identity", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/" role="volunteer" displayName="Mona Hassan">
        <p>Dashboard</p>
      </AppShell>,
    );

    expect(html).toContain("Mona Hassan");
    expect(html).not.toContain("Authorized User");
  });

  it("uses distinct operational destinations for primary navigation", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/reports" role="volunteer" displayName="Test Volunteer">
        <p>Reports</p>
      </AppShell>,
    );

    expect(html).toContain('href="/reports"');
    expect(html).toContain('class="nav-link active" aria-current="page" href="/reports"');
    expect(html).toContain('href="/agency"');
    expect(html).toContain('href="/settings"');
    expect(html).toContain('href="/support"');
  });
});
