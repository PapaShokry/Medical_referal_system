import { describe, expect, it } from "vitest";
import { appliedTheme, nextThemePreference, resolveTheme } from "./theme";

describe("theme preference", () => {
  it("reads only the three known values and treats anything else as system", () => {
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("system")).toBe("system");
    expect(resolveTheme(undefined)).toBe("system");
    expect(resolveTheme("sepia")).toBe("system");
    expect(resolveTheme("")).toBe("system");
  });

  it("steps system, then light, then dark, then back to system", () => {
    expect(nextThemePreference("system")).toBe("light");
    expect(nextThemePreference("light")).toBe("dark");
    expect(nextThemePreference("dark")).toBe("system");
  });

  it("paints light until the head script has decided, and dark only when chosen", () => {
    expect(appliedTheme("system")).toBe("light");
    expect(appliedTheme("light")).toBe("light");
    expect(appliedTheme("dark")).toBe("dark");
  });

  it("never repeats a value on the way round, so every press changes the screen", () => {
    const seen = new Set<string>();
    let current = resolveTheme(undefined);
    for (let step = 0; step < 3; step += 1) {
      current = nextThemePreference(current);
      expect(seen.has(current)).toBe(false);
      seen.add(current);
    }
    expect(current).toBe("system");
  });
});
