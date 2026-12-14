import { describe, expect, it } from "vitest";
import {
  EMPTY_LICENCE_REQUEST,
  LICENCE_PLANS,
  MAX_DOCUMENT_BYTES,
  documentProblem,
  firstErrorField,
  licenceErrors,
  planById,
  savingOf,
  type LicenceRequest,
} from "./licence";

function file(name: string, size = 1024) {
  const made = new File(["x"], name);
  Object.defineProperty(made, "size", { value: size });
  return made;
}

const COMPLETE: LicenceRequest = {
  ...EMPTY_LICENCE_REQUEST,
  name: "Talal Alshiekhi",
  gender: "male",
  phone: "+966501234567",
  email: "talal@example.com",
  category: "B",
  documents: {
    photo: file("me.jpg"),
    licence: file("licence.png"),
    passport: file("passport.pdf"),
  },
  declared: true,
};

describe("licence plans", () => {
  it("shows the saving the design quotes on both offers", () => {
    expect(LICENCE_PLANS.map(savingOf)).toEqual([51, 51]);
  });

  it("finds a plan by id", () => {
    expect(planById("card").price).toBe(199);
  });
});

describe("licenceErrors", () => {
  it("passes a complete request", () => {
    expect(licenceErrors(COMPLETE)).toEqual({});
  });

  it("flags every required field on an empty request", () => {
    expect(licenceErrors(EMPTY_LICENCE_REQUEST)).toEqual({
      name: "required",
      gender: "required",
      phone: "required",
      email: "required",
      category: "required",
      photo: "required",
      licence: "required",
      passport: "required",
      declared: "required",
    });
  });

  it("names what is wrong with a document", () => {
    const errors = licenceErrors({
      ...COMPLETE,
      documents: { ...COMPLETE.documents, photo: file("me.heic"), passport: undefined },
    });

    expect(errors).toEqual({ photo: "type", passport: "required" });
  });

  it("tells a malformed phone or email apart from a missing one", () => {
    const errors = licenceErrors({ ...COMPLETE, phone: "+96612", email: "talal@" });

    expect(errors).toEqual({ phone: "invalid", email: "invalid" });
  });

  it("asks for an address only once delivery is chosen", () => {
    expect(licenceErrors({ ...COMPLETE, delivery: false, address: "" })).toEqual({});
    expect(licenceErrors({ ...COMPLETE, delivery: true, address: "  " })).toEqual({
      address: "required",
    });
  });

  it("does not take a blank name", () => {
    expect(licenceErrors({ ...COMPLETE, name: "   " })).toEqual({ name: "required" });
  });
});

describe("documentProblem", () => {
  it("takes the photo and PDF types the API takes, in any letter case", () => {
    for (const name of ["a.jpg", "a.JPEG", "a.png", "a.webp", "a.pdf"]) {
      expect(documentProblem(file(name))).toBeNull();
    }
  });

  it("turns away other types, and anything over the size limit", () => {
    expect(documentProblem(file("a.heic"))).toBe("type");
    expect(documentProblem(file("a.svg"))).toBe("type");
    expect(documentProblem(file("passport"))).toBe("type");
    expect(documentProblem(file("a.jpg", MAX_DOCUMENT_BYTES))).toBeNull();
    expect(documentProblem(file("a.jpg", MAX_DOCUMENT_BYTES + 1))).toBe("size");
  });
});

describe("firstErrorField", () => {
  it("picks the error highest on the page", () => {
    expect(firstErrorField({ declared: "required", email: "invalid", category: "required" })).toBe(
      "email",
    );
  });

  it("puts the documents after the class and before the declaration", () => {
    expect(firstErrorField({ declared: "required", passport: "required" })).toBe("passport");
    expect(firstErrorField({ passport: "size", category: "required" })).toBe("category");
  });

  it("is undefined when nothing is wrong", () => {
    expect(firstErrorField({})).toBeUndefined();
  });
});
