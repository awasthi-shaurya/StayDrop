"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import type {
  BookingConfirmInput,
  BookingConfirmResponse,
} from "@staydrop/contracts/booking.schema";
import {
  useBookingImportMachine,
  type BookingImportAdapters,
} from "@staydrop/api-client/bookings";
import { formatDateRange, getNightsCount } from "@staydrop/i18n/date-format";
import { Tabs } from "@staydrop/ui/accessible-table";
import { Button, buttonVariants } from "@staydrop/ui/button";
import { Price } from "@staydrop/ui/price-display";
import { Badge, PreviewBadge } from "@staydrop/ui/status-badge";
import { BookingUrlForm } from "./booking-url-form";
import { ExtractionReviewForm } from "./extraction-review-form";
import { PrivatePdfUpload } from "./private-pdf-upload";

export interface BookingConfirmationSummaryProps {
  confirmResult: BookingConfirmResponse;
  onImportAnother: () => void;
}

export function BookingConfirmationSummary({
  confirmResult,
  onImportAnother,
}: BookingConfirmationSummaryProps) {
  const { booking, monitoring_eligible, monitoring_eligibility_reason } = confirmResult;
  const nights = getNightsCount(booking.check_in, booking.check_out);

  return (
    <section
      aria-label="Booking confirmation result"
      className="space-y-6 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 shadow-[var(--sd-shadow-xs)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--sd-border)] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone="verified"
              icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Reservation saved ({booking.status})
            </Badge>
            {monitoring_eligible ? (
              <Badge
                tone="verified"
                icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Monitoring active
              </Badge>
            ) : (
              <Badge
                tone="warning"
                icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Monitoring not started
              </Badge>
            )}
          </div>
          <h2 className="font-serif text-2xl font-normal text-[var(--sd-ink)]">
            {booking.hotel_name}
          </h2>
          <p className="text-sm text-[var(--sd-muted)]">
            {booking.property_location ?? booking.city} ·{" "}
            {formatDateRange(booking.check_in, booking.check_out)} ({nights}{" "}
            {nights === 1 ? "night" : "nights"})
          </p>
        </div>

        <Price
          total={booking.original_total}
          currency={booking.currency}
          totalComplete={booking.original_total !== null}
          basis={booking.price_basis === "per_night" ? "per_night" : "full_stay"}
        />
      </div>

      <div
        role="status"
        className="rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4 text-sm text-[var(--sd-ink)]"
      >
        <p className="font-medium">
          {monitoring_eligible
            ? "Monitoring eligibility confirmed"
            : "Why monitoring is not active yet"}
        </p>
        <p className="mt-1 text-sm text-[var(--sd-muted)]">
          {monitoring_eligibility_reason}
        </p>
      </div>

      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-[var(--sd-muted)]">Room category</dt>
          <dd className="font-medium text-[var(--sd-ink)]">
            {booking.room_category ?? booking.room_name ?? "Confirmed"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--sd-muted)]">Guests & rooms</dt>
          <dd className="font-mono text-[var(--sd-ink)] tabular-nums">
            {booking.occupancy.rooms} room · {booking.occupancy.adults} adults
            {booking.occupancy.children > 0
              ? ` · ${booking.occupancy.children} children (ages ${booking.occupancy.child_ages.join(", ")})`
              : ""}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--sd-muted)]">Meal plan</dt>
          <dd className="text-[var(--sd-ink)]">{booking.meal_plan ?? "Unknown"}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--sd-muted)]">Cancellation terms</dt>
          <dd className="text-[var(--sd-ink)]">
            {booking.cancellation.policy_text ??
              (booking.cancellation.refundable === true
                ? "Refundable"
                : booking.cancellation.refundable === false
                  ? "Non-refundable"
                  : "Unknown (unconfirmed)")}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link
          href={`/bookings/${encodeURIComponent(booking.booking_id)}`}
          className={buttonVariants({ variant: "primary" })}
        >
          Open reservation detail
        </Link>
        <Link href="/bookings" className={buttonVariants({ variant: "secondary" })}>
          View my bookings
        </Link>
        <Button type="button" variant="ghost" onClick={onImportAnother}>
          Import another reservation
        </Button>
      </div>
    </section>
  );
}

export interface BookingImportWorkspaceProps {
  initialTab?: "url" | "pdf";
  adapters?: BookingImportAdapters;
}

export function BookingImportWorkspace({
  initialTab = "url",
  adapters,
}: BookingImportWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"url" | "pdf">(initialTab);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  const {
    status,
    sourceMode,
    uploadProgress,
    urlResult,
    extraction,
    extractionStage,
    confirmResult,
    errorMessage,
    importUrl,
    importPdf,
    retryPdf,
    enterManualReview,
    submitConfirmation,
    cancel,
  } = useBookingImportMachine(adapters);

  const isPreview = Boolean(
    urlResult?.is_preview || extraction?.is_preview || confirmResult?.is_preview,
  );

  async function handleConfirm(payload: BookingConfirmInput) {
    setConfirmSubmitting(true);
    try {
      await submitConfirmation(payload);
    } finally {
      setConfirmSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge tone={status === "Failed" ? "error" : status === "Confirmed" ? "verified" : "teal"}>
          Import status: {status}
        </Badge>
        {isPreview ? <PreviewBadge isPreview={isPreview} /> : null}
      </div>

      {status === "Confirmed" && confirmResult ? (
        <BookingConfirmationSummary
          confirmResult={confirmResult}
          onImportAnother={cancel}
        />
      ) : status === "Review required" ? (
        <ExtractionReviewForm
          key={extraction?.extraction_id ?? "manual-entry"}
          extraction={extraction}
          sourceMode={sourceMode}
          isSubmitting={confirmSubmitting}
          submitError={errorMessage}
          onConfirm={handleConfirm}
          onBackToIntake={cancel}
        />
      ) : (
        <div className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]">
          <Tabs
            ariaLabel="Choose reservation import method"
            value={activeTab}
            onValueChange={(next) => {
              if (next === "url" || next === "pdf") {
                setActiveTab(next);
              }
            }}
            items={[
              {
                value: "url",
                label: "Booking URL",
                content: (
                  <BookingUrlForm
                    status={status}
                    urlResult={urlResult}
                    errorMessage={errorMessage}
                    onSubmitUrl={(raw) => {
                      void importUrl(raw);
                    }}
                    onSwitchToPdf={() => setActiveTab("pdf")}
                    onEnterManual={enterManualReview}
                  />
                ),
              },
              {
                value: "pdf",
                label: "Confirmation PDF",
                content: (
                  <PrivatePdfUpload
                    status={status}
                    uploadProgress={uploadProgress}
                    extractionStage={extractionStage}
                    errorMessage={errorMessage}
                    onUploadPdf={(file) => {
                      void importPdf(file);
                    }}
                    onRetry={retryPdf}
                    onCancel={cancel}
                    onEnterManual={enterManualReview}
                  />
                ),
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
