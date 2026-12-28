import type { SVGProps } from "react";

/*
 * The illustrated service marks the client supplied for the home page's
 * add-on strip: navy line art with gold accents, each on its own pale round
 * ground. Inlined (not <img>) so they arrive with the HTML, like the rest of the
 * site's icons, and kept apart from ui/icons because they are full-colour
 * pictures, not single-colour glyphs that take currentColor.
 *
 * The round ground is part of the drawing and fills 87.5% of the box (r=42 of
 * 96), so a box of 64px gives a 56px disc. No ids or gradients inside, so any
 * number of them can share a page. Not mirrored in RTL: they are pictures of
 * things, not arrows.
 */

type ArtProps = SVGProps<SVGSVGElement>;

function Art({ children, ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const CarRentalArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <path
      fill="#fff"
      stroke="#08083E"
      d="M9 62V51C9 47 12 45 16 44L27 42L37 30C38.500 28 40.500 27 43 27H62C65 27 67.500 28 69.500 30.500L78 42C84 43 87 46 87 51V62C87 64 86 65 84 65H12C10 65 9 64 9 62Z"
    />
    <path
      fill="#C7C8DF"
      stroke="#08083E"
      d="M33 42L41.500 32.500C42.300 31.500 43.300 31 44.500 31H51V42Z"
    />
    <path
      fill="#C7C8DF"
      stroke="#08083E"
      d="M56 31H61.500C63.500 31 65 31.800 66.200 33.300L72.500 42H56Z"
    />
    <path fill="none" stroke="#08083E" d="M53.500 42V59M57.500 47.500H62" />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M10 51H15.500M81 51H86" />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M37 58H49" strokeDasharray="3 3.500" />
    <circle fill="#fff" stroke="#08083E" cx="26" cy="65" r="7" />
    <circle fill="#E5C167" stroke="none" cx="26" cy="65" r="2.7" />
    <circle fill="#fff" stroke="#08083E" cx="70" cy="65" r="7" />
    <circle fill="#E5C167" stroke="none" cx="70" cy="65" r="2.7" />
    <path fill="none" stroke="#08083E" d="M5 72H18M34 72H62M78 72H91" />
  </Art>
);

export const AirportTransferArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <path
      fill="#fff"
      stroke="#08083E"
      transform="translate(60 23) rotate(-62) scale(1.15)"
      strokeWidth="1.91"
      d="M0-11C1.6-11 2-8.6 2-7V-3L10 3V5.6L2 3V7.6L4.6 9.8V11.6L0 10.3L-4.6 11.6V9.8L-2 7.6V3L-10 5.6V3L-2-3V-7C-2-8.6-1.6-11 0-11Z"
    />
    <path
      fill="none"
      stroke="#E5C167"
      strokeWidth="2.8"
      d="M78 31.500L84 34.500M79.500 24.500L88 27"
    />
    <path
      fill="#fff"
      stroke="#08083E"
      d="M10 71V59C10 56.500 11 55 13 53.500L23 43C24.500 41 26.500 40 29 40H79C83 40 85 42 85 46V71C85 73 84 74 82 74H13C11 74 10 73 10 71Z"
    />
    <path fill="#C7C8DF" stroke="#08083E" d="M18.500 54L27 45.500H34V54Z" />
    <path fill="#C7C8DF" stroke="#08083E" d="M39 45.500H55V54H39Z" />
    <path fill="#C7C8DF" stroke="#08083E" d="M60 45.500H79.500V54H60Z" />
    <path fill="none" stroke="#08083E" d="M36.500 54V69M57.500 54V69" />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M11 62H16" />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M62 62H80" strokeDasharray="3 3.500" />
    <circle fill="#fff" stroke="#08083E" cx="26" cy="74" r="7" />
    <circle fill="#E5C167" stroke="none" cx="26" cy="74" r="2.7" />
    <circle fill="#fff" stroke="#08083E" cx="69" cy="74" r="7" />
    <circle fill="#E5C167" stroke="none" cx="69" cy="74" r="2.7" />
    <path fill="none" stroke="#08083E" d="M5 81H19M33 81H62M76 81H91" />
  </Art>
);

