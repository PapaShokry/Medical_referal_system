export type PatientProfile = {
  id: string;
  patientId: string;
  name: string | null;
  phone: string | null;
};

export type PatientMatchInput = {
  patientId: string | null;
  name: string | null;
  phone: string | null;
};

export type PatientMatch =
  | { kind: "exact"; patient: PatientProfile }
  | { kind: "conflict"; candidates: PatientProfile[] }
  | { kind: "candidate"; candidates: PatientProfile[] }
  | { kind: "create" };

function isSimilarName(left: string, right: string): boolean {
  const normalizedLeft = left.trim().toLocaleLowerCase();
  const normalizedRight = right.trim().toLocaleLowerCase();
  if (!normalizedLeft || !normalizedRight) {
    return false;
  }

  if (normalizedLeft === normalizedRight) {
    return true;
  }

  const shorter = normalizedLeft.length <= normalizedRight.length
    ? normalizedLeft
    : normalizedRight;
  const longer = normalizedLeft.length <= normalizedRight.length
    ? normalizedRight
    : normalizedLeft;
  if (longer.includes(shorter) && shorter.length >= 5) {
    return true;
  }

  if (Math.min(normalizedLeft.length, normalizedRight.length) < 5) {
    return false;
  }

  const rows = Array.from({ length: normalizedLeft.length + 1 }, () =>
    new Array<number>(normalizedRight.length + 1).fill(0),
  );
  for (let leftIndex = 0; leftIndex <= normalizedLeft.length; leftIndex += 1) {
    rows[leftIndex][0] = leftIndex;
  }
  for (let rightIndex = 0; rightIndex <= normalizedRight.length; rightIndex += 1) {
    rows[0][rightIndex] = rightIndex;
  }
  for (let leftIndex = 1; leftIndex <= normalizedLeft.length; leftIndex += 1) {
    for (let rightIndex = 1; rightIndex <= normalizedRight.length; rightIndex += 1) {
      const substitutionCost =
        normalizedLeft[leftIndex - 1] === normalizedRight[rightIndex - 1] ? 0 : 1;
      rows[leftIndex][rightIndex] = Math.min(
        rows[leftIndex - 1][rightIndex] + 1,
        rows[leftIndex][rightIndex - 1] + 1,
        rows[leftIndex - 1][rightIndex - 1] + substitutionCost,
      );
    }
  }

  return rows[normalizedLeft.length][normalizedRight.length] <= 2;
}

export function classifyPatientMatch(
  input: PatientMatchInput,
  candidates: PatientProfile[],
  options: { allowCreate?: boolean } = {},
): PatientMatch {
  const patientId = input.patientId?.trim() ?? "";
  if (options.allowCreate && !patientId) {
    throw new Error("A patient ID is required");
  }

  if (patientId) {
    const exactIdMatches = candidates.filter(
      (candidate) => candidate.patientId.trim() === patientId,
    );

    if (exactIdMatches.length === 1) {
      const match = exactIdMatches[0];
      const nameMatches =
        !input.name?.trim() ||
        !match.name ||
        match.name.trim().toLocaleLowerCase() === input.name.trim().toLocaleLowerCase();
      const phoneMatches =
        !input.phone?.trim() ||
        !match.phone ||
        match.phone.trim() === input.phone.trim();

      return nameMatches && phoneMatches
        ? { kind: "exact", patient: match }
        : { kind: "conflict", candidates: exactIdMatches };
    }

    if (exactIdMatches.length > 1) {
      return { kind: "conflict", candidates: exactIdMatches };
    }
  }

  const name = input.name?.trim().toLocaleLowerCase();
  const phone = input.phone?.trim();
  const similarCandidates = candidates.filter((candidate) => {
    const nameMatches = Boolean(name) &&
      Boolean(candidate.name) &&
      isSimilarName(candidate.name!, name!);
    const phoneMatches =
      Boolean(phone) &&
      Boolean(candidate.phone) &&
      candidate.phone!.trim() === phone;
    return nameMatches || phoneMatches;
  });

  if (similarCandidates.length > 0) {
    return { kind: "candidate", candidates: similarCandidates };
  }

  return options.allowCreate ? { kind: "create" } : { kind: "candidate", candidates: [] };
}

export function createIntakeSnapshot(input: {
  patientId: string;
  name: string | null;
  phone: string | null;
  diagnosis: string | null;
  requestedServices: string[];
  gender?: string | null;
  dateOfBirth?: string | null;
  residence?: string | null;
  building?: string | null;
  apartment?: string | null;
}) {
  return {
    patientId: input.patientId,
    name: input.name,
    phone: input.phone,
    diagnosis: input.diagnosis,
    requestedServices: [...input.requestedServices],
    ...(input.gender ? { gender: input.gender } : {}),
    ...(input.dateOfBirth ? { dateOfBirth: input.dateOfBirth } : {}),
    ...(input.residence ? { residence: input.residence } : {}),
    ...(input.building ? { building: input.building } : {}),
    ...(input.apartment ? { apartment: input.apartment } : {}),
  };
}

const POSTGREST_SYNTAX = /[(),*%"'\\]/g;

function searchTerm(value: string | null): string | null {
  const cleaned = (value ?? "").replace(POSTGREST_SYNTAX, " ").trim();
  return cleaned ? `%${cleaned}%` : null;
}

/**
 * Builds the PostgREST `or` filter for the patient search box.
 *
 * Each supplied value becomes one `ilike` condition and nothing else: commas,
 * parentheses, quotes and wildcard characters are removed before the value
 * reaches the query, so a name or patient ID cannot add a condition to the
 * filter. An empty field contributes no condition at all rather than matching
 * every row.
 */
export function patientSearchFilter(input: PatientMatchInput): string {
  const conditions = [
    ["patient_id", searchTerm(input.patientId)],
    ["name", searchTerm(input.name)],
    ["phone", searchTerm(input.phone)],
  ].flatMap(([column, term]) => (term ? [`${column}.ilike.${term}`] : []));

  return conditions.join(",");
}
