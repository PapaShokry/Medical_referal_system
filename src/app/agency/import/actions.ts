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
    if (error) failed.push({ line: row.line, message: error.message });
    else committed += 1;
  }

  return { committed, failed };
}
