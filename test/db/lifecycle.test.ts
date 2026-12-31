import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  SYSTEM_LEAD_ID,
  VOLUNTEER_ID,
  createTestDatabase,
  seedReferral,
  seedUser,
  type TestDatabase,
} from "./harness";

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
  await seedUser(database, VOLUNTEER_ID, "volunteer");
  await seedUser(database, SYSTEM_LEAD_ID, "system_lead");
});

afterAll(async () => {
  await database.db.close();
});

async function queueOf(referralId: string): Promise<string> {
  await database.asSystem();
  const result = await database.db.query<{ queue: string }>(
    "select queue from public.referrals where id = $1",
    [referralId],
  );
  return result.rows[0].queue;
}

describe("referral lifecycle in the database", () => {
  it("moves a dispatched referral from Ready to Send into Awaiting Booking", async () => {
    await database.asSystem();
    const { referralId } = await seedReferral(database, { queue: "Ready to Send" });

    await database.asUser(VOLUNTEER_ID);
    await database.db.query("select public.apply_referral_lifecycle_action($1, $2)", [
      referralId,
      "confirm_dispatch",
    ]);

    expect(await queueOf(referralId)).toBe("Awaiting Booking");
  });

  it("refuses to commit a booking outside Awaiting Booking", async () => {
    await database.asSystem();
    const { referralId } = await seedReferral(database, { queue: "Follow-Up" });

    await database.asUser(VOLUNTEER_ID);
    await expect(
      database.db.query("select public.apply_referral_lifecycle_action($1, $2, $3::jsonb)", [
        referralId,
        "commit_booking",
        JSON.stringify({ hospital: "Synthetic Hospital", appointment_date: "2027-01-10" }),
      ]),
    ).rejects.toThrow(/Awaiting Booking/);
  });

  it("reopens a closed referral into the requested active queue and asks for review", async () => {
    await database.asSystem();
    const { referralId } = await seedReferral(database, { queue: "Closed" });

    await database.asUser(VOLUNTEER_ID);
    await database.db.query("select public.apply_referral_lifecycle_action($1, $2, $3::jsonb)", [
      referralId,
      "reopen",
      JSON.stringify({
        target_queue: "Awaiting Patient Notification",
        reason: "Agency confirmed active coordination",
        due_date: "2027-02-01",
      }),
    ]);

    // S20 sends the reopening for review; the queue moves when it is approved.
    expect(await queueOf(referralId)).toBe("Closed");

    await database.asSystem();
    const reviews = await database.db.query<{ count: number }>(
      "select count(*)::int as count from public.review_requests where referral_id = $1",
      [referralId],
    );
    expect(reviews.rows[0].count).toBe(1);
  });

  it("moves a reopened referral to the target queue when a System Lead approves", async () => {
    await database.asSystem();
    const { referralId } = await seedReferral(database, { queue: "Closed" });

    await database.asUser(VOLUNTEER_ID);
    await database.db.query("select public.apply_referral_lifecycle_action($1, $2, $3::jsonb)", [
      referralId,
      "reopen",
      JSON.stringify({
        target_queue: "Follow-Up",
        reason: "Care resumed",
        due_date: "2027-03-01",
      }),
    ]);

    await database.asSystem();
    const review = await database.db.query<{ id: string }>(
      "select id from public.review_requests where referral_id = $1",
      [referralId],
    );

    await database.asUser(SYSTEM_LEAD_ID);
    await database.db.query("select public.decide_referral_review($1, $2, $3)", [
      review.rows[0].id,
      "approved",
      "Confirmed with the agency",
    ]);

    expect(await queueOf(referralId)).toBe("Follow-Up");
  });

  it("refuses to close a referral with pending services and no written reason", async () => {
    await database.asSystem();
    const { referralId } = await seedReferral(database, {
      queue: "Follow-Up",
      pendingServices: ["MRI"],
    });

    await database.asUser(VOLUNTEER_ID);
    await expect(
      database.db.query("select public.apply_referral_lifecycle_action($1, $2)", [
        referralId,
        "close",
      ]),
    ).rejects.toThrow(/closure reason/i);
  });

  it("closes a referral with pending services, keeps the services and asks for review", async () => {
    await database.asSystem();
    const { referralId } = await seedReferral(database, {
      queue: "Follow-Up",
      pendingServices: ["MRI"],
    });

    await database.asUser(VOLUNTEER_ID);
    await database.db.query("select public.apply_referral_lifecycle_action($1, $2, $3::jsonb)", [
      referralId,
      "close",
      JSON.stringify({ reason: "Patient moved abroad, care continues elsewhere" }),
    ]);

    // S19 sends the closure for review; the queue closes when it is approved.
    expect(await queueOf(referralId)).toBe("Follow-Up");

    await database.asSystem();
    const services = await database.db.query<{ count: number }>(
      "select count(*)::int as count from public.requested_services where referral_id = $1 and pending",
      [referralId],
    );
    expect(services.rows[0].count).toBe(1);

    const review = await database.db.query<{ id: string; kind: string; status: string }>(
      "select id, kind, status from public.review_requests where referral_id = $1",
      [referralId],
    );
    expect(review.rows[0].kind).toBe("closure");
    expect(review.rows[0].status).toBe("pending");

    await database.asUser(SYSTEM_LEAD_ID);
    await database.db.query("select public.decide_referral_review($1, $2, $3)", [
      review.rows[0].id,
      "approved",
      "Care verified complete",
    ]);

    expect(await queueOf(referralId)).toBe("Closed");
  });

  it("refuses a lifecycle action from an inactive user", async () => {
    await database.asSystem();
    const inactiveId = "33333333-3333-3333-3333-333333333333";
    await seedUser(database, inactiveId, "volunteer", { active: false });
    const { referralId } = await seedReferral(database, { queue: "Ready to Send" });

    await database.asUser(inactiveId);
    await expect(
      database.db.query("select public.apply_referral_lifecycle_action($1, $2)", [
        referralId,
        "confirm_dispatch",
      ]),
    ).rejects.toThrow(/Active application user required/);
  });
});
