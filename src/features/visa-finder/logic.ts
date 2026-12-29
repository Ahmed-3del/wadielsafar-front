import { matchesSearch } from "@/lib/utils/search-text";
import { POPULAR_DESTINATIONS, RESIDENT_RULES } from "./data";
import {
  VISA_STATUSES,
  type Nationality,
  type RequirementKey,
  type Residence,
  type VisaAnswer,
  type VisaCountry,
  type VisaStatus,
} from "./types";

/*
 * The rules the client's visa page applies, kept apart from the page so they
 * can be read, and tested, on their own.
 */

/** Entering with no visa at all, so no visa fee to show. */
export function isVisaFree(status: VisaStatus): boolean {
  return status === "visa_free" || status === "free_movement";
}

/** The general documents for a kind of entry, as the client lists them. */
export function requirementsFor(status: VisaStatus): RequirementKey[] {
  if (status === "free_movement") return ["national_id_or_passport"];
  const base: RequirementKey[] = ["passport_6_months", "return_ticket", "accommodation", "proof_of_funds"];
  if (status === "visa_required") {
    return [
      ...base,
      "application_form_photos",
      "bank_statement_salary_letter",
      "travel_insurance",
      "embassy_appointment",
    ];
  }
  if (status === "evisa" || status === "evisa_or_on_arrival" || status === "eta") {
    return [...base, "apply_online", "photo_and_card"];
  }
  return base;
}

/**
 * What this traveller needs for this destination, or null when the data
 * cannot say — the page then answers "depends on your nationality" and points
 * to us.
 *
 * - A Saudi passport: the destination's own entry.
 * - Another nationality living in Saudi Arabia, where the client has a rule
 *   for that destination: the rule.
 * - Otherwise, only a destination that needs a visa in advance can be
 *   answered (it needs one whatever the passport), with a valid residence
 *   added to the documents and any note about Saudi citizens left out.
 */
export function resolveVisa(
  country: VisaCountry,
  nationality: Nationality,
  residence: Residence,
): VisaAnswer | null {
  if (nationality === "saudi") {
    return {
      status: country.status,
      stay: country.stay,
      note: country.note,
      eligibilityMayVary: false,
      fees: country.fees,
      requirements: requirementsFor(country.status),
    };
  }

  const rule = residence === "saudi" ? RESIDENT_RULES[country.id] : undefined;
  if (rule) {
    return {
      status: rule.status,
      stay: rule.stay,
      note: rule.note,
      // A rule with its own document list is already specific enough.
      eligibilityMayVary: !rule.requirements,
      fees: null,
      requirements: rule.requirements ?? requirementsFor(rule.status),
    };
  }

  if (country.status === "visa_required") {
    return {
      status: country.status,
      stay: country.stay,
      note: country.noteIsAboutSaudis ? null : country.note,
      eligibilityMayVary: false,
      fees: country.fees,
      requirements: ["valid_residence", ...requirementsFor(country.status)],
    };
  }

  return null;
}

/** The popular destinations first, the rest in their given order. */
export function sortByPopularity(countries: VisaCountry[]): VisaCountry[] {
  const rank = (country: VisaCountry) => {
    const index = POPULAR_DESTINATIONS.indexOf(country.id);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return [...countries].sort((a, b) => rank(a) - rank(b));
}

export interface FinderRow {
  country: VisaCountry;
  answer: VisaAnswer | null;
}

/**
 * The destinations matching the search box and the status filter.
 *
 * The search reads both names, the aliases and the status as the reader sees
 * it, folded, so "امريكا", "usa" or "evisa" all find something.
 */
export function filterRows(
  rows: FinderRow[],
  query: string,
  status: VisaStatus | "",
  statusLabel: (status: VisaStatus) => string,
): FinderRow[] {
  const q = query.trim();
  return rows.filter(({ country, answer }) => {
    if (status && answer?.status !== status) return false;
    if (!q) return true;
    const label = answer ? statusLabel(answer.status) : "";
    return matchesSearch([country.nameAr, country.nameEn, country.aliases, label].join(" "), q);
  });
}

/** The statuses present in the answers, in the filter's order. */
export function statusesIn(rows: FinderRow[]): VisaStatus[] {
  const present = new Set(rows.map((row) => row.answer?.status).filter(Boolean));
  return VISA_STATUSES.filter((status) => present.has(status));
}
