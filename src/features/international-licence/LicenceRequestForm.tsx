"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Image, { type StaticImageData } from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/Button";
import { FormField, controlClass } from "@/components/forms/FormField";
import { PhoneField } from "@/components/forms/PhoneField";
import {
  CheckIcon,
  LicenceIcon,
  PassportIcon,
  ShieldIcon,
  UsersIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { ApiError } from "@/lib/api/client";
import { createInquiry } from "@/lib/api/inquiries";
import { normalizePhone } from "@/lib/utils/phone";
import { whatsappLink } from "@/lib/utils/whatsapp";
import { formatPrice } from "@/lib/utils/format-date";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/routing";
import type { InquiryAttachments } from "@/types/inquiry";
import bookletArt from "@/assets/licence/booklet.webp";
import bookletCardArt from "@/assets/licence/booklet-card.webp";
import { DocumentUpload } from "./DocumentUpload";
import {
  EMPTY_LICENCE_REQUEST,
  GENDERS,
  LICENCE_CATEGORIES,
  LICENCE_DOCUMENTS,
  LICENCE_PLANS,
  firstErrorField,
  licenceErrors,
  planById,
  savingOf,
  type DocumentProblem,
  type LicenceCategory,
  type LicenceDocumentId,
  type LicenceErrors,
  type LicenceField,
  type LicencePlanId,
  type LicenceRequest,
} from "./licence";

const PLAN_ART: Record<LicencePlanId, StaticImageData> = {
  booklet: bookletArt,
  card: bookletCardArt,
};

const DOCUMENT_ICON = {
  photo: UsersIcon,
  licence: LicenceIcon,
  passport: PassportIcon,
} satisfies Record<LicenceDocumentId, unknown>;

const DOCUMENT_IDS = new Set<string>(LICENCE_DOCUMENTS.map((document) => document.id));

function isDocumentField(field: LicenceField): field is LicenceDocumentId {
  return DOCUMENT_IDS.has(field);
}

/** Where the page scrolls to for each field's error. Radio groups point at
 *  their first option, which is also what a keyboard user lands on. */
const FIELD_TARGET: Record<LicenceField, string> = {
  name: "licence-name",
  gender: "licence-gender-male",
  phone: "licence-phone",
  email: "licence-email",
  category: "licence-category-A",
  photo: "licence-doc-photo",
  licence: "licence-doc-licence",
  passport: "licence-doc-passport",
  address: "licence-address",
  declared: "licence-declared",
};

/** The API's complaint about an upload, as one of the two problems the page
 *  already words. It only gets this far if the browser's own check missed
 *  something, such as a renamed file. */
function documentErrorsFrom(error: unknown): Partial<Record<LicenceDocumentId, DocumentProblem>> {
  if (!(error instanceof ApiError) || error.status !== 400) return {};
  const details = error.details;
  if (typeof details !== "object" || details === null) return {};
  const found: Partial<Record<LicenceDocumentId, DocumentProblem>> = {};
  for (const { id, kind } of LICENCE_DOCUMENTS) {
    const messages = (details as Record<string, unknown>)[`attachment_${kind}`];
    if (messages) found[id] = /too large/i.test(String(messages)) ? "size" : "type";
  }
  return found;
}

/*
 * The international driving licence request, on one page.
 *
 * Built from the client's design, with two deliberate departures:
 *
 * - "Send request" rather than "continue to payment": nothing is charged on the
 *   site. Same reasoning as the visa wizard — a payment step we cannot honour
 *   would be a lie.
 * - The steps are numbered and the order summary sits beside them on a desktop
 *   (sticky), and after them on a phone, so the price is never more than a
 *   glance away and a phone never carries a second fixed bar above the bottom
 *   navigation.
 *
 * The three documents are uploaded with the request, in the same call, and
 * kept where only staff can open them (see the API's PrivateMediaStorage). If
 * the request cannot be sent at all, WhatsApp is offered instead, with the
 * order written out, and the applicant attaches the documents there.
 *
 * Errors are held back until the first attempt to send: a form that turns red
 * while it is being filled in reads as scolding.
 */
export function LicenceRequestForm({ serviceId }: { serviceId: number | null }) {
  const t = useTranslations("LicencePage");
  const tRequest = useTranslations("RequestForm");
  const locale = useLocale() as Locale;
  const topRef = useRef<HTMLDivElement>(null);

  const [request, setRequest] = useState<LicenceRequest>(EMPTY_LICENCE_REQUEST);
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  // What the API refused that the browser let through; cleared per document
  // as soon as that document is replaced.
  const [serverDocErrors, setServerDocErrors] = useState<
    Partial<Record<LicenceDocumentId, DocumentProblem>>
  >({});
  const [submitted, setSubmitted] = useState<null | { waUrl: string }>(null);

  const set = <K extends keyof LicenceRequest>(key: K, value: LicenceRequest[K]) => {
    setRequest((prev) => ({ ...prev, [key]: value }));
  };

  const setDocument = (id: LicenceDocumentId, file: File | undefined) => {
    setRequest((prev) => ({ ...prev, documents: { ...prev.documents, [id]: file } }));
    setServerDocErrors((prev) => {
      // Deleted, not set to undefined: these are spread over the browser's
      // own findings, and an undefined here would hide one of them.
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const found = licenceErrors(request);
  // A missing answer waits for the first send. A file that will not do is
  // said at once: they have just picked it, and the fix is to pick another.
  const errors: LicenceErrors = attempted
    ? { ...found, ...serverDocErrors }
    : {
        ...Object.fromEntries(
          LICENCE_DOCUMENTS.map(({ id }) => [id, found[id] === "required" ? undefined : found[id]]),
        ),
        ...serverDocErrors,
      };
  const plan = planById(request.plan);
  const price = (amount: number) => formatPrice(amount, locale);
  const planName = t(`plans.${plan.id}.name`);
  const categoryLabel = (category: LicenceCategory) =>
    `${t(`categories.${category}`)} – ${category}`;

  function errorText(field: LicenceField): string | undefined {
    const error = errors[field];
    if (!error) return undefined;
    if (isDocumentField(field)) {
      return t(`errors.documents.${error as "required" | DocumentProblem}`, {
        document: t(`documents.${field}.title`),
      });
    }
    if (error === "invalid") return field === "phone" ? tRequest("phoneInvalid") : tRequest("emailInvalid");
    return t(`errors.${field}`);
  }

  function whatsappMessage(uploaded: boolean): string {
    return [
      t("wa.intro"),
      `• ${t("wa.plan")}: ${planName} (${price(plan.price)})`,
      request.category && `• ${t("wa.category")}: ${categoryLabel(request.category)}`,
      `• ${t("wa.name")}: ${request.name.trim()}`,
      `• ${t("wa.phone")}: ${normalizePhone(request.phone)}`,
      `• ${t("wa.delivery")}: ${request.delivery ? t("wa.deliveryYes") : t("wa.deliveryNo")}`,
      request.delivery && `• ${t("wa.address")}: ${request.address.trim()}`,
      "",
      uploaded ? t("wa.uploaded") : t("wa.attachHere"),
    ]
      .filter((line): line is string => line !== false)
      .join("\n");
  }

  function focusField(field: LicenceField) {
    const target = document.getElementById(FIELD_TARGET[field]);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    target?.focus({ preventScroll: true });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const first = firstErrorField({ ...licenceErrors(request), ...serverDocErrors });
    if (first) {
      setAttempted(true);
      focusField(first);
      return;
    }

    setSubmitting(true);
    setSendFailed(false);

    const attachments: InquiryAttachments = {};
    for (const { id, kind } of LICENCE_DOCUMENTS) attachments[kind] = request.documents[id];

    try {
      await createInquiry(
        {
          name: request.name.trim(),
          email: request.email.trim(),
          phone: normalizePhone(request.phone),
          service_type: "OTHER",
          service: serviceId,
          destination: null,
          travel_date: null,
          message: "",
          source: "WEBSITE",
          details: {
            licence_type: planName,
            licence_price: price(plan.price),
            gender: request.gender ? t(`genders.${request.gender}`) : "",
            licence_category: request.category ? categoryLabel(request.category) : "",
            delivery: request.delivery ? t("wa.deliveryYes") : t("wa.deliveryNo"),
            delivery_address: request.delivery ? request.address.trim() : "",
            documents: t("details.documentsUploaded"),
          },
        },
        attachments,
      );
    } catch (error) {
      setSubmitting(false);
      const refused = documentErrorsFrom(error);
      const firstRefused = LICENCE_DOCUMENTS.find(({ id }) => refused[id])?.id;
      if (firstRefused) {
        // A file the API would not take: say which, on the file, and let
        // them swap it. Nothing was saved.
        setServerDocErrors(refused);
        setAttempted(true);
        focusField(firstRefused);
        return;
      }
      // Anything else (offline, the server down, too many attempts) leaves
      // the form as it was, to try again, with WhatsApp offered beside it.
      setSendFailed(true);
      return;
    }

    setSubmitting(false);
    setSubmitted({ waUrl: whatsappLink(whatsappMessage(true)) });
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (submitted) {
    return (
      <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-28">
        <div className="border-sand-200 rounded-3xl border bg-white p-6 text-center shadow-sm sm:p-10">
          <div className="bg-success-50 text-success-600 mx-auto grid h-16 w-16 place-items-center rounded-full">
            <CheckIcon className="h-8 w-8" />
          </div>
          <h2 className="text-navy-900 mt-5 text-2xl font-bold">{t("success.title")}</h2>
          <p className="text-sand-600 mt-2 leading-7">{t("success.body")}</p>

          <div className="bg-sand-50 mx-auto mt-6 max-w-md rounded-2xl p-4 text-start">
            <p className="text-sand-500 mb-2.5 text-xs font-semibold">{t("success.documents")}</p>
            <ul className="grid gap-2">
              {LICENCE_DOCUMENTS.map(({ id }) => {
                const Icon = DOCUMENT_ICON[id];
                return (
                  <li key={id} className="text-navy-900 flex items-center gap-3 text-sm font-semibold">
                    <span className="bg-navy-900 text-gold-400 grid h-8 w-8 shrink-0 place-items-center rounded-full">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">{t(`documents.${id}.title`)}</span>
                    <CheckIcon className="text-success-600 h-4 w-4 shrink-0" />
                  </li>
                );
              })}
            </ul>
          </div>

          <a
            href={submitted.waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants("outline", "lg"), "mt-7 w-full sm:w-auto")}
          >
            <WhatsAppIcon className="text-whatsapp h-5 w-5" />
            {t("success.whatsapp")}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-28">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8"
      >
        <div className="flex min-w-0 flex-col gap-5">
          {/* 1. Which licence */}
          <Step number={1} title={t("steps.plan.title")} note={t("steps.plan.note")}>
            <div
              role="radiogroup"
              aria-label={t("steps.plan.title")}
              className="grid grid-cols-2 gap-3 pt-1 sm:gap-4"
            >
              {LICENCE_PLANS.map((option) => {
                const selected = request.plan === option.id;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      // Not overflow-hidden: the "most requested" badge sits
                      // across the top border. The picture rounds its own corners.
                      "relative flex cursor-pointer flex-col rounded-2xl border-2 bg-white transition-[border-color,box-shadow,background-color] duration-200",
                      "has-focus-visible:ring-gold-500/40 has-focus-visible:ring-4",
                      selected
                        ? "border-gold-500 bg-gold-50/40 shadow-md"
                        : "border-sand-200 hover:border-navy-200",
                    )}
                  >
                    <input
                      type="radio"
                      name="plan"
                      value={option.id}
                      checked={selected}
                      onChange={() => {
                        set("plan", option.id);
                      }}
                      className="sr-only"
                    />

                    {option.popular ? (
                      <span className="bg-navy-900 text-gold-400 absolute -top-3.5 start-4 z-10 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold shadow-md">
                        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-current">
                          <path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" />
                        </svg>
                        {t("popular")}
                      </span>
                    ) : null}

                    {/* The real product, not a drawing of one: the booklet,
                        and the card on top of it. */}
                    <span className="from-sand-100 to-sand-200/70 relative aspect-4/3 w-full shrink-0 overflow-hidden rounded-t-[14px] bg-linear-to-br">
                      <Image
                        src={PLAN_ART[option.id]}
                        alt={t(`plans.${option.id}.imageAlt`)}
                        fill
                        sizes="(min-width: 640px) 300px, 45vw"
                        className="object-contain px-2 pt-4 pb-2 drop-shadow-[0_10px_14px_rgb(6_9_64/0.22)] sm:px-4 sm:pt-5 sm:pb-3"
                      />
                    </span>

                    <span className="flex min-w-0 flex-1 flex-col justify-center p-2.5 sm:p-4">
                      <span className="bg-success-50 text-success-600 mb-1.5 inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[11px] font-bold sm:mb-2 sm:px-2.5 sm:text-xs">
                        {t("save", { amount: price(savingOf(option)) })}
                      </span>
                      <span className="text-navy-900 block text-sm leading-5 font-bold sm:text-base sm:leading-6">
                        {t(`plans.${option.id}.name`)}
                      </span>
                      <span className="text-sand-500 mt-0.5 block text-xs leading-5 sm:text-sm">
                        {t(`plans.${option.id}.description`)}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-baseline gap-x-2 sm:mt-2">
                        <span className="text-navy-900 text-lg font-bold sm:text-2xl">{price(option.price)}</span>
                        <span className="text-sand-400 text-xs line-through sm:text-sm">{price(option.was)}</span>
                      </span>
                    </span>

                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-3 end-3 grid h-6 w-6 place-items-center rounded-full border-2 transition-colors",
                        selected ? "border-gold-500 bg-gold-500" : "border-sand-300 bg-white",
                      )}
                    >
                      {selected ? <CheckIcon className="text-navy-900 h-3.5 w-3.5" /> : null}
                    </span>
                  </label>
                );
              })}
            </div>
          </Step>

          {/* 2. Who it is for */}
          <Step number={2} title={t("steps.applicant.title")} note={t("steps.applicant.note")}>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              <FormField
                label={t("labels.name")}
                htmlFor="licence-name"
                required
                error={errorText("name")}
                className="sm:col-span-2"
              >
                <input
                  id="licence-name"
                  autoComplete="name"
                  aria-invalid={Boolean(errors.name)}
                  className={cn(controlClass, errors.name && "border-danger-600")}
                  placeholder={t("placeholders.name")}
                  value={request.name}
                  onChange={(event) => {
                    set("name", event.target.value);
                  }}
                />
              </FormField>

              {/* The field's label points at the group, not its first option:
                  a label tied to the "male" radio would be read as part of
                  that option's name ("gender male") but not the other's. */}
              <FormField
                label={t("labels.gender")}
                htmlFor="licence-gender"
                required
                error={errorText("gender")}
              >
                <div
                  id="licence-gender"
                  role="radiogroup"
                  aria-label={t("labels.gender")}
                  className="grid grid-cols-2 gap-2"
                >
                  {GENDERS.map((gender) => (
                    <label
                      key={gender}
                      className={cn(
                        "flex h-12 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold transition-colors",
                        "has-focus-visible:ring-gold-500/40 has-focus-visible:ring-4",
                        request.gender === gender
                          ? "border-gold-500 bg-gold-50 text-navy-900"
                          : errors.gender
                            ? "border-danger-600 text-sand-600 bg-white"
                            : "border-sand-200 text-sand-600 hover:border-navy-300 bg-white",
                      )}
                    >
                      <input
                        id={`licence-gender-${gender}`}
                        type="radio"
                        name="gender"
                        value={gender}
                        checked={request.gender === gender}
                        onChange={() => {
                          set("gender", gender);
                        }}
                        className="sr-only"
                      />
                      {t(`genders.${gender}`)}
                    </label>
                  ))}
                </div>
              </FormField>

              <FormField
                label={t("labels.phone")}
                htmlFor="licence-phone"
                required
                hint={tRequest("phoneHint")}
                error={errorText("phone")}
              >
                <PhoneField
                  id="licence-phone"
                  value={request.phone}
                  onChange={(next) => {
                    set("phone", next);
                  }}
                  hasError={Boolean(errors.phone)}
                />
              </FormField>

              <FormField
                label={t("labels.email")}
                htmlFor="licence-email"
                required
                error={errorText("email")}
                className="sm:col-span-2"
              >
                <input
                  id="licence-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  inputMode="email"
                  aria-invalid={Boolean(errors.email)}
                  className={cn(controlClass, "text-start", errors.email && "border-danger-600")}
                  placeholder="name@example.com"
                  value={request.email}
                  onChange={(event) => {
                    set("email", event.target.value);
                  }}
                />
              </FormField>
            </div>
          </Step>

          {/* 3. Class on the local licence */}
          <Step number={3} title={t("steps.category.title")} note={t("steps.category.note")}>
            <div
              role="radiogroup"
              aria-label={t("steps.category.title")}
              className="grid grid-cols-4 gap-1.5 sm:gap-3"
            >
              {LICENCE_CATEGORIES.map((category) => {
                const selected = request.category === category;
                // The letter under the card, as on the client's reference —
                // it is what the applicant reads off their own licence.
                return (
                  <label key={category} className="group flex cursor-pointer flex-col items-center gap-1.5">
                    <input
                      id={`licence-category-${category}`}
                      type="radio"
                      name="category"
                      value={category}
                      checked={selected}
                      onChange={() => {
                        set("category", category);
                      }}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        "flex min-h-24 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 bg-white px-1 py-2.5 text-center transition-colors sm:min-h-32 sm:gap-2.5 sm:rounded-2xl sm:px-2 sm:py-4",
                        "peer-focus-visible:ring-gold-500/40 peer-focus-visible:ring-4",
                        selected
                          ? "border-gold-500 bg-gold-50 text-navy-900"
                          : errors.category
                            ? "border-danger-600/60 text-navy-900"
                            : "border-sand-200 text-navy-900 group-hover:border-navy-200",
                      )}
                    >
                      <CategoryArt category={category} className="h-8 w-11 sm:h-12 sm:w-16 rtl:-scale-x-100" />
                      <span className="text-[11px] leading-4 font-bold text-balance sm:text-sm sm:leading-5">{t(`categories.${category}`)}</span>
                    </span>
                    <span
                      className={cn(
                        "text-sm font-bold transition-colors sm:text-base",
                        selected ? "text-gold-700" : "text-sand-500",
                      )}
                    >
                      {category}
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.category ? (
              <p role="alert" className="text-danger-600 mt-2 text-xs font-medium">
                {errorText("category")}
              </p>
            ) : null}
          </Step>

          {/* 4. Documents, uploaded with the request */}
          <Step number={4} title={t("steps.documents.title")} note={t("steps.documents.note")}>
            <ul className="grid gap-3 sm:grid-cols-3">
              {LICENCE_DOCUMENTS.map(({ id }) => (
                <li key={id}>
                  <DocumentUpload
                    id={id}
                    Icon={DOCUMENT_ICON[id]}
                    file={request.documents[id]}
                    error={errorText(id)}
                    onChange={(file) => {
                      setDocument(id, file);
                    }}
                  />
                </li>
              ))}
            </ul>

            {/* The declaration is about these documents, so it sits right
                under them rather than by the send button. */}
            <div className="mt-3">
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-sm leading-6 transition-colors",
                  "has-focus-visible:ring-gold-500/40 has-focus-visible:ring-4",
                  request.declared
                    ? "border-gold-500 bg-gold-50/50"
                    : errors.declared
                      ? "border-danger-600/60"
                      : "border-sand-200",
                )}
              >
                <input
                  id="licence-declared"
                  type="checkbox"
                  checked={request.declared}
                  onChange={(event) => {
                    set("declared", event.target.checked);
                  }}
                  aria-invalid={Boolean(errors.declared)}
                  className="accent-navy-900 mt-1 h-4 w-4 shrink-0"
                />
                <span className={cn("text-navy-800", errors.declared && "text-danger-600")}>
                  {t("declaration")}
                </span>
              </label>
              {errors.declared ? (
                <p role="alert" className="text-danger-600 mt-1.5 text-xs font-medium">
                  {errorText("declared")}
                </p>
              ) : null}
            </div>

            <p className="text-sand-600 mt-3 flex items-start gap-2 text-xs leading-5">
              <ShieldIcon className="text-success-600 h-4 w-4 shrink-0" />
              {t("documents.privacy")}
            </p>
          </Step>

          {/* 5. Delivery, optional */}
          <Step number={5} title={t("steps.delivery.title")} badge={t("steps.delivery.optional")}>
            <label className="border-sand-200 has-checked:border-gold-500 has-checked:bg-gold-50/50 has-focus-visible:ring-gold-500/40 flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors has-focus-visible:ring-4">
              <input
                type="checkbox"
                role="switch"
                checked={request.delivery}
                onChange={(event) => {
                  set("delivery", event.target.checked);
                }}
                className="peer sr-only"
              />
              {/* A switch rather than a bare checkbox: this turns a section
                  of the form on, which is what a switch says. */}
              <span
                aria-hidden="true"
                className="bg-sand-300 peer-checked:bg-navy-900 relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors after:absolute after:top-0.5 after:start-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-[inset-inline-start] after:duration-200 peer-checked:after:start-5.5"
              />
              <span>
                <span className="text-navy-900 block text-sm font-bold">{t("delivery.toggle")}</span>
                <span className="text-sand-500 mt-0.5 block text-xs leading-5">
                  {t("delivery.toggleHint")}
                </span>
              </span>
            </label>

            {request.delivery ? (
              <div className="mt-4 flex flex-col gap-3">
                <FormField
                  label={t("labels.address")}
                  htmlFor="licence-address"
                  required
                  error={errorText("address")}
                >
                  <textarea
                    id="licence-address"
                    rows={3}
                    autoComplete="street-address"
                    aria-invalid={Boolean(errors.address)}
                    className={cn(controlClass, "resize-none", errors.address && "border-danger-600")}
                    placeholder={t("placeholders.address")}
                    value={request.address}
                    onChange={(event) => {
                      set("address", event.target.value);
                    }}
                  />
                </FormField>
                <ul className="text-sand-600 flex flex-col gap-1.5 text-xs leading-5">
                  <li>• {t("delivery.feesNote")}</li>
                  <li>• {t("delivery.timeNote")}</li>
                </ul>
              </div>
            ) : null}
          </Step>
        </div>

        {/* The order, its price, and the send button. Beside the steps on a
            desktop and pinned as the page scrolls; after them on a phone. */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="border-sand-200 overflow-hidden rounded-3xl border bg-white shadow-sm">
            <div className="bg-navy-900 flex items-center gap-3 p-4 text-white">
              <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-white/10">
                <Image src={PLAN_ART[plan.id]} alt="" fill sizes="48px" className="object-contain p-1" />
              </span>
              <span className="min-w-0">
                <span className="text-gold-400 block text-xs font-semibold">{t("summary.title")}</span>
                <span className="block leading-6 font-bold">{planName}</span>
              </span>
            </div>

            <dl className="divide-sand-100 divide-y px-4 text-sm">
              <SummaryRow label={t("summary.category")}>
                {request.category ? (
                  categoryLabel(request.category)
                ) : (
                  <span className="text-sand-400 font-normal">{t("summary.notChosen")}</span>
                )}
              </SummaryRow>
              <SummaryRow label={t("summary.delivery")}>
                {request.delivery ? t("summary.deliveryOn") : t("summary.deliveryOff")}
              </SummaryRow>
            </dl>

            <div className="border-sand-200 bg-sand-50 border-t p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-navy-900 text-sm font-bold">{t("summary.price")}</span>
                <span className="flex items-baseline gap-2">
                  <span className="text-sand-400 text-sm line-through">{price(plan.was)}</span>
                  <span className="text-navy-900 text-2xl font-bold">{price(plan.price)}</span>
                </span>
              </div>
              {request.delivery ? (
                <p className="text-sand-500 mt-1 text-xs leading-5">{t("summary.deliveryExtra")}</p>
              ) : null}
            </div>
          </div>

          <p className="border-warning-600/25 bg-warning-50 text-navy-800 rounded-2xl border p-3.5 text-xs leading-6">
            {t("notice")}
          </p>

          {sendFailed ? (
            <div role="alert" className="border-danger-600/30 bg-danger-50 rounded-2xl border p-4">
              <p className="text-danger-600 text-sm font-bold">{t("sendError.title")}</p>
              <p className="text-navy-800 mt-1 text-xs leading-6">{t("sendError.body")}</p>
              <a
                href={whatsappLink(whatsappMessage(false))}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants("whatsapp", "md"), "mt-3 w-full")}
              >
                <WhatsAppIcon className="h-5 w-5" />
                {t("sendError.whatsapp")}
              </a>
            </div>
          ) : null}

          <Button type="submit" size="lg" disabled={submitting} className="w-full">
            {submitting ? t("submitting") : t("submit")}
          </Button>

          <p className="text-sand-500 text-xs leading-6">{t("smallPrint")}</p>
        </aside>
      </form>
    </div>
  );
}

