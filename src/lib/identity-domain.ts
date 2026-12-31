/**
 * Identity rules for a referral's patient, ported from the Egyptian Red
 * Crescent's registration form so the application validates the same things the
 * spreadsheet did. The lists are the form's own lists, not invented ones.
 */

export const RESIDENCE_CENTERS = [
  "العبور",
  "كفر طهرمس",
  "الخيالة",
  "نزل البوريفاج بورسعيد",
  "نزل اسيوط",
  "نزل المعتمدية الغربية",
  "السبيل العريش",
  "نزل الاتحاد بالعريش",
  "الشيخ زويد",
  "استشفاء بير العبد",
  "نزل التضامن بقنا",
] as const;

export const BENEFICIARY_TYPES = ["مصاب", "مرافق"] as const;

export const SEXES = ["أنثى", "ذكر"] as const;

export const FIELD_LIMITS = {
  name: 160,
  id: 9,
  building: 3,
  apartment: 2,
  phone: 11,
  beneficiaryType: 20,
  dateOfBirth: 10,
  age: 3,
  sex: 10,
} as const;

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/g;

/**
 * Strips control characters, trims, and refuses a value longer than the field
 * allows. A refusal is an error rather than a silent truncation, so a cut name
 * never reaches the database looking complete.
 */
export function sanitizeText(value: string | null | undefined, maxLength: number): string {
  const cleaned = String(value ?? "").replace(CONTROL_CHARACTERS, "").trim();
  if (cleaned.length > maxLength) {
    throw new Error(`A value longer than ${maxLength} characters is not allowed`);
  }
  return cleaned;
}

/**
 * A Palestinian ID is nine digits, is not the all-zero placeholder, and carries
 * a Luhn check digit with the weights the form uses: each product above nine has
 * nine subtracted, and the total must divide by ten.
 */
export function isValidPalestinianId(value: string): boolean {
  if (!/^[0-9]{9}$/.test(value) || value === "000000000") return false;
  const weights = [1, 2, 1, 2, 1, 2, 1, 2, 1];
  let total = 0;
  for (let index = 0; index < 9; index += 1) {
    const product = Number(value[index]) * weights[index];
    total += product > 9 ? product - 9 : product;
  }
  return total % 10 === 0;
}

/** An Egyptian mobile starts 010, 011, 012 or 015 and carries eleven digits. */
export function isValidEgyptianMobile(value: string): boolean {
  return /^01[0125][0-9]{8}$/.test(value);
}

/**
 * A date of birth is a real calendar date in `yyyy-mm-dd`, and it is not in the
 * future on the Cairo calendar. `todayIso` is passed in rather than read from the
 * clock so the rule is testable.
 */
export function isValidDateOfBirth(value: string, todayIso: string): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  const real = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return real && value <= todayIso;
}

const ARABIC_LETTERS_ONLY = /^[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]+$/;

/**
 * A full Arabic name: at least four words, every word made of Arabic letters.
 * Latin letters, digits and punctuation are refused rather than merely counted,
 * so "Test Test Test Test" cannot pass as الاسم الرباعي.
 */
export function isFullArabicName(value: string): boolean {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length < 4) return false;
  return words.every((word) => ARABIC_LETTERS_ONLY.test(word));
}

/**
 * A comparison key for duplicate detection, never for storage.
 *
 * Diacritics and tatweel are removed, the alef forms are unified to a bare alef,
 * alef maqsura becomes yaa, taa marbuta becomes haa, and whitespace collapses.
 * The stored name keeps exactly what was typed.
 */
export function arabicComparisonKey(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export type IdentityInput = {
  fullName: string;
  palestinianId: string;
  primaryPhone: string;
  secondaryPhone?: string;
  dateOfBirth: string;
  beneficiaryType: string;
  sex: string;
  residenceCenter: string;
  buildingNumber: string;
  apartmentNumber: string;
  age: string;
};

export type IdentityValidation =
  | { ok: true; value: IdentityInput & { nameKey: string } }
  | { ok: false; errors: Partial<Record<keyof IdentityInput, string>> };

/** Validates one registration in the order the form presents it. */
export function validateIdentity(input: IdentityInput, todayIso: string): IdentityValidation {
  const errors: Partial<Record<keyof IdentityInput, string>> = {};
  const clean = (value: string, max: number, field: keyof IdentityInput) => {
    try {
      return sanitizeText(value, max);
    } catch {
      errors[field] = "too-long";
      return "";
    }
  };

  const fullName = clean(input.fullName, FIELD_LIMITS.name, "fullName");
  const palestinianId = clean(input.palestinianId, FIELD_LIMITS.id, "palestinianId");
  const primaryPhone = clean(input.primaryPhone, FIELD_LIMITS.phone, "primaryPhone");
  const secondaryPhone = clean(input.secondaryPhone ?? "", FIELD_LIMITS.phone, "secondaryPhone");
  const dateOfBirth = clean(input.dateOfBirth, FIELD_LIMITS.dateOfBirth, "dateOfBirth");
  const beneficiaryType = clean(input.beneficiaryType, FIELD_LIMITS.beneficiaryType, "beneficiaryType");
  const sex = clean(input.sex, FIELD_LIMITS.sex, "sex");
  const residenceCenter = clean(input.residenceCenter, 80, "residenceCenter");
  const buildingNumber = clean(input.buildingNumber, FIELD_LIMITS.building, "buildingNumber");
  const apartmentNumber = clean(input.apartmentNumber, FIELD_LIMITS.apartment, "apartmentNumber");
  const age = clean(input.age, FIELD_LIMITS.age, "age");

  if (!errors.fullName && !isFullArabicName(fullName)) errors.fullName = "not-a-full-arabic-name";
  if (!errors.palestinianId && !isValidPalestinianId(palestinianId)) errors.palestinianId = "invalid-id";
  if (!errors.primaryPhone && !isValidEgyptianMobile(primaryPhone)) errors.primaryPhone = "invalid-phone";
  if (secondaryPhone && !isValidEgyptianMobile(secondaryPhone)) errors.secondaryPhone = "invalid-phone";
  if (!errors.dateOfBirth && !isValidDateOfBirth(dateOfBirth, todayIso)) errors.dateOfBirth = "invalid-date";
  if (!(BENEFICIARY_TYPES as readonly string[]).includes(beneficiaryType)) errors.beneficiaryType = "invalid-type";
  if (!(SEXES as readonly string[]).includes(sex)) errors.sex = "invalid-sex";
  if (!(RESIDENCE_CENTERS as readonly string[]).includes(residenceCenter)) errors.residenceCenter = "invalid-center";
  if (!/^[0-9]{1,3}$/.test(buildingNumber) || Number(buildingNumber) < 1 || Number(buildingNumber) > 999) {
    errors.buildingNumber = "invalid-building";
  }
  if (!/^[0-9]{1,2}$/.test(apartmentNumber) || Number(apartmentNumber) < 1 || Number(apartmentNumber) > 99) {
    errors.apartmentNumber = "invalid-apartment";
  }
  if (!/^[0-9]{1,3}$/.test(age) || Number(age) < 0 || Number(age) > 120) errors.age = "invalid-age";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      fullName,
      palestinianId,
      primaryPhone,
      secondaryPhone,
      dateOfBirth,
      beneficiaryType,
      sex,
      residenceCenter,
      buildingNumber,
      apartmentNumber,
      age,
      nameKey: arabicComparisonKey(fullName),
    },
  };
}

/**
 * Today on the Cairo calendar as `yyyy-mm-dd`. The rules are written against the
 * Cairo day, so the clock is read there rather than on the server's own zone.
 */
export function cairoToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
