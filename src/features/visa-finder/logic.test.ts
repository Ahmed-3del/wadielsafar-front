import { describe, expect, it } from "vitest";
import { POPULAR_DESTINATIONS, RESIDENT_RULES, VISA_COUNTRIES } from "./data";
import { filterRows, requirementsFor, resolveVisa, sortByPopularity, statusesIn, type FinderRow } from "./logic";
import { VISA_STATUSES, type VisaCountry } from "./types";

function country(id: string): VisaCountry {
  const found = VISA_COUNTRIES.find((row) => row.id === id);
  if (!found) throw new Error(`no ${id} in the data`);
  return found;
}

const label = (status: string) => status;

describe("visa finder data", () => {
  it("lists every destination once, each with a known status", () => {
    const ids = VISA_COUNTRIES.map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const row of VISA_COUNTRIES) expect(VISA_STATUSES).toContain(row.status);
  });

  it("keys every resident rule and popular destination by a real country", () => {
    for (const id of [...Object.keys(RESIDENT_RULES), ...POPULAR_DESTINATIONS]) {
      expect(() => country(id)).not.toThrow();
    }
  });
});

describe("requirementsFor", () => {
  it("asks only for an ID under free movement", () => {
    expect(requirementsFor("free_movement")).toEqual(["national_id_or_passport"]);
  });

  it("adds the embassy file for a visa in advance", () => {
    expect(requirementsFor("visa_required")).toEqual(
      expect.arrayContaining(["passport_6_months", "travel_insurance", "embassy_appointment"]),
    );
  });

  it("adds the online application for an eVisa or an ETA", () => {
    expect(requirementsFor("evisa")).toContain("apply_online");
    expect(requirementsFor("eta")).toContain("photo_and_card");
    expect(requirementsFor("on_arrival")).not.toContain("apply_online");
  });
});

describe("resolveVisa", () => {
  it("answers a Saudi passport from the destination itself", () => {
    const france = country("France");
    const answer = resolveVisa(france, "saudi", "none");
    expect(answer?.status).toBe(france.status);
    expect(answer?.fees).toEqual(france.fees);
    expect(answer?.eligibilityMayVary).toBe(false);
  });

  it("uses the resident rule for a Saudi resident of another nationality", () => {
    const answer = resolveVisa(country("Thailand"), "egyptian", "saudi");
    expect(answer?.status).toBe(RESIDENT_RULES.Thailand.status);
    expect(answer?.requirements).toContain("valid_saudi_residence");
    expect(answer?.fees).toBeNull();
    // Its own document list is specific enough to skip the caveat.
    expect(answer?.eligibilityMayVary).toBe(false);
  });

  it("adds the caveat to a resident rule without its own documents", () => {
    const answer = resolveVisa(country("Georgia"), "indian", "saudi");
    expect(answer?.eligibilityMayVary).toBe(true);
  });

  it("keeps a visa in advance for anyone, with a residence permit added", () => {
    const answer = resolveVisa(country("France"), "indian", "uae");
    expect(answer?.status).toBe("visa_required");
    expect(answer?.requirements[0]).toBe("valid_residence");
  });

  it("hides a note about Saudi citizens from other nationalities", () => {
    const aboutSaudis = VISA_COUNTRIES.find((row) => row.status === "visa_required" && row.noteIsAboutSaudis);
    expect(aboutSaudis).toBeDefined();
    if (aboutSaudis) expect(resolveVisa(aboutSaudis, "syrian", "none")?.note).toBeNull();
  });

  it("cannot answer a visa-free destination for another nationality", () => {
    expect(resolveVisa(country("Azerbaijan"), "pakistani", "none")).toBeNull();
  });

  it("ignores the resident rules for someone living elsewhere", () => {
    expect(resolveVisa(country("Georgia"), "indian", "qatar")).toBeNull();
  });
});

describe("sortByPopularity", () => {
  it("puts the popular destinations first, in their order", () => {
    const sorted = sortByPopularity(VISA_COUNTRIES);
    expect(sorted.slice(0, POPULAR_DESTINATIONS.length).map((row) => row.id)).toEqual(POPULAR_DESTINATIONS);
    expect(sorted).toHaveLength(VISA_COUNTRIES.length);
  });
});

describe("filterRows", () => {
  const rows: FinderRow[] = VISA_COUNTRIES.map((row) => ({ country: row, answer: resolveVisa(row, "saudi", "none") }));

  it("finds a country by Arabic without the hamza, and by English", () => {
    expect(filterRows(rows, "المانيا", "", label).map((row) => row.country.id)).toContain("Germany");
    expect(filterRows(rows, "germany", "", label).map((row) => row.country.id)).toContain("Germany");
  });

  it("finds a country by an alias", () => {
    expect(filterRows(rows, "دبي", "", label).map((row) => row.country.id)).toContain("United Arab Emirates");
    // A common spelling the client's own aliases missed.
    expect(filterRows(rows, "تايلند", "", label).map((row) => row.country.id)).toContain("Thailand");
  });

  it("narrows by status", () => {
    const free = filterRows(rows, "", "visa_free", label);
    expect(free.length).toBeGreaterThan(0);
    expect(free.every((row) => row.answer?.status === "visa_free")).toBe(true);
  });

  it("offers only the statuses present, in order", () => {
    const present = statusesIn(rows);
    expect(present).toEqual(VISA_STATUSES.filter((status) => present.includes(status)));
    const unanswered = rows.map((row) => ({ country: row.country, answer: null }));
    expect(statusesIn(unanswered)).toEqual([]);
  });
});