function Step({
  number,
  title,
  note,
  badge,
  children,
}: {
  number: number;
  title: string;
  note?: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-sand-200 rounded-3xl border bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex items-start gap-3 sm:mb-5">
        <span className="bg-navy-900 text-gold-400 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold">
          {number}
        </span>
        <div className="min-w-0 pt-0.5">
          <h2 className="text-navy-900 flex flex-wrap items-center gap-2 text-lg leading-7 font-bold">
            {title}
            {badge ? (
              <span className="bg-sand-100 text-sand-600 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                {badge}
              </span>
            ) : null}
          </h2>
          {note ? <p className="text-sand-500 mt-0.5 text-sm leading-6">{note}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-sand-500 shrink-0">{label}</dt>
      <dd className="text-navy-900 text-end font-semibold">{children}</dd>
    </div>
  );
}

/** The four classes as bold line art, after the client's reference: heavy
 *  enough to read at a glance on a phone, in whatever colour the card gives
 *  it. Drawn facing right; the card mirrors them in RTL so they face the way
 *  the page reads. */
function CategoryArt({ category, className }: { category: LicenceCategory; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {category === "A" ? (
        // Motorcycle
        <>
          <circle cx="13" cy="34" r="8" />
          <circle cx="51" cy="34" r="8" />
          <path d="M13 34 20 22h14l6 4h8" />
          <path d="M24 34h10l6-8" />
          <path d="M44 15h-5" />
          <path d="M44 15l7 19" />
        </>
      ) : category === "B" ? (
        // Passenger car
        <>
          <path d="M11 33H8a3 3 0 0 1-3-3v-4a3 3 0 0 1 2.4-2.9L15 22l6.4-7.2A3 3 0 0 1 23.6 14h17.2a3 3 0 0 1 2.1.9L50 22l7.2 1.4A3 3 0 0 1 59.6 26.3V30a3 3 0 0 1-3 3H53" />
          <path d="M23 33h18" />
          <circle cx="17" cy="33" r="5.5" />
          <circle cx="47" cy="33" r="5.5" />
          <path d="M15 22h35" />
          <path d="M32 14v8" />
        </>
      ) : category === "C" ? (
        // Goods vehicle
        <>
          <path d="M10 33H6a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2h30a2 2 0 0 1 2 2v22" />
          <path d="M38 17h10.5a2 2 0 0 1 1.5.7l6.5 7.6a2 2 0 0 1 .5 1.3V31a2 2 0 0 1-2 2h-2" />
          <path d="M21 33h22" />
          <path d="M45 17v9h12" />
          <circle cx="15.5" cy="34" r="5" />
          <circle cx="48" cy="34" r="5" />
        </>
      ) : (
        // Bus, more than eight seats
        <>
          <path d="M11 36H8a3 3 0 0 1-3-3V11a4 4 0 0 1 4-4h46a4 4 0 0 1 4 4v22a3 3 0 0 1-3 3h-3" />
          <path d="M22 36h20" />
          <path d="M5 22h54" />
          <path d="M19 7v15M32 7v15M45 7v15" />
          <circle cx="16.5" cy="37" r="5" />
          <circle cx="47.5" cy="37" r="5" />
        </>
      )}
    </svg>
  );
}
