import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { patientSearchFilter } from "@/lib/patient-domain";
import { BENEFICIARY_TYPES, RESIDENCE_CENTERS, SEXES } from "@/lib/identity-domain";
import { LOCALE_COOKIE, formatNumber, resolveLocale, translator } from "@/lib/i18n";
import { createPatientReferral } from "./actions";
import { LivePatientSearch } from "@/components/live-patient-search";
import { DateField } from "@/components/date-field";

/**
 * The action and the database speak in short English sentences. The screen is
 * Arabic-first, so the ones a volunteer can actually hit are translated; an
 * unknown message still shows rather than disappearing.
 */
const ERROR_KEYS: Record<string, string> = {
  "Possible patient matches require manual selection": "patients.needsSelection",
  "Conflicting identity evidence requires review": "patients.conflict",
  "A patient ID is required": "patients.needsPatientId",
  "Selected patient profile not found": "patients.profileNotFound",
};

type PatientsPageProps = {
  searchParams: Promise<{
    query?: string;
    error?: string;
    created?: string;
    selectedPatientId?: string;
    patientId?: string;
    name?: string;
    phone?: string;
    gender?: string;
    residence?: string;
    dateOfBirth?: string;
    palestinianId?: string;
    building?: string;
    apartment?: string;
  }>;
};

