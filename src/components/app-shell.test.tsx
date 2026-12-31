import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AppShell } from "./app-shell";

describe("AppShell", () => {
  it("renders the primary navigation and marks the active route", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/patients" role="volunteer">
        <p>Patient registry</p>
      </AppShell>,
    );

    expect(html).toContain("Patient Registry");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Patient registry");
  });

  it("keeps System Lead-only destinations out of volunteer navigation", () => {
    const html = renderToStaticMarkup(
      <AppShell pathname="/reviews" role="volunteer">
        <p>Restricted</p>
      </AppShell>,
    );

    expect(html).not.toContain("System Lead reviews");
  });
});
