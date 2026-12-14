import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { PageHeader } from "@/components/layout/PageHeader";
import { CheckIcon } from "@/components/ui/icons";
import { LicenceRequestForm } from "@/features/international-licence/LicenceRequestForm";
import { LICENCE_PLANS, LICENCE_SERVICE_SLUG } from "@/features/international-licence/licence";
import { getContactFormServices } from "@/lib/api/contact-form-services";
import { formatPrice } from "@/lib/utils/format-date";
import type { Locale } from "@/i18n/routing";

interface LicencePageProps {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: LicencePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "LicencePage" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function InternationalLicencePage({ params }: LicencePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, formServices] = await Promise.all([
    getTranslations("LicencePage"),
    // Only to file the request against the right service. Unreachable, the
    // request still goes in — filed under "other" with the licence details.
    getContactFormServices().catch(() => []),
  ]);

  // The API only accepts a service the contact form offers, so the id is
  // taken from that list rather than looked up on its own: a service switched
  // off the form would turn every request from this page into a 400.
  const serviceId =
    formServices.find((entry) => entry.kind === "SERVICE" && entry.slug === LICENCE_SERVICE_SLUG)
      ?.service_id ?? null;

  const lowestPrice = formatPrice(Math.min(...LICENCE_PLANS.map((plan) => plan.price)), locale);
  const facts = [t("facts.from", { price: lowestPrice }), t("facts.online"), t("facts.delivery")];

  return (
    <>
      <PageHeader
        isArabic={locale === "ar"}
        title={t("title")}
        description={t("description")}
        facts={facts.map((fact) => (
          <span key={fact} className="inline-flex items-center gap-1.5">
            <CheckIcon className="text-gold-400 h-4 w-4" />
            {fact}
          </span>
        ))}
      />

      <Section className="bg-sand-50">
        <Container className="max-w-6xl">
          <LicenceRequestForm serviceId={serviceId} />
        </Container>
      </Section>
    </>
  );
}
