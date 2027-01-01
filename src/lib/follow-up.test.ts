import { describe, expect, it } from "vitest";
import { validateFollowUp } from "./follow-up";

const base = {
  healthStatus: "Better",
  needsMoreCare: false,
  nextFollowupDate: null,
  complaints: null,
  notes: null,
};

describe("the follow-up survey", () => {
  it("accepts a patient who is better and needs nothing more", () => {
    expect(validateFollowUp(base).ok).toBe(true);
  });

  it("needs a next date when more care is required", () => {
    const result = validateFollowUp({ ...base, needsMoreCare: true });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("next-required");
  });

  it("accepts more care with a date, read day first", () => {
    const result = validateFollowUp({
      ...base,
      needsMoreCare: true,
      nextFollowupDate: "20/02/2027",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.nextFollowupDate).toBe("2027-02-20");
  });

  it("refuses a status it does not know", () => {
    const result = validateFollowUp({ ...base, healthStatus: "fine" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("status");
  });

  it("refuses an unreadable date", () => {
    const result = validateFollowUp({ ...base, nextFollowupDate: "soon" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("date");
  });
});
