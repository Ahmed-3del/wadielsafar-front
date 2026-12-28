import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MediaImage } from "@/components/ui/MediaImage";
import { CalendarIcon, PlaneMarkIcon } from "@/components/ui/icons";
import type { FlightDeal } from "@/types/flight";
import { formatDate, formatPrice } from "@/lib/utils/format-date";
import { daysUntilIso } from "@/lib/utils/dates";

interface FlightCardProps {
  flight: FlightDeal;
}

const badgeClass =
  "rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-medium text-sand-700 sm:px-2.5 sm:text-xs";

/*
 * One fare, read top to bottom in the order a traveller asks about it: who
 * flies it, from where to where, what the fare includes, from when, and what
 * it costs. Each of those has its own line — written as one run of text, the
 * details ran together and the card read as a paragraph.
 *
 * The card is the way in to booking it, so it opens the flight request form
 * with this offer already chosen (see /flights?offer=), not a page about it.
 */
export function FlightCard({ flight }: FlightCardProps) {
  const locale = useLocale();
  const t = useTranslations("Flights");
  const isArabic = locale === "ar";
  // airline_name_ar is optional upstream; the English name is the fallback.
  const airline =
    (isArabic ? flight.airline_name_ar : flight.airline_name_en) || flight.airline_name_en;
  const origin = isArabic ? flight.origin_city_ar : flight.origin_city_en;
  const destination = isArabic ? flight.destination_city_ar : flight.destination_city_en;
  // A fare whose start date has passed (or that never had one) still sells —
  // the price is a guide either way — so instead of a date in the past the
  // card invites the traveller to ask for the next one, as the client's design
  // does.
  const daysToDeparture = daysUntilIso(flight.departure_date);
  const isUpcoming = daysToDeparture !== null && daysToDeparture >= 0;

  return (
    <Link
      href={`/flights?offer=${encodeURIComponent(flight.slug)}#request`}
      className="card-lift group hover:border-gold-500/70 relative flex h-full flex-col rounded-2xl border border-sand-200 bg-white transition-colors"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-t-2xl">
        <MediaImage
          src={flight.cover_image}
          alt={destination}
          fill
          sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 28vw, (min-width: 640px) 45vw, 85vw"
          className="object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.07]"
        />
      </div>

      <div className="flex flex-1 flex-col p-3 text-center sm:p-4">
        {airline ? (
          <p className="truncate text-sm font-bold text-navy-900 sm:text-lg">{airline}</p>
        ) : null}

        {/* The route: each city over its airport code, a dashed line with the
            plane between them. Origin sits at the start of the line, so in
            Arabic it is on the right and the plane points left. */}
        <div className="mt-3 flex items-center gap-1 sm:gap-2">
          <RouteEnd city={origin} code={flight.origin_airport_code} />
          <span className="sr-only">{t("routeTo")}</span>
          <span aria-hidden="true" className="flex min-w-5 flex-1 items-center gap-1 text-gold-700 sm:min-w-8">
            <span className="h-0 flex-1 border-t-2 border-dashed border-gold-500/50" />
            <PlaneMarkIcon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            <span className="h-0 flex-1 border-t-2 border-dashed border-gold-500/50" />
          </span>
          <RouteEnd city={destination} code={flight.destination_airport_code} />
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          <span className={badgeClass}>{t(`tripTypes.${flight.trip_type}`)}</span>
          <span className={badgeClass}>{t(`cabinClasses.${flight.cabin_class}`)}</span>
          {flight.baggage_allowance_kg !== null ? (
            <span className={badgeClass}>{t("baggage", { kg: flight.baggage_allowance_kg })}</span>
          ) : null}
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-navy-900 sm:text-sm">
          <CalendarIcon className="h-4 w-4 shrink-0 text-gold-700" />
          <span className="whitespace-nowrap">
            {isUpcoming && flight.departure_date
              ? t("fromDate", { date: formatDate(flight.departure_date, locale) })
              : t("askNextDate")}
          </span>
        </p>

        <div className="mt-auto pt-3">
          <p className="border-t border-sand-200 pt-3 text-sm text-navy-900">
            {t("startsFrom")}{" "}
            <span className="text-base font-bold sm:text-xl">
              {formatPrice(flight.price_from, locale, flight.currency)}
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}

function RouteEnd({ city, code }: { city: string; code: string }) {
  return (
    <span className="flex min-w-0 flex-col items-center">
      <span className="max-w-full truncate text-[13px] font-bold text-navy-900 sm:text-lg">{city}</span>
      {code ? (
        <span dir="ltr" className="text-[11px] text-sand-500 sm:text-xs">
          ({code})
        </span>
      ) : null}
    </span>
  );
}
