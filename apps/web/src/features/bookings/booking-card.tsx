"use client";

import { useCallback, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
} from "lucide-react";
import type { Booking } from "@staydrop/contracts/booking.schema";
import type { PriceHistoryResponse } from "@staydrop/contracts/monitoring.schema";
import {
  getBooking,
  getBookingPriceHistory,
  useBookingDetail,
  useBookingPriceHistory,
} from "@staydrop/api-client/bookings";
import {
  formatDateRange,
  formatRelativeTime,
  formatScheduleTimeIST,
  getNightsCount,
} from "@staydrop/i18n/date-format";
import { SourceCoverageSummary } from "@/features/monitoring/source-coverage-summary";
import { PriceHistoryPreviewChart } from "@/features/price-history/price-history-chart";
import { PostBookingComparisonTable } from "@/features/savings/comparison-reasons";
import { BookingSavingsDetailPanel } from "@/features/savings/savings-breakdown";
import { buttonVariants } from "@staydrop/ui/button";
import { ErrorState } from "@staydrop/ui/empty-state";
import { Price } from "@staydrop/ui/price-display";
import { Badge, PostBookingClassBadge, PreviewBadge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";
import {
  BookingLifecycleControls,
  type BookingLifecycleMutationAdapters,
} from "./booking-lifecycle-controls";
import {
  mapBookingToMonitoringDisplayState,
  maskBookingReference,
  MonitoringStatusBadge,
} from "./booking-status";

export interface BookingCardProps {
  booking: Booking;
  compactMobile?: boolean;
  className?: string;
}

export function BookingCard({
  booking,
  compactMobile = true,
  className,
}: BookingCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const nights = getNightsCount(booking.check_in, booking.check_out);
  const maskedRef = maskBookingReference(
    booking.masked_reference,
    booking.booking_id,
  );
  const exactMatch = booking.latest_exact_match ?? null;
  const runs = booking.source_coverage ?? [];

  return (
    <article
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-[var(--sd-shadow-xs)]",
        compactMobile ? "p-4 sm:p-5" : "p-5",
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <MonitoringStatusBadge state={booking.monitoring_state} />
            <span className="font-mono text-xs text-[var(--sd-muted)] tabular-nums">
              Ref {maskedRef}
            </span>
            {typeof booking.alert_count === "number" && booking.alert_count > 0 ? (
              <Badge
                tone="teal"
                icon={<Bell className="h-3 w-3" aria-hidden="true" />}
              >
                {booking.alert_count} {booking.alert_count === 1 ? "alert" : "alerts"}
              </Badge>
            ) : null}
          </div>

          <h3 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            <Link
              href={`/bookings/${encodeURIComponent(booking.booking_id)}`}
              className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
            >
              {booking.hotel_name}
            </Link>
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--sd-muted)]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {booking.property_location ?? booking.city}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatDateRange(booking.check_in, booking.check_out)}
              {nights ? ` (${nights} ${nights === 1 ? "night" : "nights"})` : ""}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-row items-baseline justify-between gap-4 border-t border-[var(--sd-border)] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="sm:text-right">
            <span className="block text-[11px] font-medium text-[var(--sd-muted)]">
              Original booking total
            </span>
            <Price
              total={booking.original_total}
              currency={booking.currency}
              totalComplete={booking.original_total !== null}
              basis={booking.price_basis === "per_night" ? "per_night" : "full_stay"}
              size="md"
            />
          </div>
        </div>
      </div>

      {/* Operational timing & latest Exact Match */}
      <div className="mt-4 grid gap-3 border-t border-[var(--sd-border)] pt-3 text-xs sm:grid-cols-3">
        <div>
          <span className="block text-[var(--sd-muted)]">Last successful check</span>
          <span className="font-mono font-medium tabular-nums text-[var(--sd-ink)]">
            {booking.last_successful_check_at
              ? formatScheduleTimeIST(booking.last_successful_check_at)
              : "Not recorded yet"}
          </span>
        </div>
        <div>
          <span className="block text-[var(--sd-muted)]">Next scheduled check</span>
          <span className="font-mono font-medium tabular-nums text-[var(--sd-ink)]">
            {booking.next_scheduled_check_at
              ? formatScheduleTimeIST(booking.next_scheduled_check_at)
              : "Not scheduled"}
          </span>
        </div>
        <div>
          <span className="block text-[var(--sd-muted)]">Latest Exact Match</span>
          {exactMatch ? (
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <PostBookingClassBadge classification="EXACT_MATCH" />
              <Price
                total={exactMatch.total}
                currency={exactMatch.currency}
                size="sm"
              />
            </div>
          ) : (
            <span className="text-[var(--sd-muted)]">None observed yet</span>
          )}
        </div>
      </div>

      {/* Accordion toggle + Quick navigation */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sd-border)] pt-3">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-[var(--sd-radius-sm)] px-2 text-xs font-medium text-[var(--sd-teal)] hover:bg-[var(--sd-paper-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
        >
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{expanded ? "Hide coverage & terms" : "Show coverage & terms"}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/bookings/${encodeURIComponent(booking.booking_id)}/history`}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Price history
          </Link>
          <Link
            href={`/bookings/${encodeURIComponent(booking.booking_id)}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View detail
          </Link>
        </div>
      </div>

      {expanded ? (
        <div
          id={detailsId}
          className="mt-3 space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5 text-xs"
        >
          <dl className="grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-[var(--sd-muted)]">Room category</dt>
              <dd className="font-medium text-[var(--sd-ink)]">
                {booking.room_category ?? booking.room_name ?? "Confirmed"}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--sd-muted)]">Meal plan</dt>
              <dd className="text-[var(--sd-ink)]">{booking.meal_plan ?? "Unknown"}</dd>
            </div>
            <div>
              <dt className="text-[var(--sd-muted)]">Refundability</dt>
              <dd className="text-[var(--sd-ink)]">
                {booking.cancellation.refundable === true
                  ? "Refundable"
                  : booking.cancellation.refundable === false
                    ? "Non-refundable"
                    : "Unknown"}
              </dd>
            </div>
          </dl>

          <SourceCoverageSummary
            runs={runs}
            compact
            title="Provider check status"
            emptyReason="No authorised source check recorded for this reservation yet."
          />
        </div>
      ) : null}
    </article>
  );
}

