import { createClient } from "@/lib/supabase/server";
import { missingCsv, missingRows, type MissingPatient } from "@/lib/missing-data";

/** The same list the screen shows, as a file a field team can carry. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Sign-in required", { status: 401 });

  const { data } = await supabase
    .from("patients")
    .select("id, patient_id, name, phone, whatsapp, palestinian_id, residence, building, apartment")
    .order("patient_id", { ascending: true })
    .limit(1000);

  const csv = missingCsv(missingRows((data ?? []) as MissingPatient[]));
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="missing-patient-data.csv"',
      "cache-control": "no-store",
    },
  });
}
