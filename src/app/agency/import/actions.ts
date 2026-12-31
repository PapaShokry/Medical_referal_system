"use server";

import { createClient } from "@/lib/supabase/server";

export type CommitRow = {
  line: number;
  referralId: string;
  hospital: string | null;
  appointmentDate: string | null;
  appointmentTime: string | null;
  note: string | null;
};

export type CommitResult = {
  committed: number;
  failed: { line: number; message: string }[];
};

/**
 * Commits the rows the preview showed. Each row goes through the same lifecycle
 * function the app itself uses, so a booking cannot arrive here by a route that
 * skips the queue rules or the audit trail.
 */
export async function commitAgencyImport(rows: CommitRow[]): Promise<CommitResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { committed: 0, failed: [{ line: 0, message: "Sign-in required." }] };

  const failed: CommitResult["failed"] = [];
  let committed = 0;

  for (const row of rows) {
    if (!row.hospital || !row.appointmentDate) {
      failed.push({ line: row.line, message: "A booking needs a hospital and an appointment date." });
      continue;
    }
    const { error } = await supabase.rpc("apply_referral_lifecycle_action", {
      p_referral_id: row.referralId,
      p_action: "commit_booking",
      p_details: {
        hospital: row.hospital,
        appointment_date: row.appointmentDate,
        appointment_time: row.appointmentTime,
        note: row.note,
        source: "agency_import",
      },
    });
    if (error) {
      failed.push({ line: row.line, message: error.message });
      continue;
    }
    // The lifecycle function records the booking and moves the referral but
    // keeps the appointment time only inside its source payload, so the column
    // the rest of the app reads stays empty. Fill it on the booking just made.
    if (row.appointmentTime) {
      const { data: latest } = await supabase
        .from("bookings")
        .select("id")
        .eq("referral_id", row.referralId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latest?.id) {
        await supabase.from("bookings").update({ appointment_time: row.appointmentTime }).eq("id", latest.id);
      }
    }
    committed += 1;
  }

  return { committed, failed };
}
