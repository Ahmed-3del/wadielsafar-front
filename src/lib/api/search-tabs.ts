import { apiList } from "./client";
import type { SearchTabSetting } from "@/types/search";

/** Which homepage search tabs show on mobile and on desktop. Five rows. */
export function getSearchTabs() {
  return apiList<SearchTabSetting>("/pages/search-tabs/", { page_size: 20 });
}
