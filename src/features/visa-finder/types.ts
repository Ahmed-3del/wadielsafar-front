/** What a traveller needs to enter a country, as the client's data words it. */
export type VisaStatus =
  | "visa_free"
  | "free_movement"
  | "on_arrival"
  | "evisa"
  | "evisa_or_on_arrival"
  | "eta"
  | "gcc_resident_visa"
  | "visa_required";

/** The order the statuses are offered in the filter: easiest entry first. */
export const VISA_STATUSES: VisaStatus[] = [
  "visa_free",
  "free_movement",
  "on_arrival",
  "evisa",
  "evisa_or_on_arrival",
  "eta",
  "gcc_resident_visa",
  "visa_required",
];

export interface Bilingual {
  ar: string;
  en: string;
}

export interface VisaCountry {
  /** The English name, which the client's data keys countries by. */
  id: string;
  /** ISO 3166 code, lower-case, for the flag. Empty for the few territories
   *  that have none. */
  code: string;
  nameAr: string;
  nameEn: string;
  /** For a Saudi passport. */
  status: VisaStatus;
  /** Length of stay. Null where the data has none ("-"). */
  stay: Bilingual | null;
  note: Bilingual | null;
  /** The note speaks about Saudi citizens (an advisory, an exemption), so it
   *  is not shown to travellers of other nationalities. */
  noteIsAboutSaudis: boolean;
  /** Government fees, where the data gives them. */
  fees: Bilingual | null;
  /** Other spellings and cities the search should find it by. */
  aliases: string;
}

export type RequirementKey =
  | "national_id_or_passport"
  | "passport_6_months"
  | "return_ticket"
  | "accommodation"
  | "proof_of_funds"
  | "application_form_photos"
  | "bank_statement_salary_letter"
  | "travel_insurance"
  | "embassy_appointment"
  | "apply_online"
  | "photo_and_card"
  | "valid_residence"
  | "valid_saudi_residence"
  | "hotel_booking"
  | "return_flight_booking"
  | "bank_statement_3_months"
  | "white_background_photo";

/** What changes for a Saudi resident of another nationality. */
export interface ResidentRule {
  status: VisaStatus;
  stay: Bilingual | null;
  note: Bilingual;
  /** A list of its own; otherwise the general one for the status. */
  requirements?: RequirementKey[];
}

/** The nationalities the client lists, Saudi first; "other" asks for it. */
export const NATIONALITIES = [
  "saudi",
  "egyptian",
  "yemeni",
  "syrian",
  "sudanese",
  "jordanian",
  "lebanese",
  "palestinian",
  "moroccan",
  "tunisian",
  "indian",
  "pakistani",
  "bangladeshi",
  "filipino",
  "indonesian",
  "other",
] as const;
export type Nationality = (typeof NATIONALITIES)[number];

/** Where a non-Saudi traveller lives. */
export const RESIDENCES = ["saudi", "uae", "qatar", "kuwait", "bahrain", "oman", "other", "none"] as const;
export type Residence = (typeof RESIDENCES)[number];

/** The answer for one destination and one traveller. */
export interface VisaAnswer {
  status: VisaStatus;
  stay: Bilingual | null;
  note: Bilingual | null;
  /** Add "eligibility may vary by nationality" after the note. */
  eligibilityMayVary: boolean;
  fees: Bilingual | null;
  requirements: RequirementKey[];
}
