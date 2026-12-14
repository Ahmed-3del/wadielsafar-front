"use client";

import { useCallback, useState, type ComponentType, type DragEvent, type SVGProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckIcon, CloseIcon, FileIcon, UploadIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/routing";
import { DOCUMENT_ACCEPT, type LicenceDocumentId } from "./licence";

/*
 * One document to attach: a box that says "Choose file" until there is a file,
 * then shows it, so the applicant can see the photo is the right one and
 * readable before sending. A drop target as well on a desktop.
 *
 * The file input itself is visually hidden inside the box's <label>, so the
 * whole box opens the picker and the keyboard reaches it as the input it is.
 * The remove button sits outside the label: a button inside one is invalid,
 * and a click on it would open the picker too.
 */
export function DocumentUpload({
  id,
  Icon,
  file,
  error,
  onChange,
}: {
  id: LicenceDocumentId;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  file?: File;
  error?: string;
  onChange: (file: File | undefined) => void;
}) {
  const t = useTranslations("LicencePage.documents");
  const locale = useLocale() as Locale;
  const [dragging, setDragging] = useState(false);

  const inputId = `licence-doc-${id}`;
  const title = t(`${id}.title`);
  const hint = id === "photo" ? t("photo.hint") : null;
  // No preview of a refused file: a type the browser cannot draw (a HEIC, a
  // renamed file) would show as a broken picture.
  const isImage = Boolean(file?.type.startsWith("image/")) && !error;

  function take(files: FileList | null | undefined) {
    const chosen = files?.[0];
    if (chosen) onChange(chosen);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    take(event.dataTransfer.files);
  }

  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-2xl border p-3.5 transition-colors sm:p-4",
        error
          ? "border-danger-600/60 bg-white"
          : file
            ? "border-success-600/30 bg-success-50/40"
            : "border-sand-200 bg-sand-50/60",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="bg-navy-900 text-gold-400 grid h-10 w-10 shrink-0 place-items-center rounded-full">
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 pt-0.5">
          <span className="text-navy-900 block text-sm font-bold">
            {title}
            <span aria-hidden="true" className="text-danger-600 ms-0.5">
              *
            </span>
          </span>
          {hint ? <span className="text-sand-600 mt-1 block text-xs leading-5">{hint}</span> : null}
        </span>
      </div>

      {/* mt-auto lines the boxes up along the bottom when the three cards
          stand side by side and only one of them has a hint. */}
      <div className="relative mt-auto pt-3">
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => {
            setDragging(false);
          }}
          onDrop={onDrop}
          className={cn(
            "relative block cursor-pointer overflow-hidden rounded-xl transition-colors",
            "has-focus-visible:ring-gold-500/40 has-focus-visible:ring-4",
            file
              ? "border-sand-200 border bg-white"
              : cn(
                  "border-2 border-dashed bg-white",
                  dragging
                    ? "border-gold-500 bg-gold-50"
                    : error
                      ? "border-danger-600/50"
                      : "border-sand-300 hover:border-gold-500",
                ),
          )}
        >
          <input
            id={inputId}
            type="file"
            accept={DOCUMENT_ACCEPT}
            aria-label={title}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : undefined}
            onChange={(event) => {
              take(event.target.files);
              // Cleared so that choosing the same file again, after removing
              // it, still fires a change.
              event.target.value = "";
            }}
            className="sr-only"
          />

          {file ? (
            <>
              {/* Flex, not grid: a grid track would grow to the photo's own
                  height and push it out over the file name below. */}
              <span className="bg-sand-100 text-navy-700 flex h-28 items-center justify-center overflow-hidden">
                {isImage ? <Preview file={file} /> : <FileIcon className="h-10 w-10" />}
              </span>
              <span className="flex items-center gap-2 px-3 py-2">
                <CheckIcon className="text-success-600 h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span dir="auto" className="text-navy-900 block truncate text-xs font-semibold">
                    {file.name}
                  </span>
                  <span className="text-sand-500 block text-[11px]">{fileSize(file.size, locale)}</span>
                </span>
                <span className="text-gold-700 shrink-0 text-xs font-bold">{t("change")}</span>
              </span>
            </>
          ) : (
            <span className="flex flex-col items-center gap-1 px-3 py-4 text-center">
              <span className="bg-gold-50 text-gold-700 mb-1 grid h-10 w-10 place-items-center rounded-full">
                <UploadIcon className="h-5 w-5" />
              </span>
              <span className="border-navy-900 text-navy-900 rounded-full border px-4 py-1 text-sm font-bold">
                {t("choose")}
              </span>
              <span className="text-sand-500 hidden text-xs sm:block">{t("drop")}</span>
              <span className="text-sand-400 text-[11px]">{t("formats")}</span>
            </span>
          )}
        </label>

        {file ? (
          <button
            type="button"
            onClick={() => {
              onChange(undefined);
            }}
            aria-label={t("removeLabel", { document: title })}
            title={t("remove")}
            className="text-sand-600 hover:text-danger-600 focus-visible:ring-gold-500/40 absolute end-2 top-5 grid h-8 w-8 place-items-center rounded-full bg-white/95 shadow-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-danger-600 mt-2 text-xs font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The chosen photo, shown from memory. The object URL is made when the
 *  <img> mounts and revoked when it unmounts or the file changes, through the
 *  ref's cleanup, so no picture of a passport outlives the box showing it. */
function Preview({ file }: { file: File }) {
  const attach = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || typeof URL.createObjectURL !== "function") return;
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => {
        URL.revokeObjectURL(url);
      };
    },
    [file],
  );
  // A local blob, so there is nothing for next/image to optimise.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={attach} alt="" className="h-full w-full object-contain" />;
}

function fileSize(bytes: number, locale: Locale): string {
  const megabytes = bytes / (1024 * 1024);
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
    style: "unit",
    unit: megabytes >= 1 ? "megabyte" : "kilobyte",
    unitDisplay: "short",
    maximumFractionDigits: megabytes >= 1 ? 1 : 0,
  }).format(megabytes >= 1 ? megabytes : Math.max(1, bytes / 1024));
}
