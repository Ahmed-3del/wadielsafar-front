"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";
import { CheckIcon, SearchIcon, WhatsAppIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";
import { contactHref } from "@/lib/utils/contact-link";
import { formatDate } from "@/lib/utils/format-date";
import { whatsappLink } from "@/lib/utils/whatsapp";
import type { Locale } from "@/i18n/routing";
import { DATA_UPDATED, VISA_COUNTRIES } from "./data";
import { filterRows, isVisaFree, resolveVisa, sortByPopularity, statusesIn, type FinderRow } from "./logic";
import {
  NATIONALITIES,
  RESIDENCES,
  type Bilingual,
  type Nationality,
  type Residence,
  type VisaAnswer,
  type VisaCountry,
  type VisaStatus,
} from "./types";

/** Cards shown at first, and how many more each "show more" adds. */
const FIRST_PAGE = 12;
const NEXT_PAGE = 24;

// Sorted once: the order never depends on who is asking.
const COUNTRIES = sortByPopularity(VISA_COUNTRIES);

// Side by side on a wide screen however many of the four are showing.
const labelClass = "block text-sm font-medium text-navy-900 lg:min-w-0 lg:flex-1";

const fieldClass =
  "mt-1.5 h-12 w-full rounded-xl border border-sand-300 bg-white px-3.5 text-base text-navy-900 placeholder:text-sand-400 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500";

/*
 * Easiest entry in green, anything with a form to fill in gold, a visa in
 * advance in plain sand — the three answers a reader is scanning the grid for.
 */
function statusTone(status: VisaStatus | undefined): string {
  if (!status) return "bg-sand-100 text-sand-600";
  if (isVisaFree(status)) return "bg-success-50 text-success-600";
  if (status === "visa_required") return "bg-navy-50 text-navy-900";
  return "bg-gold-50 text-gold-800";
}

function Flag({ country, className }: { country: VisaCountry; className?: string }) {
  const box = cn(
    "relative grid h-9 w-12 shrink-0 place-items-center overflow-hidden rounded-md border border-sand-200 bg-sand-100",
    className,
  );
  // A few territories have no ISO code and so no flag: their initial instead.
  if (!country.code) {
    return (
      <span aria-hidden="true" className={cn(box, "text-sm font-bold text-navy-900")}>
        {country.nameEn.charAt(0)}
      </span>
    );
  }
  return (
    <span className={box}>
      {/* Tiny, self-hosted and already the size they are shown at, so there
          is nothing for the optimiser to do. */}
      <Image src={`/flags/${country.code}.png`} alt="" fill unoptimized className="object-cover" />
    </span>
  );
}

/*
 * "Where do I need a visa?", answered from the client's own table of
 * destinations, for a Saudi passport or for a resident of another
 * nationality. It ends where the client asked it to: at a conversation with
 * the team, on WhatsApp or through the contact form — not at an application.
 */
export function VisaFinder() {
  const t = useTranslations("VisaFinder");
  const locale = useLocale() as Locale;
  const isArabic = locale === "ar";
  const pick = (text: Bilingual) => text[locale];

  const [nationality, setNationality] = useState<Nationality>("saudi");
  const [otherNationality, setOtherNationality] = useState("");
  const [residence, setResidence] = useState<Residence>("saudi");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<VisaStatus | "">("");
  const [limit, setLimit] = useState(FIRST_PAGE);
  const [active, setActive] = useState<FinderRow | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const rows = useMemo<FinderRow[]>(
    () => COUNTRIES.map((country) => ({ country, answer: resolveVisa(country, nationality, residence) })),
    [nationality, residence],
  );
  const statuses = useMemo(() => statusesIn(rows), [rows]);
  const statusLabel = (value: VisaStatus) => t(`statuses.${value}`);
  const filtered = filterRows(rows, query, status, statusLabel);
  const shown = filtered.slice(0, limit);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  /* Who is asking changes every answer, so a type picked for the last
     traveller may not exist for this one. */
  function changeTraveller(next: { nationality?: Nationality; residence?: Residence }) {
    if (next.nationality) setNationality(next.nationality);
    if (next.residence) setResidence(next.residence);
    setStatus("");
    setLimit(FIRST_PAGE);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const nationalityName =
    nationality === "other"
      ? otherNationality.trim() || t("otherFallback")
      : t(`nationalities.${nationality}`);

  const nameOf = (country: VisaCountry) => (isArabic ? country.nameAr : country.nameEn);

  return (
    <div>
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-gold-700">{t("eyebrow")}</p>
        <h2 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">{t("title")}</h2>
        <p className="mt-2 text-sm text-sand-600 sm:text-base">{t("intro")}</p>
      </div>

      <form
        onSubmit={onSearch}
        className="mt-5 grid gap-3 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:mt-6 sm:grid-cols-2 sm:gap-4 sm:p-5 lg:flex lg:items-end"
      >
        <label className={labelClass}>
          {t("nationality")}
          <select
            value={nationality}
            onChange={(e) => { changeTraveller({ nationality: e.target.value as Nationality }); }}
            className={fieldClass}
          >
            {NATIONALITIES.map((option) => (
              <option key={option} value={option}>
                {t(`nationalities.${option}`)}
              </option>
            ))}
          </select>
        </label>

        {nationality === "other" ? (
          <label className={labelClass}>
            {t("otherNationality")}
            <input
              value={otherNationality}
              onChange={(e) => { setOtherNationality(e.target.value); }}
              placeholder={t("otherNationalityPlaceholder")}
              className={fieldClass}
            />
          </label>
        ) : null}

        {nationality !== "saudi" ? (
          <label className={labelClass}>
            {t("residence")}
            <select
              value={residence}
              onChange={(e) => { changeTraveller({ residence: e.target.value as Residence }); }}
              className={fieldClass}
            >
              {RESIDENCES.map((option) => (
                <option key={option} value={option}>
                  {t(`residences.${option}`)}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className={labelClass}>
          {t("destination")}
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(FIRST_PAGE);
            }}
            placeholder={t("destinationPlaceholder")}
            className={fieldClass}
          />
        </label>

        <button
          type="submit"
          className={cn(buttonVariants("primary", "md"), "h-12 w-full sm:col-span-full lg:w-auto lg:shrink-0")}
        >
          <SearchIcon className="h-5 w-5" />
          {t("search")}
        </button>
      </form>

      <div ref={resultsRef} className="mt-6 flex scroll-mt-24 flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-navy-900" aria-live="polite">
          {t("count", { count: filtered.length })}
        </p>
        <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
          {t("typeLabel")}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as VisaStatus | "");
              setLimit(FIRST_PAGE);
            }}
            className="h-10 rounded-full border border-sand-300 bg-white px-3 text-sm text-navy-900 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
          >
            <option value="">{t("allTypes")}</option>
            {statuses.map((option) => (
              <option key={option} value={option}>
                {statusLabel(option)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {shown.length > 0 ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {shown.map((row) => (
            <li key={row.country.id}>
              <button
                type="button"
                onClick={() => { setActive(row); }}
                aria-haspopup="dialog"
                className="card-lift flex h-full w-full flex-col items-start gap-3 rounded-2xl border border-sand-200 bg-white p-3 text-start sm:p-4"
              >
                <Flag country={row.country} />
                <span className="text-sm font-bold leading-snug text-navy-900 sm:text-base">
                  {nameOf(row.country)}
                </span>
                <span
                  className={cn(
                    "mt-auto rounded-full px-2.5 py-1 text-[11px] font-semibold leading-tight sm:text-xs",
                    statusTone(row.answer?.status),
                  )}
                >
                  {row.answer ? statusLabel(row.answer.status) : t("dependsShort")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t("noResults")} description={t("noResultsBody")} className="mt-8" />
      )}

      {filtered.length > shown.length ? (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => { setLimit((value) => value + NEXT_PAGE); }}
            className={buttonVariants("outline", "md")}
          >
            {t("showMore")}
          </button>
        </div>
      ) : null}

      <p className="mt-6 text-xs text-sand-500">
        {t("disclaimer", { date: formatDate(`${DATA_UPDATED}T12:00:00`, locale) })}
      </p>

      {/* backdrop:* styles the ::backdrop pseudo-element, the only way to dim
          the page behind a top-layer dialog. */}
      <dialog
        ref={dialogRef}
        onClose={() => { setActive(null); }}
        onClick={(event) => {
          // A click on the backdrop lands on the dialog itself, never a child.
          if (event.target === dialogRef.current) setActive(null);
        }}
        aria-label={active ? t("details", { country: nameOf(active.country) }) : undefined}
        className="m-auto w-[min(94vw,560px)] rounded-2xl border border-sand-200 bg-white p-0 shadow-2xl backdrop:bg-navy-900/60 backdrop:backdrop-blur-sm"
      >
        {active ? (
          <VisaDetails
            country={active.country}
            answer={active.answer}
            name={nameOf(active.country)}
            nationalityName={nationalityName}
            dir={isArabic ? "rtl" : "ltr"}
            pick={pick}
            onClose={() => { setActive(null); }}
          />
        ) : null}
      </dialog>
    </div>
  );
}

interface VisaDetailsProps {
  country: VisaCountry;
  answer: VisaAnswer | null;
  name: string;
  nationalityName: string;
  dir: "rtl" | "ltr";
  pick: (text: Bilingual) => string;
  onClose: () => void;
}

function VisaDetails({ country, answer, name, nationalityName, dir, pick, onClose }: VisaDetailsProps) {
  const t = useTranslations("VisaFinder");

  let fees = t("feesAsk");
  if (answer?.fees) fees = pick(answer.fees);
  else if (answer && isVisaFree(answer.status)) fees = t("noFees");

  return (
    <div className="flex max-h-[88vh] flex-col" dir={dir}>
      <div className="flex items-center gap-3 border-b border-sand-200 px-5 py-4">
        <Flag country={country} />
        <p className="min-w-0 flex-1 text-lg font-bold text-navy-900">{name}</p>
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-sand-200 text-sand-600 transition-colors hover:border-navy-300 hover:text-navy-900"
          aria-label={t("close")}
        >
          <span aria-hidden="true" className="text-lg leading-none">&times;</span>
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-4 text-sm text-navy-900">
        {answer ? (
          <>
            <span className={cn("inline-block rounded-full px-3 py-1.5 text-sm font-bold", statusTone(answer.status))}>
              {t(`statuses.${answer.status}`)}
            </span>

            <dl className="mt-4 grid gap-3">
              <div>
                <dt className="font-semibold text-sand-600">{t("stay")}</dt>
                <dd className="mt-0.5 font-medium">{answer.stay ? pick(answer.stay) : t("stayUnknown")}</dd>
              </div>
              <div>
                <dt className="font-semibold text-sand-600">{t("fees")}</dt>
                <dd className="mt-0.5 font-medium">{fees}</dd>
              </div>
            </dl>

            {answer.note || answer.eligibilityMayVary ? (
              <p className="mt-4 rounded-xl bg-sand-50 p-3 leading-relaxed text-sand-700">
                {answer.note ? pick(answer.note) : null}
                {answer.note && answer.eligibilityMayVary ? " " : null}
                {answer.eligibilityMayVary ? t("eligibility") : null}
              </p>
            ) : null}

            <p className="mt-4 font-bold">{t("requirements")}</p>
            <ul className="mt-2 grid gap-2">
              {answer.requirements.map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
                  <span>{t(`requirementLabels.${key}`)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="leading-relaxed text-sand-700">{t("dependsLong")}</p>
        )}
      </div>

      <div className="grid gap-2 border-t border-sand-200 px-5 py-4 sm:grid-cols-2">
        <a
          href={whatsappLink(t("whatsappMessage", { country: name, nationality: nationalityName }))}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants("whatsapp", "md"), "w-full")}
        >
          <WhatsAppIcon className="h-5 w-5" />
          {t("contact")}
        </a>
        <Link
          href={contactHref({ service: "VISA", topic: `${name} - ${nationalityName}` })}
          className={cn(buttonVariants("outline", "md"), "w-full")}
        >
          {t("contactForm")}
        </Link>
      </div>
    </div>
  );
}
