import { readFileSync } from "node:fs";
const pat = readFileSync("/home/sandbox/.vault/supabase-access-token-starts-sbp-5694df/password","utf8").trim();
const ref="hnqsbllctwwwamkovknt";
async function q(query){const r=await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`,{method:"POST",headers:{Authorization:`Bearer ${pat}`,"Content-Type":"application/json"},body:JSON.stringify({query})});const t=await r.text();if(!r.ok)throw new Error(r.status+": "+t.slice(0,300));return t?JSON.parse(t):[];}
console.log("counts", JSON.stringify(await q(`select
 (select count(*)::int from public.patients) patients,
 (select count(*)::int from public.referrals) referrals,
 (select count(*)::int from public.requested_services) services,
 (select count(*)::int from public.bookings) bookings,
 (select count(*)::int from public.contact_attempts) attempts,
 (select count(*)::int from public.audit_events) events,
 (select count(*)::int from public.import_batches) imports,
 (select count(*)::int from public.review_requests) reviews`)));
console.log("users", JSON.stringify(await q(`select u.email, a.role, a.active, a.display_name from auth.users u left join public.application_users a on a.id=u.id order by u.email nulls first`)));
console.log("queues", JSON.stringify(await q(`select queue, count(*)::int from public.referrals group by 1 order by 2 desc`)));
console.log("severity", JSON.stringify(await q(`select severity, count(*)::int from public.referrals group by 1`)));
console.log("services", JSON.stringify(await q(`select coalesce(outcome,'(none)') outcome, pending, count(*)::int from public.requested_services group by 1,2 order by 3 desc`)));
console.log("no_due", JSON.stringify(await q(`select count(*)::int from public.referrals where due_at is null`)));
console.log("bookings_null_date", JSON.stringify(await q(`select count(*)::int from public.bookings where appointment_date is null`)));
console.log("sample_service_names", JSON.stringify(await q(`select distinct name from public.requested_services limit 6`)));
