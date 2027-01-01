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

describe("wiring", () => {
  it("routes the eight stage actions to their own function and the rest to the original", async () => {
    const { usesStageFunction, LIFECYCLE_ACTIONS } = await import("./lifecycle");
    const stage = LIFECYCLE_ACTIONS.filter((action) => usesStageFunction(action));
    expect(stage.sort()).toEqual(
      [
        "mark_sent",
        "confirm_notification",
        "appointment_unreached",
        "attended",
        "did_not_attend",
        "agency_check",
        "follow_up_check",
        "transfer_queue",
      ].sort(),
    );
    for (const action of ["confirm_dispatch", "commit_booking", "postpone", "close", "reopen"]) {
      expect(usesStageFunction(action as never)).toBe(false);
    }
  });

  it("never offers an action from a queue the table excludes", async () => {
    const { allowedActions, LIFECYCLE, LIFECYCLE_ACTIONS } = await import("./lifecycle");
    const queues = [
      "Ready to Send",
      "Awaiting Booking",
      "Awaiting Patient Notification",
      "Appointment Reminders",
      "Follow-Up",
      "Waiting for New Date",
      "Closed",
    ];
    for (const queue of queues) {
      for (const action of allowedActions(queue)) {
        expect(LIFECYCLE[action].from).toContain(queue);
      }
      for (const action of LIFECYCLE_ACTIONS) {
        if (!LIFECYCLE[action].from.includes(queue as never)) {
          expect(allowedActions(queue)).not.toContain(action);
        }
      }
    }
  });

  it("has a label for every action in both languages", async () => {
    const { messages } = await import("./i18n/messages");
    const { LIFECYCLE_ACTIONS } = await import("./lifecycle");
    for (const action of LIFECYCLE_ACTIONS) {
      expect(messages.en[`referral.action.${action}` as never]).toBeTruthy();
      expect(messages.ar[`referral.action.${action}` as never]).toBeTruthy();
    }
  });
});
