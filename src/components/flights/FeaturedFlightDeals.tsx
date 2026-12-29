import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { FlightCard } from "./FlightCard";
import { getFeaturedFlightDeals } from "@/lib/api/flights";
import { safeArray } from "@/lib/api/client";

/*
 * عروض الطيران — the BRD asks for flight offers on this page alongside the
 * request form, not instead of it: browsing is what makes someone request.
 * Renders nothing at all when there are no deals, rather than an empty state,
 * because the request form below is the page's real purpose.
 */
export async function FeaturedFlightDeals() {
  const [t, deals] = await Promise.all([
    getTranslations("Flights"),
    safeArray(getFeaturedFlightDeals()),
  ]);

  if (deals.length === 0) return null;

  return (
    <Section className="bg-sand-50">
      <Container>
        <SectionHeading eyebrow={t("eyebrow")} title={t("dealsTitle")} description={t("dealsDescription")} />
        {/* Two to a row on a phone, like the package cards on the home page —
            the client asked for the flights to sit side by side there too. */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {deals.map((deal, index) => (
            <Reveal key={deal.id} delay={Math.min(index, 5) * 60}>
              <FlightCard flight={deal} />
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
