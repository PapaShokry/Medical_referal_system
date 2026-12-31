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

describe("Palestinian identity in the database", () => {
  it("accepts the known-good ID and computes a name key", async () => {
    await database.asSystem();
    const patient = await database.db.query<{ name_key: string }>(
      `insert into public.patients (patient_id, name, palestinian_id)
       values ($1, $2, $3) returning name_key`,
      ["SYNTH-ID-1", "أحمد مصطفى فاطمة", "000000018"],
    );
    expect(patient.rows[0].name_key).toBe("احمد مصطفي فاطمه");
  });

  it("refuses an ID whose check digit is wrong", async () => {
    await database.asSystem();
    await expect(
      database.db.query(
        "insert into public.patients (patient_id, palestinian_id) values ($1, $2)",
        ["SYNTH-ID-2", "000000019"],
      ),
    ).rejects.toThrow(/patients_palestinian_id_valid/);
  });

  it("gives two spellings of one name the same key", async () => {
    await database.asSystem();
    const first = await database.db.query<{ name_key: string }>(
      "insert into public.patients (patient_id, name) values ($1, $2) returning name_key",
      ["SYNTH-ID-3", "أحمد مصطفى"],
    );
    const second = await database.db.query<{ name_key: string }>(
      "insert into public.patients (patient_id, name) values ($1, $2) returning name_key",
      ["SYNTH-ID-4", "احمد مصطفي"],
    );
    expect(first.rows[0].name_key).toBe(second.rows[0].name_key);
  });

  it("stores the Palestinian ID when the intake RPC creates the patient", async () => {
    await database.asUser(VOLUNTEER_ID);
    const created = await database.db.query<{ create_patient_referral: string }>(
      `select public.create_patient_referral(
         null, $1, $2, $3, $4, $5::date, null, null, null, $6, $7::jsonb, $8::text[], $9
       )`,
      [
        "SYNTH-ID-5",
        "سالم عبد الله حسن",
        "01012345678",
        "ذكر",
        "1990-05-04",
        "Routine",
        JSON.stringify({ patientId: "SYNTH-ID-5" }),
        ["MRI"],
        "000000018",
      ],
    );
    const referralId = created.rows[0].create_patient_referral;

    await database.asSystem();
    const patient = await database.db.query<{ palestinian_id: string; name_key: string }>(
      `select p.palestinian_id, p.name_key
         from public.patients p
         join public.referrals r on r.patient_id = p.id
        where r.id = $1`,
      [referralId],
    );
    expect(patient.rows[0].palestinian_id).toBe("000000018");
    expect(patient.rows[0].name_key).toBe("سالم عبد الله حسن");
  });

  it("refuses an invalid Palestinian ID through the RPC", async () => {
    await database.asUser(VOLUNTEER_ID);
    await expect(
      database.db.query(
        `select public.create_patient_referral(
           null, $1, $2, $3, $4, $5::date, null, null, null, $6, $7::jsonb, $8::text[], $9
         )`,
        [
          "SYNTH-ID-6",
          "سالم عبد الله حسن",
          "01012345678",
          "ذكر",
          "1990-05-04",
          "Routine",
          JSON.stringify({ patientId: "SYNTH-ID-6" }),
          [],
          "123456789",
        ],
      ),
    ).rejects.toThrow(/Invalid Palestinian ID/);
  });
});
