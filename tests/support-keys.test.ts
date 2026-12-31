import { describe, expect, it } from "vitest";
import { messages } from "@/lib/i18n/messages";
import { QUEUES } from "@/lib/referral-domain";

/** Every queue the system can put a referral in must be explainable on the help screen. */
describe("support glossary", () => {
  it("explains every queue in both languages", () => {
    for (const queue of QUEUES) {
      expect(messages.en[`queue.${queue}`]).toBeTruthy();
      expect(messages.ar[`queue.${queue}`]).toBeTruthy();
      expect(messages.en[`support.queue.${queue}`]).toBeTruthy();
      expect(messages.ar[`support.queue.${queue}`]).toBeTruthy();
    }
  });

  it("explains every queue a referral can actually be in", () => {
    expect(QUEUES.length).toBe(7);
  });
});
