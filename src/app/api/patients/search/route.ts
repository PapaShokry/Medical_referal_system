import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { liveSearchFilters } from "@/lib/patient-search-live";

/** Live search for the patient box: one query, twenty results, no table load. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const filters = liveSearchFilters(query);
  if (!filters) return NextResponse.json({ results: [] });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "signin" }, { status: 401 });

  const { data, error } = await supabase
    .from("patients")
    .select("id, patient_id, name, phone, residence, referrals(id, queue)")
    .or(filters.or)
    .order("patient_id", { ascending: true })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results = (data ?? []).map((row) => {
    const referrals = (row.referrals ?? []) as { id: string; queue: string }[];
    return {
      id: row.id as string,
      patientNumber: row.patient_id as string,
      name: (row.name as string) ?? "",
      phone: (row.phone as string) ?? "",
      residence: (row.residence as string) ?? "",
      openReferrals: referrals.filter((referral) => referral.queue !== "Closed").length,
    };
  });

  return NextResponse.json({ results });
}
