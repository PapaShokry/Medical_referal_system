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
const INACTIVE_ID = "33333333-3333-3333-3333-333333333333";

beforeAll(async () => {
  database = await createTestDatabase();
  await seedUser(database, VOLUNTEER_ID, "volunteer");
  await seedUser(database, SYSTEM_LEAD_ID, "system_lead");
  await seedUser(database, INACTIVE_ID, "volunteer", { active: false });
});

afterAll(async () => {
  await database.db.close();
});

describe("patient identity guard", () => {
  it("refuses a volunteer's change to a protected identity field", async () => {
    await database.asSystem();
    const { patientId } = await seedReferral(database, { queue: "Ready to Send" });

    await database.asUser(VOLUNTEER_ID);
    await expect(
      database.db.query("update public.patients set name = $1 where id = $2", [
        "Different Name",
        patientId,
      ]),
    ).rejects.toThrow(/Protected identity fields require System Lead approval/);
  });

  it("lets a volunteer correct contact details", async () => {
    await database.asSystem();
    const { patientId } = await seedReferral(database, { queue: "Ready to Send" });

    await database.asUser(VOLUNTEER_ID);
    await database.db.query("update public.patients set residence = $1 where id = $2", [
      "Synthetic Residence",
      patientId,
    ]);

    await database.asSystem();
    const result = await database.db.query<{ residence: string }>(
      "select residence from public.patients where id = $1",
      [patientId],
    );
    expect(result.rows[0].residence).toBe("Synthetic Residence");
  });

  it("lets a System Lead change a protected identity field", async () => {
    await database.asSystem();
    const { patientId } = await seedReferral(database, { queue: "Ready to Send" });

    await database.asUser(SYSTEM_LEAD_ID);
    await database.db.query("update public.patients set name = $1 where id = $2", [
      "Corrected Name",
      patientId,
    ]);

    await database.asSystem();
    const result = await database.db.query<{ name: string }>(
      "select name from public.patients where id = $1",
      [patientId],
    );
    expect(result.rows[0].name).toBe("Corrected Name");
  });
});

describe("row-level security", () => {
  it("shows an active volunteer the referrals", async () => {
    await database.asSystem();
    await seedReferral(database, { queue: "Ready to Send" });

    await database.asUser(VOLUNTEER_ID);
    const result = await database.db.query<{ count: number }>(
      "select count(*)::int as count from public.referrals",
    );
    expect(result.rows[0].count).toBeGreaterThan(0);
  });

  it("shows an inactive user no referrals at all", async () => {
    await database.asSystem();
    await seedReferral(database, { queue: "Ready to Send" });

    await database.asUser(INACTIVE_ID);
    const result = await database.db.query<{ count: number }>(
      "select count(*)::int as count from public.referrals",
    );
    expect(result.rows[0].count).toBe(0);
  });
});
