import Link from "next/link";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, translator } from "@/lib/i18n";
import { RETROACTIVE_QUEUES } from "@/lib/outside-intake";
import { DateField } from "@/components/date-field";
import { createOutsideReferral } from "./actions";

type OutsidePageProps = {
  searchParams: Promise<{ error?: string }>;
};

const FIELD_ERRORS: Record<string, string> = {
  name: "outside.error.name",
  phone: "outside.error.phone",
  palestinianId: "outside.error.palestinianId",
  "source:invalid-source": "outside.error.source",
  "severity:invalid-severity": "outside.error.severity",
  "queue:invalid-queue": "outside.error.queue",
  "historicalDate:invalid-date": "outside.error.date",
  "historicalDate:in-the-future": "outside.error.future",
  "hospital:required": "outside.error.hospital",
  "appointmentDate:invalid-date": "outside.error.date",
};

export default async function OutsideReferralPage({ searchParams }: OutsidePageProps) {
  const params = await searchParams;
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);

  return (
    <div>
      <header className="topbar">
        <div>
          <p className="eyebrow">{t("patients.eyebrow")}</p>
          <h1>{t("outside.title")}</h1>
        </div>
        <Link className="topbar-link" href="/patients">{t("patients.title")}</Link>
      </header>

      {params.error && (
        <aside className="notice" role="alert">
          {FIELD_ERRORS[params.error] ? t(FIELD_ERRORS[params.error] as never) : params.error}
        </aside>
      )}

      <section className="panel">
        <p className="muted">{t("outside.body")}</p>
        <form action={createOutsideReferral} className="intake-form">
          <label>
            {t("outside.source")}
            <select name="source" defaultValue="retroactive_offline">
              <option value="retroactive_offline">{t("outside.sourceRetroactive")}</option>
              <option value="external_agency_no_report">{t("outside.sourceAgency")}</option>
            </select>
          </label>
          <label>
            {t("outside.queue")}
            <select name="queue" defaultValue="Follow-Up">
              {RETROACTIVE_QUEUES.map((queue) => (
                <option key={queue} value={queue}>{t(`queue.${queue}` as never)}</option>
              ))}
            </select>
          </label>
          <label>
            {t("outside.severity")}
            <select name="severity" defaultValue="Urgent">
              <option value="Emergency">{t("severity.Emergency")}</option>
              <option value="Urgent">{t("severity.Urgent")}</option>
              <option value="Routine">{t("severity.Routine")}</option>
            </select>
          </label>
          <label>{t("outside.historicalDate")}<DateField name="historicalDate" placeholder={t("form.dateFormat")} /></label>
          <label>{t("outside.hospital")}<input name="hospital" maxLength={120} /></label>
          <label>{t("outside.appointmentDate")}<DateField name="appointmentDate" placeholder={t("form.dateFormat")} /></label>

          <label>{t("patients.name")}<input name="name" required maxLength={200} /></label>
          <label>{t("patients.phone")}<input name="phone" inputMode="numeric" maxLength={11} /></label>
          <label>{t("patients.palestinianId")}<input name="palestinianId" inputMode="numeric" maxLength={9} /></label>
          <label>
            {t("patients.gender")}
            <select name="gender" defaultValue="">
              <option value="">—</option>
              <option value="ذكر">{t("value.sex.ذكر" as never)}</option>
              <option value="أنثى">{t("value.sex.أنثى" as never)}</option>
            </select>
          </label>
          <label>{t("patients.dob")}<DateField name="dateOfBirth" placeholder={t("form.dateFormat")} /></label>
          <label>{t("patients.residence")}<input name="residence" maxLength={80} /></label>
          <label>{t("patients.building")}<input name="building" inputMode="numeric" maxLength={3} /></label>
          <label>{t("patients.apartment")}<input name="apartment" inputMode="numeric" maxLength={2} /></label>
          <label>{t("patients.services")}<textarea name="requestedServices" rows={3} /></label>
          <label>{t("outside.note")}<textarea name="note" rows={3} maxLength={500} /></label>
          <button type="submit">{t("outside.submit")}</button>
        </form>
      </section>
    </div>
  );
}
