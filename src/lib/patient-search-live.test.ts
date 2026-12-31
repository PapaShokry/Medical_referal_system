import { describe, expect, it } from "vitest";
import { arabicKey, liveSearchFilters } from "./patient-search-live";

describe("arabicKey", () => {
  it("treats hamza, taa marbuta and alef maqsura as their plain letters", () => {
    expect(arabicKey("أحمد")).toBe(arabicKey("احمد"));
    expect(arabicKey("فاطمة")).toBe(arabicKey("فاطمه"));
    expect(arabicKey("مصطفى")).toBe(arabicKey("مصطفي"));
  });

  it("drops diacritics and tatweel", () => {
    expect(arabicKey("مُحَمَّد")).toBe("محمد");
    expect(arabicKey("محـــمد")).toBe("محمد");
  });

  it("collapses whitespace", () => {
    expect(arabicKey("  محمد   ناجي ")).toBe("محمد ناجي");
  });
});

describe("liveSearchFilters", () => {
  it("searches numbers in every numeric column", () => {
    const filters = liveSearchFilters("0103");
    expect(filters?.or).toContain("patient_id.ilike.%0103%");
    expect(filters?.or).toContain("palestinian_id.ilike.%0103%");
    expect(filters?.or).toContain("phone.ilike.%0103%");
  });

  it("searches a name as typed and normalised", () => {
    const filters = liveSearchFilters("أحمد");
    expect(filters?.or).toContain("name.ilike.%أحمد%");
    expect(filters?.or).toContain("name_key.ilike.%احمد%");
  });

  it("does nothing for a single character, so the table is not swept on every keystroke", () => {
    expect(liveSearchFilters("م")).toBeNull();
    expect(liveSearchFilters(" ")).toBeNull();
  });

  it("strips characters that would change the query", () => {
    const filters = liveSearchFilters('احمد),name.ilike.%');
    expect(filters?.or).not.toContain(")");
    expect(filters?.or?.split(",").every((part) => /^[a-z_]+\.ilike\./.test(part))).toBe(true);
  });
});
