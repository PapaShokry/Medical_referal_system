import { describe, expect, it } from "vitest";
import { allowedActions, isAllowed, missingFields, nextQueue } from "./lifecycle";

describe("the lifecycle table", () => {
  it("offers a notification queue the actions that belong there", () => {
    expect(allowedActions("Awaiting Patient Notification").sort()).toEqual(
      ["confirm_notification", "mark_sent", "postpone", "close", "transfer_queue"].sort(),
    );
  });

  it("refuses a confirmation from a queue the patient was never told in", () => {
    expect(isAllowed("confirm_notification", "Ready to Send")).toBe(false);
    expect(isAllowed("confirm_notification", "Awaiting Booking")).toBe(false);
  });

  it("refuses a second attendance record once the case is closed", () => {
    expect(isAllowed("attended", "Closed")).toBe(false);
    expect(isAllowed("reopen", "Follow-Up")).toBe(false);
  });

  it("refuses a booking commit from a queue that already has one", () => {
    expect(isAllowed("commit_booking", "Awaiting Patient Notification")).toBe(false);
  });

  it("moves a confirmed notification into reminders", () => {
    expect(nextQueue("confirm_notification", "Awaiting Patient Notification", {})).toBe(
      "Appointment Reminders",
    );
  });

  it("leaves a marked-sent case where it is", () => {
    expect(nextQueue("mark_sent", "Awaiting Patient Notification", {})).toBe(
      "Awaiting Patient Notification",
    );
  });

  it("reads a transfer destination from the form", () => {
    expect(
      nextQueue("transfer_queue", "Follow-Up", { target_queue: "Waiting for New Date" }),
    ).toBe("Waiting for New Date");
  });

  it("does not invent a destination when a transfer names none", () => {
    expect(nextQueue("transfer_queue", "Follow-Up", {})).toBeNull();
  });
});

describe("what an action needs", () => {
  it("asks for the confirming person's name", () => {
    expect(missingFields("confirm_notification", {})).toEqual([{ field: "confirmer_name" }]);
    expect(missingFields("confirm_notification", { confirmer_name: "أحمد" })).toEqual([]);
  });

  it("asks for the next follow-up date when the patient attended", () => {
    expect(missingFields("attended", { next_followup_date: "" })).toEqual([
      { field: "next_followup_date" },
    ]);
  });

  it("asks for a reason to close or to transfer", () => {
    expect(missingFields("close", {})).toEqual([{ field: "reason" }]);
    expect(missingFields("transfer_queue", { target_queue: "Follow-Up" })).toEqual([
      { field: "reason" },
    ]);
  });

  it("asks nothing for a failed call", () => {
    expect(missingFields("appointment_unreached", {})).toEqual([]);
  });
});
