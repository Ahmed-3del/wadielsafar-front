import { getSearchTabs } from "@/lib/api/search-tabs";
import type { SearchTab, SearchTabSetting, SearchTabVisibility } from "@/types/search";

/** The tabs as the search always shipped them: this order, all on everywhere. */
export const SHIPPED_SEARCH_TABS: SearchTabVisibility[] = (
  ["packages", "visas", "cruises", "hotels", "flights"] as const
).map((id) => ({ id, mobile: true, desktop: true }));

/*
 * The panel's rows, turned into what the booking widget lays its tabs out
 * from. Pure, so the rules below can be tested without the API.
 *
 * - A key the site has no tab for is skipped: the panel's list and this build
 *   can be a deploy apart.
 * - A tab the API does not mention shows everywhere, at the end. That is the
 *   state a newly shipped tab starts in on the backend too.
 * - A device left with no tab at all gets every tab back. The API refuses to
 *   save that, so it only happens if the table is edited by hand — and a
 *   search with no tabs is worse than one with all of them.
 */
export function toSearchTabs(rows: SearchTabSetting[]): SearchTabVisibility[] {
  const known = new Set<string>(SHIPPED_SEARCH_TABS.map((tab) => tab.id));
  const fromApi = [...rows]
    .sort((a, b) => a.order - b.order)
    .map((row) => ({
      id: row.key.toLowerCase(),
      mobile: row.show_on_mobile,
      desktop: row.show_on_desktop,
    }))
    .filter((tab): tab is SearchTabVisibility => known.has(tab.id));

  const listed = new Set(fromApi.map((tab) => tab.id));
  const tabs = [...fromApi, ...SHIPPED_SEARCH_TABS.filter((tab) => !listed.has(tab.id))];

  const anyMobile = tabs.some((tab) => tab.mobile);
  const anyDesktop = tabs.some((tab) => tab.desktop);
  return tabs.map((tab) => ({
    ...tab,
    mobile: anyMobile ? tab.mobile : true,
    desktop: anyDesktop ? tab.desktop : true,
  }));
}

export async function resolveSearchTabs(): Promise<SearchTabVisibility[]> {
  try {
    const page = await getSearchTabs();
    return toSearchTabs(page.results);
  } catch {
    return SHIPPED_SEARCH_TABS;
  }
}

/*
 * The tab the page is rendered with. The server cannot know the screen size,
 * so it picks a tab both devices show when there is one; failing that, the
 * first phone tab, since most visitors arrive on a phone. The widget moves to
 * the right tab once it can see the screen — see BookingWidget.
 */
export function initialSearchTab(tabs: SearchTabVisibility[]): SearchTab {
  return (
    tabs.find((tab) => tab.mobile && tab.desktop)?.id ??
    tabs.find((tab) => tab.mobile)?.id ??
    tabs[0]?.id ??
    "packages"
  );
}
