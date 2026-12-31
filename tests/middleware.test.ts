import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { config } from "@/middleware";

/**
 * The middleware sends anyone without a session to /login. Public files must be
 * excluded from that, or a browser asking for an icon receives HTML. This test
 * walks public/ so a new asset cannot be added without excluding it.
 */
function publicFiles(dir = "public", acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) publicFiles(full, acc);
    else acc.push("/" + relative("public", full).split("\\").join("/"));
  }
  return acc;
}

const matcher = new RegExp(`^${config.matcher[0]}$`);

describe("middleware matcher", () => {
  it("lets the sign-in page through to the middleware", () => {
    expect(matcher.test("/login")).toBe(true);
  });

  it("still guards application routes", () => {
    for (const route of ["/", "/patients", "/reports", "/reviews", "/referrals/abc"]) {
      expect(matcher.test(route)).toBe(true);
    }
  });

  it("does not intercept any file in public/", () => {
    const files = publicFiles();
    expect(files.length).toBeGreaterThan(0);
    const intercepted = files.filter((file) => matcher.test(file));
    expect(intercepted).toEqual([]);
  });
});
