import { describe, expect, it } from "vitest";
import { roleLabelKey, validateDisplayName } from "./profile";

describe("validateDisplayName", () => {
  it("keeps a name and collapses the spaces", () => {
    const result = validateDisplayName("  إسلام   شكري ");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe("إسلام شكري");
  });

  it("refuses an empty name", () => {
    expect(validateDisplayName("   ")).toEqual({ ok: false, error: "empty" });
  });

  it("refuses one character", () => {
    expect(validateDisplayName("م")).toEqual({ ok: false, error: "too-short" });
  });

  it("refuses a name longer than the field", () => {
    const long = "ا".repeat(61);
    expect(validateDisplayName(long)).toEqual({ ok: false, error: "too-long" });
  });

  it("refuses something that is not a name", () => {
    expect(validateDisplayName("12345")).toEqual({ ok: false, error: "not-a-name" });
    expect(validateDisplayName("a\u0000b")).toEqual({ ok: false, error: "not-a-name" });
  });

  it("accepts English and Arabic names", () => {
    expect(validateDisplayName("Test Volunteer").ok).toBe(true);
    expect(validateDisplayName("أحمد إيهاب").ok).toBe(true);
  });
});

describe("roleLabelKey", () => {
  it("labels a lead and a volunteer", () => {
    expect(roleLabelKey("system_lead")).toBe("settings.roleLead");
    expect(roleLabelKey("volunteer")).toBe("settings.roleVolunteer");
  });
});
