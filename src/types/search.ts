import type { FlightDeal } from "@/types/flight";
import type { Hotel } from "@/types/hotel";
import type { Package } from "@/types/package";
import type { VisaType } from "@/types/visa";
import type { Cruise } from "@/types/cruise";

export const SEARCH_TABS = ["flights", "hotels", "packages", "visas", "cruises"] as const;

export type SearchTab = (typeof SEARCH_TABS)[number];

/** Where one tab of the homepage search shows, as the panel sets it. "Mobile"
 *  is the search's own breakpoint: under lg (1024px), where it folds into the
 *  pinned bar. */
export interface SearchTabVisibility {
  id: SearchTab;
  mobile: boolean;
  desktop: boolean;
}

/** One row of /pages/search-tabs/ — the API's shape, before it is resolved. */
export interface SearchTabSetting {
  id: number;
  key: string;
  label: string;
  order: number;
  show_on_mobile: boolean;
  show_on_desktop: boolean;
}

/** One short list per tab, fetched on the server so switching tabs costs
 *  nothing. Six each: enough to fill a rail, small enough to send all five. */
export interface SearchResultSets {
  flights: FlightDeal[];
  hotels: Hotel[];
  packages: Package[];
  visas: VisaType[];
  cruises: Cruise[];
}
