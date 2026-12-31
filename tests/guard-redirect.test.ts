import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * A guard that redirects back to the page it guards is an infinite loop, and the
 * browser shows its own error page instead of the sign-in form. This was real:
 * opening /outreach or /settings while signed out produced ERR_TOO_MANY_REDIRECTS.
 */
const session = readFileSync("src/lib/session.ts", "utf8");

describe("requireApplicationUser", () => {
  it("sends a signed-out visitor to the sign-in page", () => {
    expect(session).toContain('redirect("/login")');
  });

  it("never redirects to the page it is guarding", () => {
    expect(session).not.toMatch(/redirect\(`\$\{returnPath\}\?error/);
  });

  it("sends a role-less account somewhere that renders the no-access screen", () => {
    expect(session).toContain('redirect("/")');
  });
});
