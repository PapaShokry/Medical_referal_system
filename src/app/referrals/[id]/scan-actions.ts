"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireApplicationUser } from "@/lib/session";

/** Scans are patient reports: a small allow-list and a size ceiling. */
const ALLOWED = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/heic"];
const MAX_BYTES = 10 * 1024 * 1024;

export async function uploadReportScan(referralId: string, formData: FormData) {
  const { supabase, user } = await requireApplicationUser({
    returnPath: `/referrals/${referralId}`,
  });

  const file = formData.get("scan");
  if (!(file instanceof File) || file.size === 0) {
    redirect(`/referrals/${referralId}?error=scan:empty`);
  }
  if (!ALLOWED.includes(file.type)) {
    redirect(`/referrals/${referralId}?error=scan:type`);
  }
  if (file.size > MAX_BYTES) {
    redirect(`/referrals/${referralId}?error=scan:size`);
  }

  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(0, 80);
  const path = `referrals/${referralId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("erc-medical-reports")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    redirect(`/referrals/${referralId}?error=${encodeURIComponent(uploadError.message)}`);
  }

  const { error: recordError } = await supabase.from("report_scans").insert({
    referral_id: referralId,
    storage_path: path,
    file_name: file.name.slice(0, 200),
    mime_type: file.type,
    byte_size: file.size,
    uploaded_by: user.id,
  });

  if (recordError) {
    // The file is in the bucket but unrecorded: remove it rather than leave an
    // orphan nobody can find from the record.
    await supabase.storage.from("erc-medical-reports").remove([path]);
    redirect(`/referrals/${referralId}?error=${encodeURIComponent(recordError.message)}`);
  }

  revalidatePath(`/referrals/${referralId}`);
  redirect(`/referrals/${referralId}?updated=1`);
}
