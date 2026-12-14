import { isValidPhone } from "@/lib/utils/phone";

/*
 * The international driving licence request: what can be ordered, and the
 * rules a request has to pass before it is sent.
 *
 * Prices live here rather than in the panel for now: two offer prices that
 * change rarely, and a change here is one line. Each plan carries the price it
 * was before the offer, so the saving shown on the card is worked out rather
 * than typed — the two can never disagree.
 */
/** The service row this page sells — its tile in the strip under the search
 *  leads here, and requests from the page are filed against it. */
export const LICENCE_SERVICE_SLUG = "international-licence";

export const LICENCE_PLANS = [
  // `popular` puts the "most requested" badge on the card.
  { id: "booklet", price: 149, was: 200, popular: true },
  { id: "card", price: 199, was: 250, popular: false },
] as const;

export type LicencePlanId = (typeof LICENCE_PLANS)[number]["id"];
export type LicencePlan = (typeof LICENCE_PLANS)[number];

/** The class on the applicant's own (local) licence, A first — the order the
 *  client's reference shows them in. The letter is what the licence says. */
export const LICENCE_CATEGORIES = ["A", "B", "C", "D"] as const;
export type LicenceCategory = (typeof LICENCE_CATEGORIES)[number];

export const GENDERS = ["male", "female"] as const;
export type Gender = (typeof GENDERS)[number];

/** The three documents, in the order the page asks for them. `kind` is what
 *  the API files each under: it reads the upload as `attachment_<kind>`. */
export const LICENCE_DOCUMENTS = [
  { id: "photo", kind: "personal_photo" },
  { id: "licence", kind: "driving_licence" },
  { id: "passport", kind: "passport" },
] as const;
export type LicenceDocumentId = (typeof LICENCE_DOCUMENTS)[number]["id"];

/* The API's own limits (apps/inquiries/serializers/attachment.py in the
 * back-end), repeated here so a wrong file is turned away the moment it is
 * picked rather than after a slow upload on a phone. The API checks the file's
 * bytes as well; the name is as far as the browser can usefully look. */
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
/** Also what makes an iPhone hand over a JPEG rather than a HEIC. */
export const DOCUMENT_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const DOCUMENT_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];

export type DocumentProblem = "type" | "size";

export function documentProblem(file: File): DocumentProblem | null {
  const name = file.name.toLowerCase();
  if (!DOCUMENT_EXTENSIONS.some((extension) => name.endsWith(extension))) return "type";
  if (file.size > MAX_DOCUMENT_BYTES) return "size";
  return null;
}

export interface LicenceRequest {
  plan: LicencePlanId;
  name: string;
  gender: Gender | "";
  phone: string;
  email: string;
  category: LicenceCategory | "";
  delivery: boolean;
  address: string;
  documents: Partial<Record<LicenceDocumentId, File>>;
  /** The applicant confirms the photo and documents meet the rules. */
  declared: boolean;
}

export const EMPTY_LICENCE_REQUEST: LicenceRequest = {
  plan: "booklet",
  name: "",
  gender: "",
  phone: "",
  email: "",
  category: "",
  delivery: false,
  address: "",
  documents: {},
  declared: false,
};

/** Every field that can be wrong, in the order they appear on the page — the
 *  first one with an error is where the page scrolls to. */
export const LICENCE_FIELDS = [
  "name",
  "gender",
  "phone",
  "email",
  "category",
  // LICENCE_DOCUMENTS, in the same order.
  "photo",
  "licence",
  "passport",
  // The declaration sits right under the documents, above delivery.
  "declared",
  "address",
] as const;
export type LicenceField = (typeof LICENCE_FIELDS)[number];

export type LicenceErrors = Partial<
  Record<LicenceField, "required" | "invalid" | DocumentProblem>
>;

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function planById(id: LicencePlanId): LicencePlan {
  return LICENCE_PLANS.find((plan) => plan.id === id) ?? LICENCE_PLANS[0];
}

export function savingOf(plan: LicencePlan): number {
  return plan.was - plan.price;
}

export function licenceErrors(request: LicenceRequest): LicenceErrors {
  const errors: LicenceErrors = {};
  if (!request.name.trim()) errors.name = "required";
  if (!request.gender) errors.gender = "required";
  if (!request.phone) errors.phone = "required";
  else if (!isValidPhone(request.phone)) errors.phone = "invalid";
  if (!request.email.trim()) errors.email = "required";
  else if (!EMAIL_PATTERN.test(request.email.trim())) errors.email = "invalid";
  if (!request.category) errors.category = "required";
  for (const { id } of LICENCE_DOCUMENTS) {
    const file = request.documents[id];
    const problem = file ? documentProblem(file) : "required";
    if (problem) errors[id] = problem;
  }
  // Only asked for once delivery is chosen; without it the address is unused.
  if (request.delivery && !request.address.trim()) errors.address = "required";
  if (!request.declared) errors.declared = "required";
  return errors;
}

export function firstErrorField(errors: LicenceErrors): LicenceField | undefined {
  return LICENCE_FIELDS.find((field) => errors[field]);
}
