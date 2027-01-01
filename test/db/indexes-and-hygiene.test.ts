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
const PROVISIONED_ID = "44444444-4444-4444-4444-444444444444";

const EXPECTED_INDEXES = [
  "audit_events_actor_id_idx",
  "bookings_referral_id_revision_date_idx",
  "contact_attempts_actor_id_idx",
  "contact_attempts_patient_id_idx",
  "contact_attempts_referral_id_created_at_idx",
  "contact_locks_owner_id_idx",
  "contact_locks_referral_id_idx",
  "import_batches_actor_id_idx",
  "referrals_patient_id_idx",
  "requested_services_referral_id_idx",
  "review_requests_referral_id_idx",
  "review_requests_requested_by_idx",
  "review_requests_reviewed_by_idx",
  "referrals_queue_severity_updated_at_idx",
  "audit_events_entity_created_at_idx",
  "review_requests_status_created_at_idx",
] as const;

beforeAll(async () => {
  database = await createTestDatabase();
  await seedUser(database, VOLUNTEER_ID, "volunteer", { displayName: "Synthetic Volunteer" });
  await seedUser(database, SYSTEM_LEAD_ID, "system_lead", { displayName: "Synthetic Lead" });
  await seedUser(database, INACTIVE_ID, "volunteer", {
    active: false,
    displayName: "Synthetic Inactive",
  });
});

afterAll(async () => {
  await database.db.close();
});

describe("performance indexes", () => {
  it("creates every foreign-key and hot-path operational index in pg_indexes", async () => {
    await database.asSystem();
    const result = await database.db.query<{ indexname: string }>(
      `select indexname
         from pg_indexes
        where schemaname = 'public'
          and indexname = any($1::text[])`,
      [EXPECTED_INDEXES],
    );
    const present = new Set(result.rows.map((row) => row.indexname));
    for (const expected of EXPECTED_INDEXES) {
      expect(present.has(expected), `missing index ${expected}`).toBe(true);
    }
  });

  it("leaves zero unindexed foreign keys across the public schema", async () => {
    await database.asSystem();
    const result = await database.db.query<{ table_name: string; constraint_name: string }>(
      `select c.conrelid::regclass::text as table_name,
              c.conname as constraint_name
         from pg_constraint c
         join pg_namespace n on n.oid = c.connamespace
        where n.nspname = 'public'
          and c.contype = 'f'
          and not exists (
            select 1
              from pg_index i
             where i.indrelid = c.conrelid
               and i.indisvalid
               and i.indpred is null
               and (string_to_array(i.indkey::text, ' ')::int2[])[1:array_length(c.conkey, 1)]
                   = c.conkey::int2[]
          )`,
    );
    expect(result.rows).toEqual([]);
  });
});

describe("function search_path hardening", () => {
  it("pins search_path on every public schema function including the three identity functions", async () => {
    await database.asSystem();
    const result = await database.db.query<{ proname: string; proconfig: string[] | null }>(
      `select p.proname, p.proconfig
         from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'`,
    );

    const byName = new Map(result.rows.map((row) => [row.proname, row.proconfig ?? []]));
    for (const fn of ["is_valid_palestinian_id", "arabic_name_key", "set_patient_name_key"]) {
      const config = byName.get(fn);
      expect(config, `expected function ${fn} to exist`).toBeDefined();
      expect(
        config!.some((entry) => entry === "search_path=" || entry === 'search_path=""'),
        `expected ${fn} to pin search_path = '' (got ${JSON.stringify(config)})`,
      ).toBe(true);
    }

    const unpinned = result.rows.filter(
      (row) => !(row.proconfig ?? []).some((entry) => entry.startsWith("search_path=")),
    );
    expect(unpinned).toEqual([]);
  });

  it("still computes name_key and validates Palestinian IDs under an empty search_path", async () => {
    await database.asSystem();
    const valid = await database.db.query<{ name_key: string; palestinian_id: string }>(
      `insert into public.patients (patient_id, name, palestinian_id)
       values ($1, $2, $3)
       returning name_key, palestinian_id`,
      ["SYNTH-SP-1", "أحمد مصطفى فاطمة", "000000018"],
    );
    expect(valid.rows[0]).toEqual({
      name_key: "احمد مصطفي فاطمه",
      palestinian_id: "000000018",
    });

    await expect(
      database.db.query(
        "insert into public.patients (patient_id, palestinian_id) values ($1, $2)",
        ["SYNTH-SP-2", "000000019"],
      ),
    ).rejects.toThrow(/patients_palestinian_id_valid/);
  });
});

