import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { PageHeader } from "@/components/layout/PageHeader";
import { ServiceRequestForm } from "@/components/forms/ServiceRequestForm";
import { ServiceAssurance } from "@/components/services/ServiceAssurance";
import { HowItWorks } from "@/components/services/HowItWorks";
import { FaqSection } from "@/components/ui/FaqSection";
import { FeaturedFlightDeals } from "@/components/flights/FeaturedFlightDeals";
import { toRequestFields } from "@/features/requests/fields";
import { getInquiryFields } from "@/lib/api/inquiry-fields";
import { safeResults } from "@/lib/api/client";
import { getPageHero } from "@/lib/api/page-heroes";
import { getFlightDealBySlug } from "@/lib/api/flights";
import { fetchDetail } from "@/lib/api/fetch-detail";
import { formatPrice } from "@/lib/utils/format-date";
import { daysUntilIso } from "@/lib/utils/dates";
import type { Locale } from "@/i18n/routing";

interface FlightsPageProps {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{
    from?: string;
    search?: string;
    depart?: string;
    return?: string;
    pax?: string;
    /** A flight offer's slug: the card that was clicked. */
    offer?: string;
  }>;
}

export async function generateMetadata({ params }: FlightsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "FlightsPage" });
  return { title: t("title"), description: t("description") };
}

export default async function FlightsPage({ params, searchParams }: FlightsPageProps) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const [t, tForm, tFlights, hero, inquiryFields, offer] = await Promise.all([
    getTranslations("FlightsPage"),
    getTranslations("RequestForm"),
    getTranslations("Flights"),
    getPageHero("flights").catch(() => null),
      safeResults(getInquiryFields({ service_type: "FLIGHT" })),
    // The offer is looked up rather than read off the URL, so what the form
    // says was chosen is what we actually sell. Unknown or unreachable: the
    // form simply opens empty, as it would without one.
    query.offer ? fetchDetail(getFlightDealBySlug(query.offer)).catch(() => null) : null,
  ]);

  // The hero widget hands its answers over as query params so the traveller
  // never re-types what they already told us.
  const defaults: Record<string, string> = {};
  if (query.from) defaults.from = query.from;
  if (query.search) defaults.to = query.search;
  if (query.depart) defaults.depart = query.depart;
  if (query.return) defaults.return = query.return;
  if (query.pax) defaults.passengers = query.pax;

  /*
   * A flight offer card was clicked: open the form with that fare filled in —
   * the same fields its detail page used to hand over — and send the offer
   * itself with the request, so the agent knows which fare was asked about.
   */
  const isArabic = locale === "ar";
  let offerContext: { key: string; label: string; value: string }[] | undefined;
  let offerNotice: string | undefined;
  if (offer) {
    const origin = isArabic ? offer.origin_city_ar : offer.origin_city_en;
    const destination = isArabic ? offer.destination_city_ar : offer.destination_city_en;
    const airline =
      (isArabic ? offer.airline_name_ar : offer.airline_name_en) || offer.airline_name_en;
    // Joined with a word, not an arrow: "→" does not turn round in Arabic,
    // so it would point from Dubai to Riyadh.
    const route = `${origin} (${offer.origin_airport_code}) ${tFlights("routeTo")} ${destination} (${offer.destination_airport_code})`;
    const price = formatPrice(offer.price_from, locale, offer.currency);
    defaults.from = origin;
    defaults.to = destination;
    // Only dates still ahead: a fare that started in the past would fill the
    // form with a date it then refuses ("can't be in the past"). Left blank,
    // the traveller picks theirs.
    const isAhead = (iso: string | null) => (daysUntilIso(iso) ?? -1) >= 0;
    if (offer.departure_date && isAhead(offer.departure_date)) {
      defaults.depart = offer.departure_date;
      if (offer.return_date && isAhead(offer.return_date)) defaults.return = offer.return_date;
    }
    offerContext = [
      {
        key: "flight_offer",
        label: t("selectedOffer"),
        value: [isArabic ? offer.title_ar : offer.title_en, airline, route, price]
          .filter(Boolean)
          .join(" — "),
      },
    ];
    offerNotice = t("offerNotice", { route, price });
  }

  const steps = (["send", "options", "issue"] as const).map((id) => ({
    id,
    title: t(`how.steps.${id}.title`),
    body: t(`how.steps.${id}.body`),
  }));

  const faqItems = (["cost", "reply", "change", "multicity"] as const).map((id) => ({
    id,
    question: t(`faq.items.${id}.q`),
    answer: t(`faq.items.${id}.a`),
  }));

  const arrivedFromSearch = Object.keys(defaults).length > 0;

  // What to ask for this service, as the panel defines it. An
  // unreachable API leaves the contact half of the form, which still
  // reaches an agent.
  const requestFields = toRequestFields(inquiryFields, locale === "ar");

  return (
    <>
      <PageHeader hero={hero} isArabic={locale === "ar"} title={t("title")} description={t("description")} />

      {/* The request form comes first. Someone arriving from the homepage
          search has already told us where they want to go; burying the form
          under a wall of deals means the one who finds nothing matching does
          not know there is anything below to scroll to. */}
      <Section id="request" className="scroll-mt-20">
        <Container className="max-w-4xl">
          <ServiceRequestForm
            serviceType="FLIGHT"
            fields={requestFields}
            defaults={defaults}
            context={offerContext}
            title={t("formTitle")}
            notice={offerNotice ?? (arrivedFromSearch ? tForm("prefilledNotice") : undefined)}
          />
        </Container>
      </Section>

      {/* Suggestions, once the ask is out of the way. */}
      <FeaturedFlightDeals />
      <HowItWorks
        title={t("how.title")}
        description={t("how.description")}
        steps={steps}
        className="bg-white"
      />
      <FaqSection title={t("faq.title")} items={faqItems} />
      <ServiceAssurance />
    </>
  );
}
