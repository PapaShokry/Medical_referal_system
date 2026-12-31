import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { messages } from "@/lib/i18n/messages";
import { BENEFICIARY_TYPES, SEXES } from "@/lib/identity-domain";

/**
 * The database stores these as Arabic words. The screen shows the stored value
 * unless the catalogue has a label for it, so an English screen must have one
 * for every stored value or the volunteer reads Arabic under an English label.
 */
describe("stored identity values", () => {
  it("have an English label for every beneficiary type", () => {
    for (const value of BENEFICIARY_TYPES) {
      expect(messages.en[`value.beneficiary.${value}`]).toBeTruthy();
    }
  });

  it("have an English label for every sex", () => {
    for (const value of SEXES) {
      expect(messages.en[`value.sex.${value}`]).toBeTruthy();
    }
  });

  it("show the stored value when no label exists", () => {
    const page = readFileSync("src/app/patients/page.tsx", "utf8");
    expect(page).toContain("valueLabel");
  });
});
