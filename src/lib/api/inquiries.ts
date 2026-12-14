import { apiFetch } from "./client";
import type { Inquiry, InquiryAttachments, InquiryPayload } from "@/types/inquiry";

/**
 * Save a request. With documents it goes as multipart, the request and its
 * files in one call, so the API keeps both or neither; without, as JSON.
 */
export function createInquiry(payload: InquiryPayload, attachments?: InquiryAttachments) {
  const files = Object.entries(attachments ?? {}).filter(
    (entry): entry is [string, File] => entry[1] instanceof File,
  );
  return apiFetch<Inquiry>("/inquiries/", {
    method: "POST",
    body: files.length ? toFormData(payload, files) : payload,
  });
}

function toFormData(payload: InquiryPayload, files: [string, File][]): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    // A form has no null: a field left out reads as empty on the API, which
    // is what null means for every optional field here.
    if (value === null || value === undefined) continue;
    // The API parses `details` back from a JSON string.
    form.append(key, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
  for (const [kind, file] of files) form.append(`attachment_${kind}`, file);
  return form;
}