export const InternationalLicenceArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <rect fill="#fff" stroke="#08083E" x="10" y="24" width="76" height="50" rx="5" />
    <path
      fill="#C7C8DF"
      stroke="#08083E"
      d="M10 35V29C10 26 12 24 15 24H81C84 24 86 26 86 29V35Z"
    />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M17 29.500H37" />
    <rect fill="#ECEDF5" stroke="#08083E" x="60" y="41" width="19" height="25" rx="2" />
    <path fill="#C7C8DF" stroke="#08083E" d="M62 66C62 59.500 65 57 69.500 57S77 59.500 77 66Z" />
    <circle fill="#fff" stroke="#08083E" cx="69.500" cy="50.500" r="4.600" />
    <circle fill="#fff" stroke="#08083E" cx="28" cy="53" r="11.500" />
    <path
      fill="none"
      stroke="#08083E"
      d="M16.500 53H39.500M28 41.500C21 48 21 58 28 64.500C35 58 35 48 28 41.500"
      strokeWidth="1.700"
    />
    <path fill="none" stroke="#08083E" d="M45 45H54M45 53H54" />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M45 61H54" />
  </Art>
);

export const TravelInsuranceArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <path
      fill="#fff"
      stroke="#08083E"
      d="M48 11C56 17 66 20 76 20V44C76 63 65 76 48 84C31 76 20 63 20 44V20C30 20 40 17 48 11Z"
    />
    <path
      fill="#C7C8DF"
      stroke="#08083E"
      strokeWidth="1.700"
      d="M48 19C54 23 61.500 26 69 26.700V44C69 59 61 69 48 76Z"
    />
    <path
      fill="none"
      stroke="#08083E"
      strokeWidth="1.700"
      d="M48 19C42 23 34.500 26 27 26.700V44C27 59 35 69 48 76"
    />
    <path
      fill="#fff"
      stroke="#08083E"
      transform="translate(47 41) rotate(45) scale(1.15)"
      strokeWidth="1.91"
      d="M0-11C1.6-11 2-8.6 2-7V-3L10 3V5.6L2 3V7.6L4.6 9.8V11.6L0 10.3L-4.6 11.6V9.8L-2 7.6V3L-10 5.6V3L-2-3V-7C-2-8.6-1.6-11 0-11Z"
    />
    <path fill="none" stroke="#E5C167" d="M40.500 61L46 66.500L56 56.500" strokeWidth="3.200" />
  </Art>
);

export const SimInternetArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <path
      fill="#fff"
      stroke="#08083E"
      d="M23 22C23 19 25 17 28 17H50L65 32V76C65 79 63 81 60 81H28C25 81 23 79 23 76Z"
    />
    <path fill="#C7C8DF" stroke="#08083E" d="M50 17V28C50 30.500 51.500 32 54 32H65Z" />
    <rect fill="#E5C167" stroke="#08083E" x="31" y="45" width="26" height="26" rx="4" />
    <path
      fill="none"
      stroke="#08083E"
      strokeWidth="1.700"
      d="M31 54H39V62H31M57 54H49V62H57M39 54L44 49.500L49 54M39 62L44 66.500L49 62M44 45V49.500M44 66.500V71"
    />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M31 25H40M31 32H36" />
    <path
      fill="none"
      stroke="#08083E"
      d="M70 25C73.500 26.500 75.500 28.500 77 32M71 17C78 19 83 24 85 31"
    />
  </Art>
);

export const ActivitiesToursArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <path fill="#C7C8DF" stroke="#08083E" d="M6 78L24 52L36 68L41 62L52 78Z" />
    <path fill="#fff" stroke="#08083E" d="M18.500 60.500L24 52L30 60L26.500 63L23.500 60Z" />
    <path
      fill="#fff"
      stroke="#08083E"
      d="M56 9C70 9 80 19 80 32C80 43 71 50 65 59H47C41 50 32 43 32 32C32 19 42 9 56 9Z"
    />
    <path
      fill="#E5C167"
      stroke="#08083E"
      d="M56 9C64 14 67 22 67 32C67 43 63 51 60.500 59H51.500C49 51 45 43 45 32C45 22 48 14 56 9Z"
    />
    <path fill="none" stroke="#08083E" d="M56 9V59M49 59L51 69M63 59L61 69" />
    <path fill="#C7C8DF" stroke="#08083E" d="M49 69H63L61.500 78H50.500Z" />
    <path fill="none" stroke="#08083E" d="M4 78H47M66 78H90" />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M78 58H88M82 64H90" />
  </Art>
);

