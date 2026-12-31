import { describe, expect, it } from "vitest";
import { formatDayFirstDate, parseDayFirstDate, toStoredDate } from "./dates";

describe("parseDayFirstDate", () => {
  it("reads a day-first date as day then month", () => {
    expect(parseDayFirstDate("07/01/2027")).toBe("2027-01-07");
    expect(parseDayFirstDate("7/1/2027")).toBe("2027-01-07");
    expect(parseDayFirstDate("31/12/2026")).toBe("2026-12-31");
  });

  it("accepts a date already in the stored shape", () => {
    expect(parseDayFirstDate("2027-01-07")).toBe("2027-01-07");
  });

  it("accepts dots and dashes as separators", () => {
    expect(parseDayFirstDate("07.01.2027")).toBe("2027-01-07");
    expect(parseDayFirstDate("07-01-2027")).toBe("2027-01-07");
  });

  it("refuses a day that does not exist in that month", () => {
    expect(parseDayFirstDate("31/02/2027")).toBeNull();
    expect(parseDayFirstDate("00/01/2027")).toBeNull();
    expect(parseDayFirstDate("07/13/2027")).toBeNull();
  });

  it("refuses words and empty input", () => {
    expect(parseDayFirstDate("next Tuesday")).toBeNull();
    expect(parseDayFirstDate("")).toBeNull();
    expect(parseDayFirstDate(null)).toBeNull();
  });

  it("keeps a leap day in a leap year", () => {
    expect(parseDayFirstDate("29/02/2028")).toBe("2028-02-29");
    expect(parseDayFirstDate("29/02/2027")).toBeNull();
  });
});

describe("formatDayFirstDate", () => {
  it("shows a stored date the way the field reads it", () => {
    expect(formatDayFirstDate("2027-01-07")).toBe("07/01/2027");
  });

  it("shows nothing for a value it cannot read", () => {
    expect(formatDayFirstDate("soon")).toBe("");
  });
});

describe("toStoredDate", () => {
  it("converts a typed date", () => {
    expect(toStoredDate("07/01/2027")).toBe("2027-01-07");
  });

  it("passes unreadable text through so the field's own validator reports it", () => {
    expect(toStoredDate("next Tuesday")).toBe("next Tuesday");
  });

  it("treats an empty field as no date", () => {
    expect(toStoredDate("  ")).toBeNull();
  });
});
