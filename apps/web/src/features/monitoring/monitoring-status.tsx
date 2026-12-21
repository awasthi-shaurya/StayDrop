"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Plus,
  Search,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { AlertListResponse } from "@staydrop/contracts/alert.schema";
import type {
  Booking,
  BookingListQuery,
  BookingListResponse,
} from "@staydrop/contracts/booking.schema";
import type { PriceHistoryResponse } from "@staydrop/contracts/monitoring.schema";
import type { ProviderRun } from "@staydrop/contracts/provider-coverage.schema";
import { listAlerts, useAlerts } from "@staydrop/api-client/alerts";
import {
  getBookingPriceHistory,
  listBookingsPage,
  useBookingPriceHistory,
  useBookingsPage,
} from "@staydrop/api-client/bookings";
import { formatMoney } from "@staydrop/i18n/currency-format";
import { formatRelativeTime, formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { BookingCard } from "@/features/bookings/booking-card";
import { PriceHistoryPreviewChart } from "@/features/price-history/price-history-chart";
import { SavingsBreakdownPanel } from "@/features/savings/savings-breakdown";
import { buttonVariants, useReducedMotionTransition } from "@staydrop/ui/button";
import { EmptyState, ErrorBoundary, ErrorState } from "@staydrop/ui/empty-state";
import { Badge, PostBookingClassBadge, PreviewBadge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";
import { SourceCoverageSummary } from "./source-coverage-summary";

export interface MonitoringStatusPanelProps {
  latestActivityAt: string | null | undefined;
  runs: ProviderRun[];
  bookings: Booking[];
  className?: string;
}

export function MonitoringStatusPanel({
  latestActivityAt,
  runs,
  bookings,
  className,
}: MonitoringStatusPanelProps) {
  const succeededCount = runs.filter((r) => r.outcome === "Success").length;
  const failedOrLimitedCount = runs.filter(
    (r) =>
      r.outcome === "Failed" ||
      r.outcome === "RateLimited" ||
      r.outcome === "Unavailable",
  ).length;
  const activeCount = bookings.filter(
    (b) =>
      b.monitoring_state === "Active" ||
      b.monitoring_state === "Scheduled" ||
      b.monitoring_state === "Processing" ||
      b.monitoring_state === "Partial",
  ).length;

  return (
    <section
      aria-label="Monitoring activity status"
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
            Latest monitoring cycle
          </h3>
        </div>

        {latestActivityAt ? (
          <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            {formatScheduleTimeIST(latestActivityAt)} ({formatRelativeTime(latestActivityAt)})
          </span>
        ) : (
          <span className="text-xs text-[var(--sd-muted)]">Not available</span>
        )}
      </div>

      <p className="mt-2 text-xs text-[var(--sd-muted)]">
        StayDrop checks up to 4 scheduled windows per day (IST) against authorised India
        rate sources. Failed or rate-limited checks indicate source connectivity, never a
        rate change.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge tone="teal" icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}>
          {activeCount} {activeCount === 1 ? "stay" : "stays"} monitored
        </Badge>
        {runs.length > 0 ? (
          <>
            <Badge
              tone="verified"
              icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {succeededCount} {succeededCount === 1 ? "source" : "sources"} completed
            </Badge>
            {failedOrLimitedCount > 0 ? (
              <Badge
                tone="warning"
                icon={<AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {failedOrLimitedCount} operational{" "}
                {failedOrLimitedCount === 1 ? "issue" : "issues"}
              </Badge>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}

export interface DashboardAdapters {
  listBookingsPage?: (
    query: BookingListQuery,
    signal?: AbortSignal,
  ) => Promise<BookingListResponse>;
  listAlerts?: (signal?: AbortSignal) => Promise<AlertListResponse>;
  getPriceHistory?: (
    bookingId: string,
    signal?: AbortSignal,
  ) => Promise<PriceHistoryResponse>;
}

export function DashboardOverview({
  adapters,
}: {
  adapters?: DashboardAdapters;
}) {
  const [bookingsRetry, setBookingsRetry] = useState(0);
  const [alertsRetry, setAlertsRetry] = useState(0);
  const [historyRetry, setHistoryRetry] = useState(0);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const { transition: alertSlideTransition } = useReducedMotionTransition(
    "normal",
    "enter",
  );

  const bookingsFetcher = useCallback(
    (q: BookingListQuery, signal?: AbortSignal) => {
      void bookingsRetry;
      return (adapters?.listBookingsPage ?? listBookingsPage)(q, signal);
    },
    [adapters?.listBookingsPage, bookingsRetry],
  );

  const alertsFetcher = useCallback(
    (signal?: AbortSignal) => {
      void alertsRetry;
      return (adapters?.listAlerts ?? listAlerts)(signal);
    },
    [adapters?.listAlerts, alertsRetry],
  );

  const historyFetcher = useCallback(
    (id: string, signal?: AbortSignal) => {
      void historyRetry;
      return (adapters?.getPriceHistory ?? getBookingPriceHistory)(id, signal);
    },
    [adapters?.getPriceHistory, historyRetry],
  );

  const bookingsState = useBookingsPage(
    { status: "all", sort: "check_in_asc", page: 1, page_size: 4 },
    bookingsFetcher,
  );
  const alertsState = useAlerts(alertsFetcher);

  const bookings = useMemo(
    () => (bookingsState.status === "success" ? bookingsState.data.items : []),
    [bookingsState],
  );

  const summary =
    bookingsState.status === "success" ? (bookingsState.data.summary ?? null) : null;

  const primaryBooking = bookings[0] ?? null;
  const historyState = useBookingPriceHistory(
    primaryBooking?.booking_id ?? null,
    historyFetcher,
  );

  const recentRuns: ProviderRun[] = useMemo(() => {
    if (summary?.recent_provider_runs && summary.recent_provider_runs.length > 0) {
      return summary.recent_provider_runs;
    }
    const collected: ProviderRun[] = [];
    const seen = new Set<string>();
    for (const b of bookings) {
      for (const run of b.source_coverage ?? []) {
        if (!seen.has(run.id)) {
          seen.add(run.id);
          collected.push(run);
        }
      }
    }
    return collected;
  }, [bookings, summary]);

  const activeBookingsMetric =
    bookingsState.status === "empty"
      ? "0"
      : summary && typeof summary.active_bookings_count === "number"
        ? String(summary.active_bookings_count)
        : "Not available";

  const latestCycleMetric = summary?.latest_monitoring_activity_at
    ? formatScheduleTimeIST(summary.latest_monitoring_activity_at)
    : "Not available";

  const verifiedAlertsMetric =
    alertsState.status === "success"
      ? String(alertsState.data.alerts.length)
      : alertsState.status === "empty"
        ? "0"
        : "Not available";

  const isPreview = Boolean(
    bookingsState.isPreview || alertsState.isPreview || historyState.isPreview,
  );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {isPreview ? <PreviewBadge isPreview /> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/searches" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            Explore hotels
          </Link>
          <Link href="/bookings/new" className={buttonVariants({ variant: "primary", size: "sm" })}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add reservation
          </Link>
        </div>
      </div>

      {/* Metrics Strip: never substitutes 0 for missing/unavailable API values */}
      <ErrorBoundary>
        <section
          aria-label="Key monitoring metrics"
          className="grid gap-4 sm:grid-cols-3"
        >
          <div className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4">
            <span className="text-xs text-[var(--sd-muted)]">Active monitored stays</span>
            {bookingsState.status === "loading" ? (
              <div className="mt-2 h-7 w-16 motion-safe:animate-pulse rounded bg-[var(--sd-paper-subtle)]" />
            ) : (
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sd-ink)]">
                {activeBookingsMetric}
              </p>
            )}
          </div>

          <div className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4">
            <span className="text-xs text-[var(--sd-muted)]">Latest monitoring cycle</span>
            {bookingsState.status === "loading" ? (
              <div className="mt-2 h-7 w-32 motion-safe:animate-pulse rounded bg-[var(--sd-paper-subtle)]" />
            ) : (
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--sd-ink)]">
                {latestCycleMetric}
              </p>
            )}
          </div>

          <div className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4">
            <span className="text-xs text-[var(--sd-muted)]">Verified alerts</span>
            {alertsState.status === "loading" ? (
              <div className="mt-2 h-7 w-16 motion-safe:animate-pulse rounded bg-[var(--sd-paper-subtle)]" />
            ) : (
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sd-ink)]">
                {verifiedAlertsMetric}
              </p>
            )}
          </div>
        </section>
      </ErrorBoundary>

      {/* First-use onboarding when 0 bookings exist */}
      {bookingsState.status === "empty" ? (
        <EmptyState
          title="Start monitoring an India hotel stay"
          description="You have zero reservations added yet. Import an existing reservation URL or private confirmation PDF to monitor verified Exact Match rates, or search India hotels before you book."
          action={
            <div className="flex flex-wrap gap-3">
              <Link href="/bookings/new" className={buttonVariants({ variant: "primary" })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add reservation
              </Link>
              <Link href="/searches" className={buttonVariants({ variant: "secondary" })}>
                <Search className="h-4 w-4" aria-hidden="true" />
                Explore hotels
              </Link>
            </div>
          }
        />
      ) : null}

      {/* Visual Anchor: Asymmetric Savings Ledger + Operational Coverage */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <ErrorBoundary>
          <div className="space-y-6">
            {bookingsState.status === "unavailable" || bookingsState.status === "error" ? (
              <ErrorState
                title="Savings ledger unavailable"
                message={
                  bookingsState.status === "error"
                    ? bookingsState.error.message
                    : bookingsState.reason
                }
                onRetry={() => setBookingsRetry((n) => n + 1)}
              />
            ) : (
              <SavingsBreakdownPanel
                loading={bookingsState.status === "loading"}
                summary={summary?.savings ?? null}
              />
            )}

            {/* Booking Overview */}
            <section
              aria-label="Booking overview"
              className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
                    Upcoming reservations
                  </h2>
                  <p className="text-xs text-[var(--sd-muted)]">
                    Operational check state and confirmed totals with masked references.
                  </p>
                </div>
                <Link
                  href="/bookings"
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  All bookings
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {bookingsState.status === "loading" ? (
                <div aria-busy="true" className="space-y-3">
                  <div className="h-28 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
                  <div className="h-28 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
                </div>
              ) : bookingsState.status === "unavailable" ||
                bookingsState.status === "error" ? (
                <ErrorState
                  title="Could not load reservations"
                  message={
                    bookingsState.status === "error"
                      ? bookingsState.error.message
                      : bookingsState.reason
                  }
                  onRetry={() => setBookingsRetry((n) => n + 1)}
                />
              ) : bookingsState.status === "empty" ? (
                <p className="text-xs text-[var(--sd-muted)]">
                  No active or past reservations on file yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {bookings.map((booking) => (
                    <li key={booking.booking_id}>
                      <BookingCard booking={booking} compactMobile />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </ErrorBoundary>

        {/* Secondary Column: Coverage, Recent Verified Alerts, Price History Preview */}
        <div className="space-y-6">
          <h2 className="sr-only">
            Monitoring activity, verified alerts, and price history preview
          </h2>
          <ErrorBoundary>
            {bookingsState.status === "loading" ? (
              <div className="h-44 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
            ) : bookingsState.status === "unavailable" ||
              bookingsState.status === "error" ? (
              <ErrorState
                title="Monitoring coverage unavailable"
                message={
                  bookingsState.status === "error"
                    ? bookingsState.error.message
                    : bookingsState.reason
                }
                onRetry={() => setBookingsRetry((n) => n + 1)}
              />
            ) : (
              <div className="space-y-4">
                <MonitoringStatusPanel
                  latestActivityAt={summary?.latest_monitoring_activity_at}
                  runs={recentRuns}
                  bookings={bookings}
                />
                <SourceCoverageSummary
                  runs={recentRuns}
                  title="Authorised provider coverage"
                  emptyReason="No authorised source available for recent monitoring checks."
                />
              </div>
            )}
          </ErrorBoundary>

          {/* Recent Verified Alerts (error isolated) */}
          <ErrorBoundary>
            <section
              aria-label="Recent verified alerts"
              className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                    Recent verified alerts
                  </h3>
                </div>
                <Link
                  href="/alerts"
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  All alerts
                </Link>
              </div>

              {alertsState.status === "loading" ? (
                <div aria-busy="true" className="mt-3 space-y-2">
                  <div className="h-14 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
                </div>
              ) : alertsState.status === "unavailable" ||
                alertsState.status === "error" ? (
                <div className="mt-3">
                  <ErrorState
                    title="Alerts temporarily unavailable"
                    message={
                      alertsState.status === "error"
                        ? alertsState.error.message
                        : alertsState.reason
                    }
                    onRetry={() => setAlertsRetry((n) => n + 1)}
                  />
                </div>
              ) : alertsState.status === "empty" ? (
                <p className="mt-3 text-xs text-[var(--sd-muted)]">
                  No verified Exact Match price drop alerts yet.
                </p>
              ) : alertsState.status === "success" ? (
                <ul className="mt-3 divide-y divide-[var(--sd-border)]">
                  {alertsState.data.alerts.slice(0, 4).map((alert) => (
                    <motion.li
                      key={alert.alert_id}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, x: 8 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      transition={alertSlideTransition}
                      className="py-3 first:pt-0 last:pb-0"
                    >
                      <Link
                        href={`/alerts/${encodeURIComponent(alert.alert_id)}`}
                        className="group block space-y-1.5 rounded-[var(--sd-radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-[var(--sd-ink)] group-hover:underline">
                            {alert.hotel_name}
                          </span>
                          <PostBookingClassBadge
                            classification={alert.post_booking_class}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sd-muted)]">
                          <span>
                            {alert.provider} ·{" "}
                            {formatScheduleTimeIST(alert.observed_at)}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-[var(--sd-terracotta-ink)]">
                            Gross{" "}
                            {formatMoney(
                              alert.savings.gross,
                              alert.savings.currency,
                            )}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--sd-muted)]">
                          {alert.savings.estimated_net !== null
                            ? `Estimated net: ${formatMoney(alert.savings.estimated_net, alert.savings.currency)}`
                            : "Estimated net: Cannot be calculated yet"}
                        </p>
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              ) : null}
            </section>
          </ErrorBoundary>

          {/* Price History Preview (error isolated) */}
          <ErrorBoundary>
            {historyState.status === "loading" ? (
              <div className="h-44 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
            ) : historyState.status === "unavailable" ||
              historyState.status === "error" ? (
              <ErrorState
                title="Price history preview unavailable"
                message={
                  historyState.status === "error"
                    ? historyState.error.message
                    : historyState.reason
                }
                onRetry={() => setHistoryRetry((n) => n + 1)}
              />
            ) : (
              <PriceHistoryPreviewChart
                compact
                history={
                  historyState.status === "success" ||
                  historyState.status === "partial"
                    ? historyState.data
                    : null
                }
                originalTotal={primaryBooking?.original_total ?? null}
                currency={primaryBooking?.currency ?? "INR"}
                hotelName={primaryBooking?.hotel_name}
              />
            )}
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
