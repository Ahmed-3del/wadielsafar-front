import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import messages from "../../../messages/ar.json";
import { ApiError } from "@/lib/api/client";
import { LicenceRequestForm } from "./LicenceRequestForm";

const createInquiry = vi.fn();
vi.mock("@/lib/api/inquiries", () => ({
  createInquiry: (...args: unknown[]) => createInquiry(...args) as unknown,
}));

// The optimizer has no place in a DOM test; a plain <img> keeps the alt text.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- stands in for next/image in the test DOM.
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const openWindow = vi.fn();

beforeAll(() => {
  // jsdom has no object URLs; the photo preview asks for one.
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

beforeEach(() => {
  createInquiry.mockReset();
  createInquiry.mockResolvedValue({ id: 1 });
  openWindow.mockReset();
  vi.stubGlobal("open", openWindow);
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  // Vitest runs without globals here, so Testing Library cannot register its
  // own cleanup — without this each test renders on top of the last.
  cleanup();
  vi.unstubAllGlobals();
});

function renderForm() {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <LicenceRequestForm serviceId={3} />
    </NextIntlClientProvider>,
  );
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "أرسل الطلب" }));
}

function file(name: string, type: string, size = 1024) {
  const made = new File(["x"], name, { type });
  Object.defineProperty(made, "size", { value: size });
  return made;
}

const PHOTO = file("me.jpg", "image/jpeg");
const LICENCE = file("licence.png", "image/png");
const PASSPORT = file("passport.pdf", "application/pdf");

function attach(label: string, chosen: File) {
  fireEvent.change(screen.getByLabelText(label), { target: { files: [chosen] } });
}

function fillEverything() {
  fireEvent.click(screen.getByRole("radio", { name: /كارت ودفتر/ }));
  fireEvent.change(screen.getByLabelText(/الاسم الكامل/), { target: { value: "Talal Alshiekhi" } });
  fireEvent.click(screen.getByRole("radio", { name: "ذكر" }));
  fireEvent.change(screen.getByLabelText(/رقم الجوال/), { target: { value: "501234567" } });
  fireEvent.change(screen.getByLabelText(/البريد الإلكتروني/), {
    target: { value: "talal@example.com" },
  });
  fireEvent.click(screen.getByRole("radio", { name: /سيارة ركاب/ }));
  attach("الصورة الشخصية", PHOTO);
  attach("رخصة القيادة المحلية", LICENCE);
  attach("صورة جواز السفر", PASSPORT);
  fireEvent.click(screen.getByRole("checkbox", { name: /أقر بأن/ }));
  fireEvent.click(screen.getByRole("switch"));
  fireEvent.change(screen.getByLabelText(/عنوان التوصيل/), {
    target: { value: "الرياض، حي الملقا" },
  });
}

