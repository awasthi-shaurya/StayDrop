"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, FileText, Link2, ShieldCheck, XCircle } from "lucide-react";
import type { BookingUrlResponse } from "@staydrop/contracts/booking.schema";
import {
  validateBookingUrlFormat,
  type BookingImportStatus,
} from "@staydrop/api-client/bookings";
import { Button } from "@staydrop/ui/button";
import { ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input } from "@staydrop/ui/form-field";
import { Badge } from "@staydrop/ui/status-badge";

export interface BookingUrlFormProps {
  status: BookingImportStatus;
  urlResult: BookingUrlResponse | null;
  errorMessage: string | null;
  onSubmitUrl: (rawUrl: string) => void;
  onSwitchToPdf: () => void;
  onEnterManual: () => void;
}

export function BookingUrlForm({
  status,
  urlResult,
  errorMessage,
  onSubmitUrl,
  onSwitchToPdf,
  onEnterManual,
}: BookingUrlFormProps) {
  const [urlValue, setUrlValue] = useState("");
  const [clientError, setClientError] = useState<string | undefined>(undefined);

  const isBusy =
    status === "Uploading" || status === "Uploaded" || status === "Extracting";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const check = validateBookingUrlFormat(urlValue);
    if (!check.valid) {
      setClientError(check.error);
      return;
    }
    setClientError(undefined);
    onSubmitUrl(urlValue.trim());
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-sage)] px-4 py-3 text-sm text-[var(--sd-ink)]">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]"
          aria-hidden="true"
        />
        <p>
          Paste a public HTTPS reservation confirmation link. StayDrop never asks for
          your booking site password, session cookies, or payment card details.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="booking-url-input"
          label="Reservation confirmation URL"
          hint="Must start with https://. Localhost or private links are rejected."
          error={clientError}
          required
        >
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              type="url"
              inputMode="url"
              placeholder="https://provider.example/bookings/your-confirmation"
              value={urlValue}
              disabled={isBusy}
              aria-describedby={describedBy}
              state={invalid ? "error" : "default"}
              onChange={(e) => {
                setUrlValue(e.target.value);
                if (clientError) setClientError(undefined);
              }}
            />
          )}
        </FormField>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={isBusy} disabled={isBusy}>
            <Link2 className="h-4 w-4" aria-hidden="true" />
            {isBusy ? "Checking booking link..." : "Inspect booking link"}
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
      </form>

      {urlResult && urlResult.resolution_state !== "RESOLVED" ? (
        <div
          role="status"
          className="space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            {urlResult.resolution_state === "UNSAFE_URL" ||
            urlResult.resolution_state === "FAILED" ? (
              <Badge
                tone="error"
                icon={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {urlResult.resolution_state === "UNSAFE_URL"
                  ? "Unsafe URL"
                  : "Link failed"}
              </Badge>
            ) : (
              <Badge
                tone="warning"
                icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {urlResult.resolution_state === "NEEDS_PDF"
                  ? "PDF required"
                  : urlResult.resolution_state === "UNSUPPORTED_DOMAIN"
                    ? "Unsupported domain"
                    : "More detail required"}
              </Badge>
            )}
            <span className="text-sm font-medium text-[var(--sd-ink)]">
              {urlResult.resolution_state === "NEEDS_PDF"
                ? "Confirmation PDF needed"
                : urlResult.resolution_state === "UNSUPPORTED_DOMAIN"
                  ? "Automatic URL parsing unavailable for this domain"
                  : urlResult.resolution_state === "UNSAFE_URL"
                    ? "Link rejected by URL safety rules"
                    : urlResult.resolution_state === "NEEDS_USER_INPUT"
                      ? "Missing reservation fields"
                      : "Could not read reservation from link"}
            </span>
          </div>

          {urlResult.message ? (
            <p className="text-sm text-[var(--sd-muted)]">{urlResult.message}</p>
          ) : null}

          {urlResult.missing_fields.length > 0 ? (
            <p className="text-xs text-[var(--sd-muted)]">
              Missing fields: {urlResult.missing_fields.join(", ")}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button type="button" variant="primary" size="sm" onClick={onSwitchToPdf}>
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Upload confirmation PDF
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={onEnterManual}>
              Enter details manually
            </Button>
          </div>
        </div>
      ) : null}

      {errorMessage && (!urlResult || urlResult.resolution_state === "RESOLVED") ? (
        <div className="space-y-3">
          <ErrorState
            title="Could not inspect this reservation URL"
            message={errorMessage}
          />
          <div className="flex flex-wrap gap-2.5">
            <Button type="button" variant="primary" size="sm" onClick={onSwitchToPdf}>
              Upload PDF instead
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={onEnterManual}>
              Enter details manually
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
