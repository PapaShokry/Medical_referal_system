import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  VOLUNTEER_ID,
  createTestDatabase,
  seedUser,
  type TestDatabase,
} from "./harness";

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
  await seedUser(database, VOLUNTEER_ID, "volunteer");
});

afterAll(async () => {
  await database.db.close();
});

const INTAKE_ARGS = [
  null,
  "SYNTHETIC-1001",
  "Synthetic Patient",
  "+201000000000",
  null,
  null,
  null,
  null,
  null,
  "Urgent",
  { patientId: "SYNTHETIC-1001" },
  ["MRI", "Physiotherapy"],
];

async function createReferral(overrides: Partial<Record<number, unknown>> = {}) {
  const args: unknown[] = [...INTAKE_ARGS];
  for (const [index, value] of Object.entries(overrides)) {
    args[Number(index)] = value;
  }
  return database.db.query<{ create_patient_referral: string }>(
    `select public.create_patient_referral(
       $1::uuid, $2, $3, $4, $5, $6::date, $7, $8, $9, $10, $11::jsonb, $12::text[]
     )`,
    args,
  );
}

describe("patient referral intake in the database", () => {
  it("creates a patient, a Ready to Send referral, its services and an audit event", async () => {
    await database.asUser(VOLUNTEER_ID);
    const created = await createReferral();
    const referralId = created.rows[0].create_patient_referral;

    await database.asSystem();
    const referral = await database.db.query<{ queue: string; severity: string }>(
      "select queue, severity from public.referrals where id = $1",
      [referralId],
    );
    expect(referral.rows[0]).toEqual({ queue: "Ready to Send", severity: "Urgent" });

    const services = await database.db.query<{ count: number }>(
      "select count(*)::int as count from public.requested_services where referral_id = $1 and pending",
      [referralId],
    );
    expect(services.rows[0].count).toBe(2);

    const audit = await database.db.query<{ action: string }>(
      "select action from public.audit_events where entity_id = $1",
      [referralId],
    );
    expect(audit.rows.map((row) => row.action)).toContain("referral_created");
  });

  it("refuses an intake without a patient ID", async () => {
    await database.asUser(VOLUNTEER_ID);
    await expect(createReferral({ 1: "   " })).rejects.toThrow(/patient ID is required/);
  });

  it("refuses an intake with a severity outside the three allowed values", async () => {
    await database.asUser(VOLUNTEER_ID);
    await expect(createReferral({ 1: "SYNTHETIC-1002", 9: "STAT" })).rejects.toThrow(
      /Invalid referral severity/,
    );
  });
});