export interface BookingDetailAdapters {
  getBooking?: (bookingId: string, signal?: AbortSignal) => Promise<Booking>;
  getBookingPriceHistory?: (
    bookingId: string,
    signal?: AbortSignal,
  ) => Promise<PriceHistoryResponse>;
  mutations?: BookingLifecycleMutationAdapters;
}

export function BookingDetailWorkspace({
  bookingId,
  adapters,
}: {
  bookingId: string;
  adapters?: BookingDetailAdapters;
}) {
  const router = useRouter();
  const [reloadNonce, setReloadNonce] = useState(0);
  const [bookingOverride, setBookingOverride] = useState<Booking | null>(null);

  const detailFetcher = useCallback(
    (id: string, signal?: AbortSignal) => {
      void reloadNonce;
      return (adapters?.getBooking ?? getBooking)(id, signal);
    },
    [adapters?.getBooking, reloadNonce],
  );

  const historyFetcher = useCallback(
    (id: string, signal?: AbortSignal) => {
      void reloadNonce;
      return (adapters?.getBookingPriceHistory ?? getBookingPriceHistory)(id, signal);
    },
    [adapters?.getBookingPriceHistory, reloadNonce],
  );

  const bookingState = useBookingDetail(bookingId, detailFetcher);
  const historyState = useBookingPriceHistory(bookingId, historyFetcher);

  if (bookingState.status === "loading" || bookingState.status === "idle") {
    return (
      <div aria-busy="true" aria-label="Loading booking details" className="space-y-4">
        <div className="h-36 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-56 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
          <div className="h-56 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
        </div>
      </div>
    );
  }

  if (bookingState.status === "unavailable" || bookingState.status === "error") {
    return (
      <ErrorState
        title="Unable to load reservation details"
        message={
          bookingState.status === "error"
            ? bookingState.error.message
            : bookingState.reason
        }
        onRetry={() => setReloadNonce((n) => n + 1)}
      />
    );
  }

  if (bookingState.status !== "success") {
    return null;
  }

  const booking = bookingOverride ?? bookingState.data;
  const history =
    historyState.status === "success" || historyState.status === "partial"
      ? historyState.data
      : null;

  const monitoringState = mapBookingToMonitoringDisplayState(booking, history);
  const nights = getNightsCount(booking.check_in, booking.check_out);
  const maskedRef = maskBookingReference(
    booking.masked_reference,
    booking.booking_id,
  );
  const observations = history?.observations ?? [];
  const checks = history?.checks ?? [];
  const isPreview = Boolean(booking.is_preview || history?.is_preview);

  return (
    <div className="space-y-8 pb-24 md:pb-8">
      {/* Header Summary */}
      <header className="space-y-5 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 shadow-[var(--sd-shadow-xs)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <MonitoringStatusBadge state={monitoringState} />
              <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
                Ref {maskedRef}
              </span>
              {isPreview ? <PreviewBadge isPreview /> : null}
            </div>
            <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
              {booking.hotel_name}
            </h1>
            <p className="text-sm text-[var(--sd-muted)]">
              {booking.property_location ?? booking.city} ·{" "}
              <span className="font-mono tabular-nums">
                {formatDateRange(booking.check_in, booking.check_out)}
              </span>
              {nights ? ` (${nights} ${nights === 1 ? "night" : "nights"})` : ""}
            </p>
          </div>

          <div className="sm:text-right">
            <span className="block text-xs text-[var(--sd-muted)]">
              Confirmed original total
            </span>
            <Price
              total={booking.original_total}
              currency={booking.currency}
              totalComplete={booking.original_total !== null}
              basis={booking.price_basis === "per_night" ? "per_night" : "full_stay"}
              size="lg"
            />
          </div>
        </div>

        <dl className="grid gap-4 border-t border-[var(--sd-border)] pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-[var(--sd-muted)]">Last successful check</dt>
            <dd className="mt-0.5 font-mono font-medium tabular-nums text-[var(--sd-ink)]">
              {booking.last_successful_check_at
                ? `${formatScheduleTimeIST(booking.last_successful_check_at)} (${formatRelativeTime(booking.last_successful_check_at)})`
                : "Not recorded yet"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--sd-muted)]">Next scheduled check</dt>
            <dd className="mt-0.5 font-mono font-medium tabular-nums text-[var(--sd-ink)]">
              {booking.next_scheduled_check_at
                ? formatScheduleTimeIST(booking.next_scheduled_check_at)
                : "Not scheduled"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--sd-muted)]">Reservation status</dt>
            <dd className="mt-0.5 font-medium text-[var(--sd-ink)]">{booking.status}</dd>
          </div>
          <div>
            <dt className="text-[var(--sd-muted)]">Source link</dt>
            <dd className="mt-0.5 truncate text-[var(--sd-ink)]">
              {booking.source_provider}
            </dd>
          </div>
        </dl>

        <BookingLifecycleControls
          booking={booking}
          monitoringState={monitoringState}
          onBookingUpdated={(updated) => setBookingOverride(updated)}
          onBookingDeleted={() => router.push("/bookings")}
          mutations={adapters?.mutations}
        />
      </header>

      {/* Desktop Side-by-Side: Confirmed Terms & Savings Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="Confirmed booking terms"
          className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
        >
          <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            Confirmed stay & terms baseline
          </h2>
          <dl className="grid gap-3.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--sd-muted)]">Room category</dt>
              <dd className="font-medium text-[var(--sd-ink)]">
                {booking.room_category ?? booking.room_name ?? "Confirmed"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--sd-muted)]">Bed configuration</dt>
              <dd className="text-[var(--sd-ink)]">
                {booking.bed_configuration ?? "Unknown"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--sd-muted)]">Occupancy</dt>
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
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--sd-muted)]">Cancellation terms</dt>
              <dd className="text-[var(--sd-ink)]">
                {booking.cancellation.policy_text ??
                  (booking.cancellation.refundable === true
                    ? "Refundable"
                    : booking.cancellation.refundable === false
                      ? "Non-refundable"
                      : "Unknown (kept unconfirmed)")}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--sd-muted)]">Payment terms</dt>
              <dd className="text-[var(--sd-ink)]">
                {booking.payment.description ?? booking.payment.type}
              </dd>
            </div>
          </dl>
        </section>

        <BookingSavingsDetailPanel booking={booking} observations={observations} />
      </div>

      {/* Post-Booking Offer Comparisons */}
      <PostBookingComparisonTable
        observations={observations}
        originalTotal={booking.original_total}
        currency={booking.currency}
      />

      {/* Monitoring Check Cycles, Provider Coverage & History Preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section
            aria-label="Recent monitoring check activity"
            className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
          >
            <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
              Monitoring check cycles
            </h2>
            <p className="mt-1 text-xs text-[var(--sd-muted)]">
              Operational check attempts are recorded separately from valid rate
              observations.
            </p>

            {checks.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--sd-muted)]">
                No check cycles recorded yet for this stay.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--sd-border)]">
                {checks.map((chk) => {
                  const isSuccess = chk.outcome === "Success";
                  return (
                    <li
                      key={chk.check_id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={isSuccess ? "verified" : "warning"}
                          icon={
                            isSuccess ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            )
                          }
                        >
                          {chk.outcome}
                        </Badge>
                        <span className="font-medium text-[var(--sd-ink)]">
                          {chk.provider}
                        </span>
                        {chk.error_code ? (
                          <span className="font-mono text-[11px] text-[var(--sd-warning-fg)]">
                            ({chk.error_code})
                          </span>
                        ) : null}
                      </div>
                      <span className="font-mono tabular-nums text-[var(--sd-muted)]">
                        {formatScheduleTimeIST(chk.checked_at)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <SourceCoverageSummary
            runs={booking.source_coverage ?? []}
            title="Provider source coverage"
            emptyReason="No authorised India rate source coverage recorded for this booking."
          />
        </div>

        <div className="space-y-3">
          {historyState.status === "unavailable" || historyState.status === "error" ? (
            <ErrorState
              title="Price history temporarily unavailable"
              message={
                historyState.status === "error"
                  ? historyState.error.message
                  : historyState.reason
              }
              onRetry={() => setReloadNonce((n) => n + 1)}
            />
          ) : (
            <PriceHistoryPreviewChart
              history={history}
              originalTotal={booking.original_total}
              currency={booking.currency}
              hotelName={booking.hotel_name}
            />
          )}

          <div className="flex justify-end">
            <Link
              href={`/bookings/${encodeURIComponent(booking.booking_id)}/history`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View full price history
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
