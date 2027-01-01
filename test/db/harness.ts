import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS_DIRECTORY = join(process.cwd(), "supabase", "migrations");

/**
 * The pieces Supabase provides that the migrations assume: an `auth` schema,
 * `auth.users`, `auth.uid()` reading the request's JWT subject, and the
 * `authenticated` role that every policy is granted to. Everything else is the
 * repository's own SQL, applied in filename order exactly as it is applied to
 * the real database.
 */
const SUPABASE_SHIM = `
  create schema if not exists auth;
  create table if not exists auth.users (id uuid primary key);
  create or replace function auth.uid() returns uuid
    language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role authenticated nologin;
  grant usage on schema public to authenticated;
  grant usage on schema auth to authenticated;
  grant execute on function auth.uid() to authenticated;
  grant select, insert, update, delete on all tables in schema public to authenticated;
  alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

  -- Supabase's storage schema, trimmed to the columns our migrations touch.
  -- Without it the report-scan migration cannot apply and the whole harness
  -- stops at that file.
  create schema if not exists storage;
  create table if not exists storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false,
    created_at timestamptz not null default now()
  );
  create table if not exists storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets(id),
    name text not null,
    owner uuid,
    metadata jsonb,
    created_at timestamptz not null default now()
  );
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated;
  grant select on storage.buckets to authenticated;
  grant select, insert, update, delete on storage.objects to authenticated;
`;

export type TestDatabase = {
  db: PGlite;
  asUser: (userId: string) => Promise<void>;
  asSystem: () => Promise<void>;
};

export async function createTestDatabase(): Promise<TestDatabase> {
  const db = await PGlite.create();
  await db.exec(SUPABASE_SHIM);

  for (const file of readdirSync(MIGRATIONS_DIRECTORY).sort()) {
    if (!file.endsWith(".sql")) continue;
    await db.exec(readFileSync(join(MIGRATIONS_DIRECTORY, file), "utf8"));
  }

  const asSystem = async () => {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  };

  const asUser = async (userId: string) => {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
    await db.exec("set role authenticated");
  };

  return { db, asUser, asSystem };
}

export const VOLUNTEER_ID = "11111111-1111-1111-1111-111111111111";
export const SYSTEM_LEAD_ID = "22222222-2222-2222-2222-222222222222";

export async function seedUser(
  database: TestDatabase,
  id: string,
  role: "volunteer" | "system_lead",
  options: { active?: boolean; displayName?: string } = {},
): Promise<void> {
  const { db } = database;
  await db.query("insert into auth.users (id) values ($1)", [id]);
  await db.query(
    "insert into public.application_users (id, role, active, display_name) values ($1, $2, $3, $4)",
    [id, role, options.active ?? true, options.displayName ?? "Synthetic User"],
  );
}

let seededReferrals = 0;

export async function seedReferral(
  database: TestDatabase,
  options: {
    queue: string;
    pendingServices?: string[];
    severity?: string;
  },
): Promise<{ patientId: string; referralId: string }> {
  const { db } = database;
  seededReferrals += 1;
  const patientReference = `SYNTHETIC-${String(seededReferrals).padStart(4, "0")}`;
  const patient = await db.query<{ id: string }>(
    "insert into public.patients (patient_id, name) values ($1, $2) returning id",
    [patientReference, "Synthetic Patient"],
  );
  const patientId = patient.rows[0].id;
  const referral = await db.query<{ id: string }>(
    `insert into public.referrals (patient_id, queue, severity, intake_snapshot)
     values ($1, $2, $3, $4) returning id`,
    [patientId, options.queue, options.severity ?? "Routine", { patientId: patientReference }],
  );
  const referralId = referral.rows[0].id;

  for (const name of options.pendingServices ?? []) {
    await db.query(
      "insert into public.requested_services (referral_id, name, pending) values ($1, $2, true)",
      [referralId, name],
    );
  }

  return { patientId, referralId };
}