describe("RLS policy hygiene and access invariants", () => {
  it("has at most one permissive SELECT policy per table across the public schema", async () => {
    await database.asSystem();
    const result = await database.db.query<{ tablename: string; select_policies: number }>(
      `select tablename, count(*)::int as select_policies
         from pg_policies
        where schemaname = 'public'
          and permissive = 'PERMISSIVE'
          and cmd in ('SELECT', 'ALL')
        group by tablename
       having count(*) > 1`,
    );
    expect(result.rows).toEqual([]);
  });

  it("enforces application_users isolation for volunteers while allowing System Lead provisioning", async () => {
    await database.asUser(VOLUNTEER_ID);
    const visibleToVolunteer = await database.db.query<{ id: string }>(
      "select id from public.application_users",
    );
    expect(visibleToVolunteer.rows.map((row) => row.id)).toEqual([VOLUNTEER_ID]);

    await database.asSystem();
    await database.db.query("insert into auth.users (id) values ($1)", [PROVISIONED_ID]);

    await database.asUser(VOLUNTEER_ID);
    await expect(
      database.db.query(
        `insert into public.application_users (id, role, active, display_name)
         values ($1, 'volunteer', true, 'Unauthorized Provision')`,
        [PROVISIONED_ID],
      ),
    ).rejects.toThrow(/row-level security/i);

    await database.asUser(SYSTEM_LEAD_ID);
    const visibleToLead = await database.db.query<{ id: string }>(
      "select id from public.application_users",
    );
    expect(visibleToLead.rows.length).toBeGreaterThanOrEqual(3);

    await database.db.query(
      `insert into public.application_users (id, role, active, display_name)
       values ($1, 'volunteer', true, 'Synthetic Provisioned')`,
      [PROVISIONED_ID],
    );
    await database.db.query(
      "update public.application_users set active = false where id = $1",
      [PROVISIONED_ID],
    );
    await database.db.query("delete from public.application_users where id = $1", [PROVISIONED_ID]);
  });

  it("preserves active-user access and inactive-user isolation on referrals and import_batches", async () => {
    await database.asSystem();
    const { patientId } = await seedReferral(database, { queue: "Ready to Send" });

    // Active volunteer can create, read, update, and delete referrals and import batches.
    await database.asUser(VOLUNTEER_ID);
    const insertedReferral = await database.db.query<{ id: string }>(
      `insert into public.referrals (patient_id, queue, severity, intake_snapshot)
       values ($1, 'Ready to Send', 'Routine', '{}'::jsonb)
       returning id`,
      [patientId],
    );
    const newReferralId = insertedReferral.rows[0].id;
    await database.db.query(
      "update public.referrals set severity = 'Urgent' where id = $1",
      [newReferralId],
    );
    await database.db.query("delete from public.referrals where id = $1", [newReferralId]);

    const insertedBatch = await database.db.query<{ id: string }>(
      `insert into public.import_batches (status, source_format, filename, actor_id)
       values ('Draft', 'csv', 'synthetic-batch.csv', $1)
       returning id`,
      [VOLUNTEER_ID],
    );
    const batchId = insertedBatch.rows[0].id;
    const volunteerBatches = await database.db.query<{ id: string }>(
      "select id from public.import_batches where id = $1",
      [batchId],
    );
    expect(volunteerBatches.rows).toHaveLength(1);
    await database.db.query(
      "update public.import_batches set status = 'Under Review' where id = $1",
      [batchId],
    );

    // Inactive user sees nothing and cannot write either table.
    await database.asUser(INACTIVE_ID);
    const inactiveReferrals = await database.db.query<{ count: number }>(
      "select count(*)::int as count from public.referrals",
    );
    expect(inactiveReferrals.rows[0].count).toBe(0);

    const inactiveBatches = await database.db.query<{ count: number }>(
      "select count(*)::int as count from public.import_batches",
    );
    expect(inactiveBatches.rows[0].count).toBe(0);

    await expect(
      database.db.query(
        `insert into public.import_batches (status, source_format, filename, actor_id)
         values ('Draft', 'csv', 'denied.csv', $1)`,
        [INACTIVE_ID],
      ),
    ).rejects.toThrow(/row-level security/i);

    // Clean up synthetic batch as active volunteer.
    await database.asUser(VOLUNTEER_ID);
    await database.db.query("delete from public.import_batches where id = $1", [batchId]);
  });
});
