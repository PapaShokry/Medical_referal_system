import Link from "next/link";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, formatNumber, resolveLocale, translator } from "@/lib/i18n";
import { OUTREACH_QUEUES, leaseStatus, renderTemplate, whatsappLink } from "@/lib/outreach";
import { buildOutreachQueue, countByReason } from "@/lib/outreach-queue";
import type { OutreachReferral } from "@/lib/outreach-queue";
import { CHANNELS, OUTCOMES } from "@/lib/contact-attempt";
import { requireApplicationUser } from "@/lib/session";
import { DateField } from "@/components/date-field";
import { logContactAttempt, startContact } from "./actions";

type OutreachPageProps = {
  searchParams: Promise<{ error?: string; logged?: string; contact?: string }>;
};

const TEMPLATE =
  "مرحباً {{patient_name}}، بخصوص إحالتكم إلى {{hospital_name}}. الموعد: {{appointment_date}} الساعة {{appointment_time}}. {{instructions}}";

export default async function OutreachPage({ searchParams }: OutreachPageProps) {
  const params = await searchParams;
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const { supabase, user } = await requireApplicationUser({ returnPath: "/outreach" });

  const { data: referralRows } = await supabase
    .from("referrals")
    .select(
      "id, queue, created_at, patients(id, patient_id, name, phone), bookings(hospital, appointment_date, appointment_time), requested_services(name)",
    )
    .in("queue", [...OUTREACH_QUEUES])
    .order("created_at", { ascending: true })
    .limit(200);

  const rows = referralRows ?? [];
  const referralIds = rows.map((row) => row.id as string);
  /**
   * A referral points at one patient, so PostgREST hands that join back as an
   * object; the one-to-many joins (bookings, services) come back as arrays.
   * Both shapes are handled here because getting it wrong leaves a blank card
   * that still looks like a patient.
   */
  type PatientJoin = {
    id: string;
    patient_id: string;
    name: string | null;
    phone: string | null;
  };
  const patientOf = (row: (typeof rows)[number]): PatientJoin | null => {
    const joined = row.patients as unknown;
    if (Array.isArray(joined)) return (joined[0] as PatientJoin) ?? null;
    return (joined as PatientJoin | null) ?? null;
  };
  const patientIdByReferral = new Map(rows.map((row) => [row.id as string, patientOf(row)?.id ?? ""]));
  const patientIds = [...patientIdByReferral.values()].filter(Boolean);

  const [{ data: attemptRows }, { data: lockRows }] = await Promise.all([
    referralIds.length
      ? supabase
          .from("contact_attempts")
          .select("referral_id, channel, outcome, created_at, retry_date")
          .in("referral_id", referralIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
    patientIds.length
      ? supabase
          .from("contact_locks")
          .select("patient_id, owner_id, started_at, application_users(display_name)")
          .in("patient_id", patientIds)
      : Promise.resolve({ data: [] as never[] }),
  ]);

  const lastAttempt = new Map<string, NonNullable<OutreachReferral["lastAttempt"]>>();
  for (const attempt of attemptRows ?? []) {
    const key = attempt.referral_id as string;
    if (lastAttempt.has(key)) continue;
    lastAttempt.set(key, {
      channel: attempt.channel as string,
      outcome: attempt.outcome as string,
      createdAt: attempt.created_at as string,
      retryDate: (attempt.retry_date as string | null) ?? null,
    });
  }

  const locks = new Map<string, { ownerId: string; ownerName: string; startedAt: string }>();
  for (const lock of lockRows ?? []) {
    locks.set(lock.patient_id as string, {
      ownerId: lock.owner_id as string,
      ownerName:
        (lock.application_users as { display_name?: string } | null)?.display_name ?? "—",
      startedAt: lock.started_at as string,
    });
  }

  const today = new Date();
  const candidates: OutreachReferral[] = rows.map((row) => {
    const patient = patientOf(row);
    const booking = (row.bookings as Array<{ hospital: string | null; appointment_date: string | null; appointment_time: string | null }> | null)?.[0];
    return {
      id: row.id as string,
      queue: row.queue as string,
      patientName: patient?.name ?? "",
      patientNumber: patient?.patient_id ?? "",
      phone: patient?.phone ?? null,
      appointmentDate: booking?.appointment_date ?? null,
      createdAt: row.created_at as string,
      lastAttempt: lastAttempt.get(row.id as string) ?? null,
    };
  });

  const queue = buildOutreachQueue(candidates, today);
  const counts = countByReason(queue);
  const bookingByReferral = new Map(
    rows.map((row) => [
      row.id as string,
      (row.bookings as Array<{ hospital: string | null; appointment_date: string | null; appointment_time: string | null }> | null)?.[0] ?? null,
    ]),
  );
  const servicesByReferral = new Map(
    rows.map((row) => [
      row.id as string,
      ((row.requested_services as Array<{ name: string }> | null) ?? []).map((service) => service.name).join("، "),
    ]),
  );

  return (
    <div>
      <header className="topbar">
        <div>
          <p className="eyebrow">{t("patients.eyebrow")}</p>
          <h1>{t("outreach.title")}</h1>
        </div>
        <Link className="topbar-link" href="/">{t("patients.workQueues")}</Link>
      </header>

      {params.error && (
        <aside className="notice" role="alert">
          {params.error.startsWith("contact-locked")
            ? t("outreach.lockedNotice", { name: params.error.split(":")[1] ?? "" })
            : params.error.startsWith("attempt:")
              ? t("outreach.attemptError", { reason: params.error.slice(8) })
              : params.error}
        </aside>
      )}
      {params.logged && (
        <aside className="success" role="status">{t("outreach.logged")}</aside>
      )}

      <section className="panel outreach-summary">
        <div className="panel-heading">
          <div>
            <h2>{t("outreach.callList")}</h2>
            <p>{t("outreach.callListBody")}</p>
          </div>
        </div>
        <ul className="outreach-counts">
          <li><strong>{formatNumber(locale, counts["missed-appointment"])}</strong>{t("outreach.reason.missed")}</li>
          <li><strong>{formatNumber(locale, counts["retry-due"])}</strong>{t("outreach.reason.retry")}</li>
          <li><strong>{formatNumber(locale, counts["appointment-reminder"])}</strong>{t("outreach.reason.reminder")}</li>
          <li><strong>{formatNumber(locale, counts["no-answer"])}</strong>{t("outreach.reason.noAnswer")}</li>
          <li><strong>{formatNumber(locale, counts["never-contacted"])}</strong>{t("outreach.reason.never")}</li>
        </ul>
      </section>

      {queue.length === 0 && (
        <aside className="notice" role="status">{t("outreach.empty")}</aside>
      )}

      <section className="outreach-list">
        {queue.map(({ referral, reason, waitingDays }) => {
          const lock = locks.get(patientIdByReferral.get(referral.id) ?? "");
          const lease = leaseStatus(lock ?? null, user.id, today);
          const booking = bookingByReferral.get(referral.id) ?? null;
          const message = renderTemplate(TEMPLATE, {
            patientName: referral.patientName,
            hospital: booking?.hospital ?? null,
            appointmentDate: booking?.appointment_date ?? null,
            appointmentTime: booking?.appointment_time ?? null,
            speciality: servicesByReferral.get(referral.id) ?? null,
            instructions: t("outreach.templateInstructions"),
          });
          const link = whatsappLink(referral.phone, message);
          const open = params.contact === referral.id;

          return (
            <article className="panel outreach-card" key={referral.id}>
              <div className="outreach-card-head">
                <div>
                  <h3>{referral.patientName || referral.patientNumber}</h3>
                  <p>
                    {referral.patientNumber} · {referral.phone ?? t("outreach.noPhone")} ·{" "}
                    {t("outreach.waitingDays", { count: formatNumber(locale, waitingDays) })}
                  </p>
                </div>
                <span className="badge">{t(`outreach.reason.${reasonKey(reason)}` as never)}</span>
              </div>

              {lease.heldBy && !lease.available && (
                <aside className="notice" role="status">
                  {t("outreach.lockedNotice", { name: lease.heldBy, minutes: formatNumber(locale, lease.minutesLeft) })}
                </aside>
              )}

              <div className="outreach-actions">
                {link && (
                  <a className="topbar-link" href={link} target="_blank" rel="noreferrer">
                    {t("outreach.whatsapp")}
                  </a>
                )}
                <Link className="topbar-link" href={`/referrals/${referral.id}`}>
                  {t("outreach.openRecord")}
                </Link>
                {!open && lease.available && (
                  <form action={startContact}>
                    <input type="hidden" name="referralId" value={referral.id} />
                    <input type="hidden" name="patientId" value={patientIdByReferral.get(referral.id) ?? ""} />
                    <button type="submit">{t("outreach.startContact")}</button>
                  </form>
                )}
              </div>

              {open && (
                <form action={logContactAttempt} className="intake-form outreach-form">
                  <input type="hidden" name="referralId" value={referral.id} />
                  <input type="hidden" name="patientId" value={patientIdByReferral.get(referral.id) ?? ""} />
                  <label>
                    {t("outreach.channel")}
                    <select name="channel" defaultValue={CHANNELS[0]}>
                      {CHANNELS.map((channel) => (
                        <option key={channel} value={channel}>{t(`outreach.channelValue.${channel}` as never)}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("outreach.outcome")}
                    <select name="outcome" defaultValue={OUTCOMES[0]}>
                      {OUTCOMES.map((outcome) => (
                        <option key={outcome} value={outcome}>{t(`outreach.outcomeValue.${outcome}` as never)}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("outreach.confirmerName")}
                    <input name="confirmerName" maxLength={120} />
                  </label>
                  <label>
                    {t("outreach.confirmerRelationship")}
                    <input name="confirmerRelationship" maxLength={120} />
                  </label>
                  <label>
                    {t("outreach.retryDate")}
                    <DateField name="retryDate" placeholder={t("form.dateFormat")} />
                  </label>
                  <label>
                    {t("outreach.details")}
                    <textarea name="details" rows={3} maxLength={500} />
                  </label>
                  <button type="submit">{t("outreach.saveAttempt")}</button>
                </form>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}

function reasonKey(reason: string): string {
  switch (reason) {
    case "missed-appointment":
      return "missed";
    case "retry-due":
      return "retry";
    case "appointment-reminder":
      return "reminder";
    case "no-answer":
      return "noAnswer";
    default:
      return "never";
  }
}
