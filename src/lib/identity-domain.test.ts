import { describe, expect, it } from "vitest";
import {
  arabicComparisonKey,
  isFullArabicName,
  isValidDateOfBirth,
  isValidEgyptianMobile,
  isValidPalestinianId,
  sanitizeText,
  validateIdentity,
  type IdentityInput,
} from "./identity-domain";

const TODAY = "2026-12-31";

describe("Palestinian ID", () => {
  it("accepts the known-good value from the registration form", () => {
    expect(isValidPalestinianId("000000018")).toBe(true);
  });

  it("rejects the same value with a broken check digit", () => {
    expect(isValidPalestinianId("000000019")).toBe(false);
  });

  it("rejects the all-zero placeholder, wrong lengths and non-digits", () => {
    expect(isValidPalestinianId("000000000")).toBe(false);
    expect(isValidPalestinianId("00000001")).toBe(false);
    expect(isValidPalestinianId("0000000180")).toBe(false);
    expect(isValidPalestinianId("00000001a")).toBe(false);
  });
});

describe("Egyptian mobile", () => {
  it("accepts the four valid prefixes", () => {
    for (const phone of ["01012345678", "01112345678", "01212345678", "01512345678"]) {
      expect(isValidEgyptianMobile(phone)).toBe(true);
    }
  });

  it("rejects another prefix, a short number and a non-Egyptian one", () => {
    expect(isValidEgyptianMobile("01312345678")).toBe(false);
    expect(isValidEgyptianMobile("0101234567")).toBe(false);
    expect(isValidEgyptianMobile("+201012345678")).toBe(false);
  });
});

describe("date of birth", () => {
  it("accepts a real past date", () => {
    expect(isValidDateOfBirth("2000-01-02", TODAY)).toBe(true);
  });

  it("rejects a date in the future, an impossible day and a loose format", () => {
    expect(isValidDateOfBirth("2027-01-01", TODAY)).toBe(false);
    expect(isValidDateOfBirth("2000-02-30", TODAY)).toBe(false);
    expect(isValidDateOfBirth("02/01/2000", TODAY)).toBe(false);
  });
});

describe("Arabic full name", () => {
  it("accepts four Arabic words", () => {
    expect(isFullArabicName("اختبار ترقية روضة العبور")).toBe(true);
  });

  it("rejects three words", () => {
    expect(isFullArabicName("محمد أحمد علي")).toBe(false);
  });

  it("rejects Latin letters even when there are four words", () => {
    expect(isFullArabicName("Test Test Test Test")).toBe(false);
  });

  it("rejects digits and punctuation inside a word", () => {
    expect(isFullArabicName("محمد1 أحمد علي حسن")).toBe(false);
  });
});

describe("text sanitising", () => {
  it("strips control characters and trims", () => {
    expect(sanitizeText("  محمد\u0000 علي  ", 20)).toBe("محمد علي");
  });

  it("refuses a value over the limit instead of cutting it", () => {
    expect(() => sanitizeText("ا".repeat(11), 10)).toThrow(/longer than 10/);
  });
});

describe("Arabic comparison key", () => {
  it("collapses two spellings of the same name to one key", () => {
    expect(arabicComparisonKey("أحمد مصطفى فاطمة")).toBe(arabicComparisonKey("احمد مصطفي فاطمه"));
  });

  it("removes diacritics and tatweel", () => {
    expect(arabicComparisonKey("مُحَمَّـــد")).toBe(arabicComparisonKey("محمد"));
  });

  it("collapses repeated whitespace", () => {
    expect(arabicComparisonKey("محمد    علي")).toBe("محمد علي");
  });

  it("keeps two different names apart", () => {
    expect(arabicComparisonKey("محمد علي")).not.toBe(arabicComparisonKey("محمد حسن"));
  });
});

const VALID: IdentityInput = {
  fullName: "اختبار ترقية روضة العبور",
  palestinianId: "000000018",
  primaryPhone: "01012345678",
  secondaryPhone: "",
  dateOfBirth: "2000-01-02",
  beneficiaryType: "مصاب",
  sex: "ذكر",
  residenceCenter: "العبور",
  buildingNumber: "61",
  apartmentNumber: "1",
  age: "24",
};

describe("validateIdentity", () => {
  it("accepts a complete registration and returns its comparison key", () => {
    const result = validateIdentity(VALID, TODAY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.nameKey).toBe(arabicComparisonKey(VALID.fullName));
      expect(result.value.palestinianId).toBe("000000018");
    }
  });

  it("reports every broken field at once", () => {
    const result = validateIdentity(
      { ...VALID, fullName: "محمد علي", palestinianId: "123456789", primaryPhone: "01312345678", sex: "غير محدد" },
      TODAY,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.fullName).toBe("not-a-full-arabic-name");
      expect(result.errors.palestinianId).toBe("invalid-id");
      expect(result.errors.primaryPhone).toBe("invalid-phone");
      expect(result.errors.sex).toBe("invalid-sex");
    }
  });

  it("rejects a building number of zero and an apartment of one hundred", () => {
    const result = validateIdentity({ ...VALID, buildingNumber: "0", apartmentNumber: "100" }, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.buildingNumber).toBe("invalid-building");
      expect(result.errors.apartmentNumber).toBe("invalid-apartment");
    }
  });

  it("rejects an age above 120 and a centre that is not on the list", () => {
    const result = validateIdentity({ ...VALID, age: "121", residenceCenter: "القاهرة" }, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.age).toBe("invalid-age");
      expect(result.errors.residenceCenter).toBe("invalid-center");
    }
  });
});