export default async function PatientsPage({ searchParams }: PatientsPageProps) {
  const params = await searchParams;
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const t = translator(locale);
  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  let createdNumber: string | null = null;

  let patients:
    | Array<{
        id: string;
        patient_id: string;
        name: string | null;
        phone: string | null;
        referrals: Array<{ id: string; queue: string }>;
      }>
    | null = null;

  if (configured) {
    const supabase = await createClient();
    let query = supabase
      .from("patients")
      .select("id, patient_id, name, phone, referrals(id, queue)")
      .order("updated_at", { ascending: false })
      .limit(50);

    if (params.query?.trim()) {
      const search = params.query.trim();
      query = query.or(patientSearchFilter({ patientId: search, name: search, phone: search }));
    }

    const { data } = await query;
    patients = data;

    if (params.created) {
      const { data: createdReferral } = await supabase
        .from("referrals")
        .select("patients(patient_id)")
        .eq("id", params.created)
        .maybeSingle();
      const related = createdReferral?.patients as { patient_id?: string } | null;
      createdNumber = related?.patient_id ?? null;
    }
  }

  /** Stored values keep their Arabic; only the words with a translation get one. */
  const valueLabel = (prefix: string, stored: string) => {
    const key = `${prefix}.${stored}`;
    const label = t(key as never) as unknown as string;
    return label === key ? stored : label;
  };

  return (
    <div>
      <header className="topbar">
        <div>
          <p className="eyebrow">{t("patients.eyebrow")}</p>
          <h1>{t("patients.title")}</h1>
        </div>
        <div className="table-controls">
          <Link className="topbar-link" href="/referrals/outside">{t("outside.title")}</Link>
          <Link className="topbar-link" href="/">{t("patients.workQueues")}</Link>
        </div>
      </header>

      {!configured && (
        <aside className="notice" role="status">
          {t("patients.unconfigured")}
        </aside>
      )}

      {params.error && (
        <aside className="notice" role="alert">
          {params.error.startsWith("identity:")
            ? t("patients.identityError")
            : ERROR_KEYS[params.error] ?? params.error}
        </aside>
      )}

      {params.created && (
        <aside className="success" role="status">
          {createdNumber
            ? t("patients.createdNumber", { number: createdNumber })
            : t("patients.created")}{" "}
          <Link href={`/referrals/${params.created}`}>{t("patients.openRecord")}</Link>
        </aside>
      )}

      <section className="intake-grid">
        <article className="panel">
          <h2>{t("patients.createTitle")}</h2>
          <form action={createPatientReferral} className="intake-form">
            <input
              type="hidden"
              name="selectedPatientId"
              value={params.selectedPatientId ?? ""}
            />
            <input type="hidden" name="patientId" value={params.patientId ?? ""} />
            {params.selectedPatientId ? (
              <>
                <input type="hidden" name="name" value={params.name ?? ""} />
                <input type="hidden" name="phone" value={params.phone ?? ""} />
                <input type="hidden" name="gender" value={params.gender ?? ""} />
                <input type="hidden" name="dateOfBirth" value={params.dateOfBirth ?? ""} />
                <input type="hidden" name="palestinianId" value={params.palestinianId ?? ""} />
                <input type="hidden" name="beneficiaryType" value={BENEFICIARY_TYPES[0]} />
                <input type="hidden" name="residence" value={params.residence ?? RESIDENCE_CENTERS[0]} />
                <input type="hidden" name="building" value={params.building ?? ""} />
                <input type="hidden" name="apartment" value={params.apartment ?? ""} />
                <input type="hidden" name="age" value="" />
                <div className="identity-locked">
                  <p>{t("patients.identityLocked")}</p>
                  <dl className="settings-facts">
                    <div>
                      <dt>{t("patients.name")}</dt>
                      <dd>{params.name || "—"}</dd>
                    </div>
                    <div>
                      <dt>{t("patients.phone")}</dt>
                      <dd>{params.phone || "—"}</dd>
                    </div>
                    <div>
                      <dt>{t("patients.patientNumber")}</dt>
                      <dd>{params.patientId || "—"}</dd>
                    </div>
                  </dl>
                </div>
              </>
            ) : (
              <>
            <label>
              {t("patients.name")}
              <input name="name" maxLength={200} defaultValue={params.name ?? ""} />
            </label>
            <label>
              {t("patients.phone")}
              <input name="phone" inputMode="numeric" maxLength={11} pattern="01[0125][0-9]{8}" defaultValue={params.phone ?? ""} />
            </label>
            <label>
              {t("patients.secondaryPhone")}
              <input name="secondaryPhone" inputMode="numeric" maxLength={11} />
            </label>
            <label>
              {t("patients.palestinianId")}
              <input name="palestinianId" inputMode="numeric" maxLength={9} pattern="[0-9]{9}" />
            </label>
            <label>
              {t("patients.beneficiaryType")}
              <select name="beneficiaryType" defaultValue={BENEFICIARY_TYPES[0]}>
                {BENEFICIARY_TYPES.map((type) => (
                  <option key={type} value={type}>{valueLabel("value.beneficiary", type)}</option>
                ))}
              </select>
            </label>
            <label>
              {t("patients.gender")}
              <select name="gender" defaultValue={SEXES[1]}>
                {SEXES.map((option) => (
                  <option key={option} value={option}>{valueLabel("value.sex", option)}</option>
                ))}
              </select>
            </label>
            <label>
              {t("patients.dob")}
              <DateField name="dateOfBirth" placeholder={t("form.dateFormat")} />
            </label>
            <label>
              {t("patients.residence")}
              <select name="residence" defaultValue={params.residence ?? RESIDENCE_CENTERS[0]}>
                {RESIDENCE_CENTERS.map((center) => (
                  <option key={center} value={center}>{center}</option>
                ))}
              </select>
            </label>
            <label>
              {t("patients.building")}
              <input name="building" inputMode="numeric" maxLength={3} defaultValue={params.building ?? ""} />
            </label>
            <label>
              {t("patients.apartment")}
              <input name="apartment" inputMode="numeric" maxLength={2} defaultValue={params.apartment ?? ""} />
            </label>
            <label>
              {t("patients.age")}
              <input name="age" inputMode="numeric" maxLength={3} />
            </label>
              </>
            )}
            <label>
              {t("patients.severity")}
              <select name="severity" defaultValue="Routine">
                <option value="Emergency">{t("severity.Emergency")}</option>
                <option value="Urgent">{t("severity.Urgent")}</option>
                <option value="Routine">{t("severity.Routine")}</option>
              </select>
            </label>
            <label>
              {t("patients.diagnosis")}
              <textarea name="diagnosis" rows={4} />
            </label>
            <label>
              {t("patients.services")}
              <textarea name="requestedServices" rows={4} />
            </label>
            <button type="submit" disabled={!configured}>{t("patients.submit")}</button>
          </form>
        </article>

        <article className="panel">
          <h2>{t("patients.findTitle")}</h2>
          <form method="get" className="search-form">
            <label>
              {t("patients.findLabel")}
              <LivePatientSearch
                defaultValue={params.query ?? ""}
                labels={{
                  hint: t("patients.searchHint"),
                  empty: t("patients.searchEmpty"),
                  open: t("patients.openReferrals"),
                  searching: t("patients.searching"),
                }}
              />
            </label>
            <button type="submit" disabled={!configured}>{t("patients.search")}</button>
          </form>

          {configured && (
            <div className="patient-list">
              {(patients ?? []).map((patient) => (
                <article key={patient.id} className="patient-row">
                  <strong>{patient.name || t("common.unnamedPatient")}</strong>
                  <span dir="ltr">{patient.patient_id}</span>
                  {patient.phone && <span dir="ltr">{patient.phone}</span>}
                  <span>
                    {patient.referrals.length === 1
                      ? t("patients.referralCount", { count: formatNumber(locale, patient.referrals.length) })
                      : t("patients.referralCountPlural", { count: formatNumber(locale, patient.referrals.length) })}
                  </span>
                  <form method="get">
                    <input type="hidden" name="selectedPatientId" value={patient.id} />
                    <input type="hidden" name="patientId" value={patient.patient_id} />
                    <input type="hidden" name="name" value={patient.name ?? ""} />
                    <input type="hidden" name="phone" value={patient.phone ?? ""} />
                    <button type="submit">{t("patients.prefill")}</button>
                  </form>
                </article>
              ))}
              {patients?.length === 0 && <p>{t("patients.noMatches")}</p>}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
