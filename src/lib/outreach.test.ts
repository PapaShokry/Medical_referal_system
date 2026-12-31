import { describe, expect, it } from "vitest";
import {
  leaseStatus,
  needsContact,
  normalizeEgyptianPhone,
  renderTemplate,
  whatsappLink,
} from "./outreach";

describe("normalizeEgyptianPhone", () => {
  it("turns a local mobile number into the international form WhatsApp needs", () => {
    expect(normalizeEgyptianPhone("01037688239")).toBe("201037688239");
  });

  it("ignores spaces, dashes and brackets", () => {
    expect(normalizeEgyptianPhone("0103 768-8239")).toBe("201037688239");
    expect(normalizeEgyptianPhone("(010) 3768 8239")).toBe("201037688239");
  });

  it("leaves an already international number alone", () => {
    expect(normalizeEgyptianPhone("+20 103 768 8239")).toBe("201037688239");
    expect(normalizeEgyptianPhone("201037688239")).toBe("201037688239");
  });

  it("adds the country code to a number written without the leading zero", () => {
    expect(normalizeEgyptianPhone("1037688239")).toBe("201037688239");
  });

  it("returns nothing for an empty value", () => {
    expect(normalizeEgyptianPhone(null)).toBe("");
    expect(normalizeEgyptianPhone("  ")).toBe("");
  });
});

describe("whatsappLink", () => {
  it("builds a chat link and encodes the message", () => {
    const link = whatsappLink("01037688239", "موعدك غداً الساعة 10:00");
    expect(link?.startsWith("https://wa.me/201037688239?text=")).toBe(true);
    expect(link).not.toContain(" ");
  });

  it("returns a plain link when there is no message", () => {
    expect(whatsappLink("01037688239")).toBe("https://wa.me/201037688239");
  });

  it("returns null when there is no usable number", () => {
    expect(whatsappLink(null)).toBeNull();
    expect(whatsappLink("")).toBeNull();
  });
});

describe("renderTemplate", () => {
  it("fills every placeholder the spec defines", () => {
    const message = renderTemplate(
      "مرحباً {{patient_name}}، موعدك في {{hospital_name}} يوم {{appointment_date}} الساعة {{appointment_time}}، التخصص {{specialty}}. {{instructions}}",
      {
        patientName: "محمد",
        hospital: "مستشفى شبرا العام",
        appointmentDate: "2027-01-07",
        appointmentTime: "10:30",
        speciality: "عظام",
        instructions: "أحضر التقرير",
      },
    );
    expect(message).toContain("مرحباً محمد،");
    expect(message).toContain("مستشفى شبرا العام");
    expect(message).not.toContain("{{");
  });

  it("leaves a placeholder visible when its value is missing", () => {
    expect(renderTemplate("موعدك {{appointment_date}}", { appointmentDate: null })).toBe(
      "موعدك {{appointment_date}}",
    );
  });
});

describe("leaseStatus", () => {
  const now = new Date("2026-12-31T12:05:00Z");

  it("is free when nobody holds it", () => {
    expect(leaseStatus(null, "me", now)).toEqual({ heldBy: null, minutesLeft: 0, available: true });
  });

  it("blocks a second volunteer while the five minutes run", () => {
    const status = leaseStatus(
      { ownerId: "other", ownerName: "Mona", startedAt: "2026-12-31T12:02:00Z" },
      "me",
      now,
    );
    expect(status.available).toBe(false);
    expect(status.heldBy).toBe("Mona");
    expect(status.minutesLeft).toBe(2);
  });

  it("lets the holder keep logging contact", () => {
    const status = leaseStatus(
      { ownerId: "me", ownerName: "Me", startedAt: "2026-12-31T12:02:00Z" },
      "me",
      now,
    );
    expect(status.available).toBe(true);
  });

  it("expires after five minutes and frees the patient", () => {
    const status = leaseStatus(
      { ownerId: "other", ownerName: "Mona", startedAt: "2026-12-31T11:59:00Z" },
      "me",
      now,
    );
    expect(status.available).toBe(true);
    expect(status.minutesLeft).toBe(0);
  });
});

describe("needsContact", () => {
  it("covers the queues that wait on a person", () => {
    expect(needsContact("Follow-Up")).toBe(true);
    expect(needsContact("Appointment Reminders")).toBe(true);
  });

  it("excludes queues that wait on the agency", () => {
    expect(needsContact("Awaiting Booking")).toBe(false);
    expect(needsContact("Closed")).toBe(false);
  });
});