export const InstantVisaArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <path fill="#C7C8DF" stroke="#08083E" d="M30 14L66 9C68.500 8.700 70 10 70 12.500V74H30Z" />
    <rect fill="#fff" stroke="#08083E" x="20" y="16" width="47" height="66" rx="5" />
    <path fill="none" stroke="#08083E" d="M27 16V82" strokeWidth="1.700" />
    <circle fill="#ECEDF5" stroke="#08083E" cx="47" cy="40" r="12.500" />
    <path
      fill="none"
      stroke="#08083E"
      strokeWidth="1.700"
      d="M34.500 40H59.500M47 27.500C39.500 34 39.500 46 47 52.500C54.500 46 54.500 34 47 27.500"
    />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M37 61H52M37 68.500H46M38 22H56" />
    <circle fill="#fff" stroke="#08083E" cx="70" cy="69" r="14.500" />
    <path
      fill="#E5C167"
      stroke="#08083E"
      d="M72.500 59L63 71H69L67.500 79L77 67H71Z"
      strokeWidth="1.700"
    />
  </Art>
);

export const FreeConsultationArt = (p: ArtProps) => (
  <Art {...p}>
    <circle cx="48" cy="48" r="42" fill="#ECEDF5" stroke="none" />
    <path fill="#C7C8DF" stroke="#08083E" d="M13 82C13 69 22 63 38 63S63 69 63 82Z" />
    <path fill="#fff" stroke="#08083E" d="M31 57V65C31 69 45 69 45 65V57Z" />
    <path
      fill="#fff"
      stroke="#08083E"
      d="M24 40C24 29 29 24 38 24S52 29 52 40C52 52 46 60 38 60S24 52 24 40Z"
    />
    <path
      fill="#C7C8DF"
      stroke="#08083E"
      d="M24 41C22 26 29 19 38 19S54 26 52 41C50 36 47 33 43 31C38 35 30 35 26.500 35C25 37 24.500 39 24 41Z"
    />
    <path fill="none" stroke="#08083E" d="M20 40C18 24 26 14 38 14S58 24 56 40" />
    <rect fill="#E5C167" stroke="#08083E" x="16.500" y="38" width="7.500" height="13" rx="3.500" />
    <rect fill="#E5C167" stroke="#08083E" x="52" y="38" width="7.500" height="13" rx="3.500" />
    <path fill="none" stroke="#08083E" d="M56 51C56 55 52 57 46 57" />
    <circle fill="#E5C167" stroke="none" cx="45" cy="57" r="2.200" />
    <path fill="none" stroke="#08083E" d="M34 49C36 51 40 51 42 49" />
    <path
      fill="#fff"
      stroke="#08083E"
      d="M66 14H86C89 14 91 16 91 19V32C91 35 89 37 86 37H75L67 44V37H66C63 37 61 35 61 32V19C61 16 63 14 66 14Z"
    />
    <path fill="none" stroke="#E5C167" strokeWidth="2.8" d="M68 22H84M68 29H78" />
  </Art>
);

/** Service icon key (the backend's ServiceIconChoices) → illustration. */
export const SERVICE_ART: Partial<Record<string, typeof CarRentalArt>> = {
  "car-rental": CarRentalArt,
  "airport-transfer": AirportTransferArt,
  "international-licence": InternationalLicenceArt,
  "travel-insurance": TravelInsuranceArt,
  "sim-internet": SimInternetArt,
  "activities-tours": ActivitiesToursArt,
  "instant-visa": InstantVisaArt,
  "free-consultation": FreeConsultationArt,
};