describe("LicenceRequestForm", () => {
  it("holds errors back until the first attempt to send", () => {
    renderForm();

    expect(screen.queryByText("اختر النوع.")).not.toBeInTheDocument();
    expect(screen.queryByText("أرفق الصورة الشخصية.")).not.toBeInTheDocument();
  });

  it("sends nothing from an empty form and says what is missing", () => {
    renderForm();
    submit();

    expect(createInquiry).not.toHaveBeenCalled();
    expect(screen.getByText("اكتب الاسم الكامل كما في جواز السفر.")).toBeInTheDocument();
    expect(screen.getByText("اختر النوع.")).toBeInTheDocument();
    expect(screen.getByText("اختر فئة رخصة قيادتك المحلية.")).toBeInTheDocument();
    expect(screen.getByText("أرفق الصورة الشخصية.")).toBeInTheDocument();
    expect(screen.getByText("أرفق رخصة القيادة المحلية.")).toBeInTheDocument();
    expect(screen.getByText("أرفق صورة جواز السفر.")).toBeInTheDocument();
    expect(screen.getByText("يلزم الإقرار قبل إرسال الطلب.")).toBeInTheDocument();
    // The first field with a problem is where the visitor is taken.
    expect(screen.getByLabelText(/الاسم الكامل/)).toHaveFocus();
  });

  it("says Choose file in each empty document box", () => {
    renderForm();

    expect(screen.getAllByText("اختر ملف")).toHaveLength(3);
  });

  it("shows a chosen file, and lets it be removed", () => {
    renderForm();
    attach("صورة جواز السفر", PASSPORT);

    expect(screen.getByText("passport.pdf")).toBeInTheDocument();
    expect(screen.getAllByText("اختر ملف")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "إزالة صورة جواز السفر" }));

    expect(screen.queryByText("passport.pdf")).not.toBeInTheDocument();
    expect(screen.getAllByText("اختر ملف")).toHaveLength(3);
  });

  it("turns away a file of the wrong type or size as soon as it is picked", () => {
    renderForm();

    attach("الصورة الشخصية", file("me.heic", "image/heic"));
    expect(screen.getByText(messages.LicencePage.errors.documents.type)).toBeInTheDocument();

    attach("الصورة الشخصية", file("me.jpg", "image/jpeg", 11 * 1024 * 1024));
    expect(screen.getByText(messages.LicencePage.errors.documents.size)).toBeInTheDocument();

    submit();
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it("keeps the price in the summary in step with the chosen plan", () => {
    renderForm();
    const summary = () => screen.getByText("سعر الرخصة").parentElement!;

    expect(summary()).toHaveTextContent("149");
    fireEvent.click(screen.getByRole("radio", { name: /كارت ودفتر/ }));
    expect(summary()).toHaveTextContent("199");
  });

  it("sends the request with its three documents in one call", async () => {
    renderForm();
    fillEverything();
    submit();

    await screen.findByText("وصلنا طلبك");
    expect(createInquiry).toHaveBeenCalledTimes(1);
    expect(createInquiry).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Talal Alshiekhi",
        email: "talal@example.com",
        phone: "+966501234567",
        service_type: "OTHER",
        service: 3,
        details: expect.objectContaining({
          licence_type: "الرخصة الدولية – كارت ودفتر",
          licence_price: expect.stringContaining("199"),
          gender: "ذكر",
          licence_category: "سيارة ركاب – B",
          delivery: "مطلوب",
          delivery_address: "الرياض، حي الملقا",
          documents: "مرفوعة مع الطلب",
        }),
      }),
      { personal_photo: PHOTO, driving_licence: LICENCE, passport: PASSPORT },
    );

    // The documents are in, so nothing is pushed open; WhatsApp is there to
    // follow up, if wanted.
    expect(openWindow).not.toHaveBeenCalled();
    const link = screen.getByRole("link", { name: /تابع طلبك عبر واتساب/ });
    const text = decodeURIComponent(link.getAttribute("href")!.split("?text=")[1]);
    expect(text).toContain("الرخصة الدولية – كارت ودفتر");
    expect(text).toContain(messages.LicencePage.wa.uploaded);
  });

  it("asks for an address only once delivery is switched on", () => {
    renderForm();

    expect(screen.queryByLabelText(/عنوان التوصيل/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch"));
    expect(screen.getByLabelText(/عنوان التوصيل/)).toBeInTheDocument();
  });

  it("puts a file the API refuses back on that file, to be swapped", async () => {
    createInquiry.mockRejectedValue(
      new ApiError("Validation failed.", "Validation", 400, {
        attachment_passport: ["Unsupported file. Send a JPG, PNG or WEBP photo, or a PDF."],
      }),
    );
    renderForm();
    fillEverything();
    submit();

    expect(await screen.findByText(messages.LicencePage.errors.documents.type)).toBeInTheDocument();
    expect(screen.getByLabelText("صورة جواز السفر")).toHaveFocus();
    expect(screen.queryByText("وصلنا طلبك")).not.toBeInTheDocument();

    // A new file clears the complaint and the request can go again.
    createInquiry.mockResolvedValue({ id: 1 });
    attach("صورة جواز السفر", file("passport-2.pdf", "application/pdf"));
    expect(screen.queryByText(messages.LicencePage.errors.documents.type)).not.toBeInTheDocument();
    submit();
    await screen.findByText("وصلنا طلبك");
  });

  it("keeps the form and offers WhatsApp when the request cannot be sent", async () => {
    createInquiry.mockRejectedValue(new ApiError("offline", "NETWORK_ERROR", 0));
    renderForm();
    fillEverything();
    submit();

    await waitFor(() => {
      expect(screen.getByText(messages.LicencePage.sendError.title)).toBeInTheDocument();
    });
    expect(screen.queryByText("وصلنا طلبك")).not.toBeInTheDocument();
    // Everything entered is still there, to try again.
    expect(screen.getByLabelText(/الاسم الكامل/)).toHaveValue("Talal Alshiekhi");
    expect(screen.getByText("passport.pdf")).toBeInTheDocument();

    const link = screen.getByRole("link", { name: messages.LicencePage.sendError.whatsapp });
    const text = decodeURIComponent(link.getAttribute("href")!.split("?text=")[1]);
    expect(text).toContain(messages.LicencePage.wa.attachHere);
  });
});
