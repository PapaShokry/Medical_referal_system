import { createClient } from "@/lib/supabase/server";
import { cairoToday } from "@/lib/identity-domain";
import {
  buildExportRows,
  toEmailTable,
  toSharePointCsv,
  type ExportSource,
} from "@/lib/agency-export";
import { diagnosisOf } from "@/lib/reporting";

type ReferralRow = {
  id: string;
  severity: string;
  created_at: string;
  intake_snapshot: unknown;
  patients:
    | {
        name: string | null;
        palestinian_id: string | null;
        gender: string | null;
        date_of_birth: string | null;
        residence: string | null;
        building: string | null;
        apartment: string | null;
        phone: string | null;
        whatsapp: string | null;
      }
    | null;
  requested_services: { name: string }[] | null;
};

function reportDateOf(snapshot: unknown): string | null {
  if (!snapshot || typeof snapshot !== "object") return null;
  const record = snapshot as Record<string, unknown>;
  const meta = record.migrationMeta;
  if (meta && typeof meta === "object") {
    const erc = (meta as Record<string, unknown>).ercReport;
    if (erc && typeof erc === "object") {
      const value = (erc as Record<string, unknown>).reportDate;
      if (typeof value === "string" && value.trim()) return value.slice(0, 10);
    }
  }
  const direct = record.reportDate;
  return typeof direct === "string" && direct.trim() ? direct.slice(0, 10) : null;
}

function secondaryPhoneOf(snapshot: unknown): string | null {
  if (!snapshot || typeof snapshot !== "object") return null;
  const record = snapshot as Record<string, unknown>;
  const meta = record.migrationMeta;
  if (meta && typeof meta === "object") {
    const phones = (meta as Record<string, unknown>).extra_phones;
    if (Array.isArray(phones)) {
      const first = phones.find((phone) => typeof phone === "string" && phone.trim());
      if (typeof first === "string") return first;
    }
  }
  return null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "email" ? "email" : "csv";
  const ids = url.searchParams.getAll("referral").filter(Boolean);

  if (ids.length === 0) {
    return new Response("No referrals selected.", { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Sign-in required.", { status: 401 });
  }
  const { data: profile } = await supabase
    .from("application_users")
    .select("id, active")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile?.active) {
    return new Response("Not authorized.", { status: 403 });
  }

  // Only referrals still waiting to be sent may be exported: the export is the
  // step that hands them to the agency, so anything already sent is refused.
  const { data, error } = await supabase
    .from("referrals")
    .select(
      "id, severity, created_at, intake_snapshot, patients(name, palestinian_id, gender, date_of_birth, residence, building, apartment, phone, whatsapp), requested_services(name)",
    )
    .in("id", ids)
    .eq("queue", "Ready to Send");

  if (error) {
    return new Response(`Export failed: ${error.message}`, { status: 500 });
  }

  const referrals = (data ?? []) as unknown as ReferralRow[];
  if (referrals.length === 0) {
    return new Response("Nothing to export: none of the selected referrals are ready to send.", {
      status: 409,
    });
  }

  const sources: ExportSource[] = referrals.map((referral) => ({
    referralId: referral.id,
    patientName: referral.patients?.name ?? null,
    palestinianId: referral.patients?.palestinian_id ?? null,
    gender: referral.patients?.gender ?? null,
    dateOfBirth: referral.patients?.date_of_birth ?? null,
    residence: referral.patients?.residence ?? null,
    building: referral.patients?.building ?? null,
    apartment: referral.patients?.apartment ?? null,
    phone: referral.patients?.phone ?? null,
    whatsapp: referral.patients?.whatsapp ?? null,
    secondaryPhone: secondaryPhoneOf(referral.intake_snapshot),
    diagnosis: diagnosisOf(referral.intake_snapshot),
    services: (referral.requested_services ?? []).map((service) => service.name),
    severity: referral.severity,
    reportDate: reportDateOf(referral.intake_snapshot),
    createdAt: referral.created_at,
    notes: null,
  }));

  const { rows } = buildExportRows(sources, cairoToday());
  const today = cairoToday();

  if (format === "email") {
    const html = `<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><body>${toEmailTable(rows)}</body></html>`;
    return new Response(html, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "content-disposition": `attachment; filename="erc-referrals-${today}.html"`,
        "cache-control": "no-store",
      },
    });
  }

  return new Response(toSharePointCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="erc-referrals-${today}.csv"`,
      "cache-control": "no-store",
    },
  });
}
