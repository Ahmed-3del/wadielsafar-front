import { describe, expect, it } from "vitest";
import { initialSearchTab, SHIPPED_SEARCH_TABS, toSearchTabs } from "./resolve-search-tabs";
import type { SearchTabSetting } from "@/types/search";

function row(key: string, order: number, mobile = true, desktop = true): SearchTabSetting {
  return {
    id: order + 1,
    key,
    label: key,
    order,
    show_on_mobile: mobile,
    show_on_desktop: desktop,
  };
}

const ALL_ON = [
  row("PACKAGES", 0),
  row("VISAS", 1),
  row("CRUISES", 2),
  row("HOTELS", 3),
  row("FLIGHTS", 4),
];

describe("toSearchTabs", () => {
  it("keeps the panel's switches per device", () => {
    const tabs = toSearchTabs([
      row("PACKAGES", 0),
      row("VISAS", 1, false, true),
      row("CRUISES", 2, true, false),
      row("HOTELS", 3, false, false),
      row("FLIGHTS", 4),
    ]);

    expect(tabs).toEqual([
      { id: "packages", mobile: true, desktop: true },
      { id: "visas", mobile: false, desktop: true },
      { id: "cruises", mobile: true, desktop: false },
      { id: "hotels", mobile: false, desktop: false },
      { id: "flights", mobile: true, desktop: true },
    ]);
  });

  it("orders the tabs by the panel's order, not the order rows arrive in", () => {
    const tabs = toSearchTabs([...ALL_ON].reverse());

    expect(tabs.map((tab) => tab.id)).toEqual(["packages", "visas", "cruises", "hotels", "flights"]);
  });

  it("skips a key the site has no tab for", () => {
    const tabs = toSearchTabs([...ALL_ON, row("TRAINS", 5)]);

    expect(tabs.map((tab) => tab.id)).not.toContain("trains");
  });

  it("shows a tab the API does not list yet, everywhere, at the end", () => {
    const tabs = toSearchTabs(ALL_ON.filter((r) => r.key !== "CRUISES"));

    expect(tabs.at(-1)).toEqual({ id: "cruises", mobile: true, desktop: true });
  });

  it("gives every tab back to a device that was left with none", () => {
    const tabs = toSearchTabs(ALL_ON.map((r) => ({ ...r, show_on_mobile: false })));

    expect(tabs.every((tab) => tab.mobile)).toBe(true);
    expect(tabs.every((tab) => tab.desktop)).toBe(true);
  });

  it("falls back to the shipped tabs when the API returns nothing", () => {
    expect(toSearchTabs([])).toEqual(SHIPPED_SEARCH_TABS);
  });
});

describe("initialSearchTab", () => {
  it("opens on the first tab both devices show", () => {
    const tabs = toSearchTabs([
      row("PACKAGES", 0, true, false),
      row("VISAS", 1, false, true),
      row("CRUISES", 2),
      row("HOTELS", 3),
      row("FLIGHTS", 4),
    ]);

    expect(initialSearchTab(tabs)).toBe("cruises");
  });

  it("falls back to the first phone tab when no tab is on both", () => {
    const tabs = toSearchTabs([
      row("PACKAGES", 0, false, true),
      row("VISAS", 1, true, false),
      row("CRUISES", 2, false, true),
      row("HOTELS", 3, false, false),
      row("FLIGHTS", 4, false, false),
    ]);

    expect(initialSearchTab(tabs)).toBe("visas");
  });

  it("opens on packages when nothing is switched off", () => {
    expect(initialSearchTab(SHIPPED_SEARCH_TABS)).toBe("packages");
  });
});
