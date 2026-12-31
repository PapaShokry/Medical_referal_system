import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, direction, formatDate, formatNumber, resolveLocale, translator } from "./index";

describe("locale resolution", () => {
  it("defaults to Arabic and accepts English", () => {
    expect(DEFAULT_LOCALE).toBe("ar");
    expect(resolveLocale(undefined)).toBe("ar");
    expect(resolveLocale("en")).toBe("en");
    expect(resolveLocale("fr")).toBe("ar");
  });

  it("sets the reading direction from the language", () => {
    expect(direction("ar")).toBe("rtl");
    expect(direction("en")).toBe("ltr");
  });
});

describe("translation", () => {
  it("returns the string for the language", () => {
    expect(translator("ar")("nav.dashboard")).toBe("لوحة التحكم");
    expect(translator("en")("nav.dashboard")).toBe("Dashboard");
  });

  it("fills placeholders from the given values", () => {
    expect(translator("en")("shell.welcome", { name: "Mona" })).toBe("Welcome, Mona");
  });

  it("keeps a stored domain value readable in both languages", () => {
    expect(translator("ar")("queue.Ready to Send")).toBe("جاهزة للإرسال");
    expect(translator("en")("queue.Ready to Send")).toBe("Ready to Send");
  });
});

describe("formatting", () => {
  it("keeps Latin digits in Arabic so identifiers stay readable", () => {
    expect(formatNumber("ar", 1234)).toBe("1,234");
  });

  it("formats a date in both languages", () => {
    expect(formatDate("en", "2027-02-01")).toContain("2027");
    expect(formatDate("ar", "2027-02-01")).toContain("2027");
  });
});
