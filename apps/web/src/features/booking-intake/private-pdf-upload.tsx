"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FileUp, Lock, RotateCcw, Upload, X } from "lucide-react";
import { PDF_UPLOAD_LIMITS } from "@staydrop/config/active-booking-limits";
import type { BookingImportStatus } from "@staydrop/api-client/bookings";
import { Button } from "@staydrop/ui/button";
import { ErrorState } from "@staydrop/ui/empty-state";
import { cn } from "@staydrop/ui/typography";

export interface PrivatePdfUploadProps {
  status: BookingImportStatus;
  uploadProgress: number;
  extractionStage: string | null;
  errorMessage: string | null;
  onUploadPdf: (file: File) => void;
  onRetry: () => void;
  onCancel: () => void;
  onEnterManual: () => void;
}

async function countPdfPagesIfReadable(file: File): Promise<number | null> {
  if (typeof file.text !== "function") {
    return null;
  }
  try {
    const slice = typeof file.slice === "function" ? file.slice(0, 2_000_000) : file;
    const content = await slice.text();
    const matches = content.match(/\/Type\s*\/Page\b(?!s)/g);
    return matches ? matches.length : null;
  } catch {
    return null;
  }
}

export function formatPdfLimitSize(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

export function PrivatePdfUpload({
  status,
  uploadProgress,
  extractionStage,
  errorMessage,
  onUploadPdf,
  onRetry,
  onCancel,
  onEnterManual,
}: PrivatePdfUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);

  const isUploading = status === "Uploading";
  const isUploaded = status === "Uploaded";
  const isExtracting = status === "Extracting";
  const isBusy = isUploading || isUploaded || isExtracting;

  async function validateAndStart(file: File | undefined | null) {
    if (!file) return;
    setClientError(null);
    setSelectedName(file.name);

    const lowerName = file.name.toLowerCase();
    const hasPdfExtension = PDF_UPLOAD_LIMITS.ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext),
    );
    const hasPdfMime =
      file.type === "" ||
      (PDF_UPLOAD_LIMITS.ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);

    if (!hasPdfExtension && !hasPdfMime) {
      setClientError("Only PDF confirmation documents (.pdf) are supported.");
      return;
    }

    if (file.size <= 0) {
      setClientError("The selected PDF file appears to be empty.");
      return;
    }

    if (file.size > PDF_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES) {
      setClientError(
        `This PDF exceeds the ${formatPdfLimitSize(PDF_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES)} file size limit. Upload a smaller confirmation or enter details manually.`,
      );
      return;
    }

    const detectedPages = await countPdfPagesIfReadable(file);
    if (detectedPages !== null && detectedPages > PDF_UPLOAD_LIMITS.MAX_PAGE_COUNT) {
      setClientError(
        `This PDF has ${detectedPages} pages, exceeding the ${PDF_UPLOAD_LIMITS.MAX_PAGE_COUNT}-page limit. Upload the main confirmation pages or enter details manually.`,
      );
      return;
    }

    onUploadPdf(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    void validateAndStart(file);
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isBusy) {
      setDragOver(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    if (isBusy) return;
    const file = event.dataTransfer.files?.[0];
    void validateAndStart(file);
  }

  const maxMb = formatPdfLimitSize(PDF_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES);
  const displayError = clientError ?? (status === "Failed" ? errorMessage : null);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-sage)] px-4 py-3 text-sm text-[var(--sd-ink)]">
        <Lock
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]"
          aria-hidden="true"
        />
        <p>
          Your file is stored privately and never shared publicly or with other
          travellers. Do not upload payment card statements; StayDrop never requests OTA
          logins or card numbers.
        </p>
      </div>

      <div
        role="region"
        aria-label="Confirmation PDF dropzone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "rounded-[var(--sd-radius-lg)] border-2 border-dashed p-6 text-center transition-[border-color,background-color] duration-[var(--sd-duration-micro)]",
          dragOver
            ? "border-[var(--sd-teal)] bg-[var(--sd-sage)]"
            : "border-[var(--sd-border)] bg-[var(--sd-surface)]",
          isBusy && "opacity-90",
        )}
      >
        <input
          ref={inputRef}
          id="booking-pdf-file-input"
          type="file"
          accept=".pdf,application/pdf"
          className="sr-only"
          disabled={isBusy}
          onChange={handleFileChange}
        />

        <div className="mx-auto flex max-w-md flex-col items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper-subtle)] text-[var(--sd-teal)]">
            <FileUp className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-[var(--sd-ink)]">
              {selectedName
                ? `Selected: ${selectedName}`
                : "Drop your hotel confirmation PDF here"}
            </p>
            <p className="text-xs text-[var(--sd-muted)]">
              PDF up to {maxMb} and {PDF_UPLOAD_LIMITS.MAX_PAGE_COUNT} pages. Monitoring
              does not start until you review and confirm every extracted field.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button
              type="button"
              variant="primary"
              disabled={isBusy}
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Browse PDF file
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isBusy}
              onClick={onEnterManual}
            >
              Enter details manually
            </Button>
          </div>
        </div>
      </div>

      {isBusy ? (
        <div
          className="space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-[var(--sd-ink)]">
              {isUploading
                ? "Uploading confirmation PDF..."
                : isUploaded
                  ? "PDF uploaded privately. Starting extraction..."
                  : extractionStage ?? "Extracting reservation details..."}
            </span>
            <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
              {uploadProgress}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={isUploading ? "PDF upload progress" : "PDF extraction status"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uploadProgress}
            className="h-2 w-full overflow-hidden rounded-[var(--sd-radius-sm)] bg-[var(--sd-paper-subtle)]"
          >
            <div
              className="h-full bg-[var(--sd-teal)] transition-[width] duration-[var(--sd-duration-fast)] ease-linear"
              style={{ width: `${Math.min(100, Math.max(0, uploadProgress))}%` }}
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {displayError ? (
        <div className="space-y-3">
          <ErrorState
            title="Could not process confirmation PDF"
            message={displayError}
            onRetry={selectedName && !clientError ? onRetry : undefined}
          />
          <div className="flex flex-wrap gap-2.5">
            {selectedName && !clientError ? (
              <Button type="button" variant="primary" size="sm" onClick={onRetry}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry upload
              </Button>
            ) : null}
            <Button type="button" variant="secondary" size="sm" onClick={onEnterManual}>
              Enter details manually
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
