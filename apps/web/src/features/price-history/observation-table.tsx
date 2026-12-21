"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  History,
} from "lucide-react";
import type {
  Booking,
  BookingListQuery,
  BookingListResponse,
} from "@staydrop/contracts/booking.schema";
import type {
  Observation,
  PriceCheck,
  PriceHistoryQuery,
  PriceHistoryResponse,
} from "@staydrop/contracts/monitoring.schema";
import {
  getBookingPriceHistory,
  listBookingsPage,
  useBookingPriceHistoryQuery,
  useBookingsPage,
} from "@staydrop/api-client/bookings";
import { formatDateRange, formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { maskBookingReference } from "@/features/bookings/booking-status";
import { FreshnessIndicator } from "@/features/comparison/freshness-indicator";
import { AccessibleTable, type TableColumn } from "@staydrop/ui/accessible-table";
import { Button, buttonVariants } from "@staydrop/ui/button";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input, Select } from "@staydrop/ui/form-field";
import { Price } from "@staydrop/ui/price-display";
import { Badge, PostBookingClassBadge, PreviewBadge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";
import { HistoricalPriceChart } from "./price-history-chart";

export type PriceHistoryRangePreset = "7d" | "30d" | "custom";

function formatLocalIsoDay(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computePriceHistoryRangeBounds(
  preset: PriceHistoryRangePreset,
  customFrom: string,
  customTo: string,
  now: Date = new Date(),
): { from?: string; to?: string } {
  if (preset === "custom") {
    return {
      from: customFrom.trim() || undefined,
      to: customTo.trim() || undefined,
    };
  }
  const days = preset === "7d" ? 7 : 30;
  const start = new Date(now.getTime() - days * 86_400_000);
  return {
    from: formatLocalIsoDay(start),
    to: formatLocalIsoDay(now),
  };
}

export function ObservationLogTable({
  observations,
  className,
}: {
  observations: Observation[];
  className?: string;
}) {
  const ordered = useMemo(
    () =>
      [...observations].sort(
        (a, b) =>
          new Date(b.observed_at).getTime() - new Date(a.observed_at).getTime(),
      ),
    [observations],
  );

  if (ordered.length === 0) {
    return null;
  }

  const columns: Array<TableColumn<Observation>> = [
    {
      key: "time",
      header: "Time (IST)",
      render: (obs) => (
        <span className="font-mono text-xs tabular-nums text-[var(--sd-ink)]">
          {formatScheduleTimeIST(obs.observed_at)}
        </span>
      ),
    },
    {
      key: "provider",
      header: "Provider",
      render: (obs) => <span className="font-medium text-[var(--sd-ink)]">{obs.provider}</span>,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      render: (obs) => (
        <Price
          total={obs.price.total}
          currency={obs.price.currency}
          totalComplete={obs.price.total_complete}
          size="sm"
          className="items-end"
        />
      ),
    },
    {
      key: "currency",
      header: "Currency",
      render: (obs) => (
        <span className="font-mono text-xs uppercase text-[var(--sd-muted)]">
          {obs.price.currency}
        </span>
      ),
    },
    {
      key: "classification",
      header: "Classification",
      render: (obs) => (
        <PostBookingClassBadge classification={obs.post_booking_class} />
      ),
    },
    {
      key: "availability",
      header: "Availability",
      render: (obs) => (
        <span className="text-xs capitalize text-[var(--sd-ink)]">
          {obs.availability}
        </span>
      ),
    },
    {
      key: "freshness",
      header: "Freshness",
      render: (obs) => (
        <FreshnessIndicator
          observedAt={obs.observed_at}
          expiresAt={obs.expires_at}
          availability={obs.availability}
        />
      ),
    },
  ];

  return (
    <section
      aria-label="Auditable price observation log"
      className={cn("space-y-3", className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
          Observation log
        </h2>
        <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
          {ordered.length} {ordered.length === 1 ? "row" : "rows"} matching filters
        </span>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block">
        <AccessibleTable
          caption="Stored price observations matching current filters"
          columns={columns}
          rows={ordered}
          rowKey={(obs) => obs.observation_id}
        />
      </div>

      {/* Mobile stacked observation rows */}
      <ul className="space-y-3 md:hidden">
        {ordered.map((obs) => (
          <li
            key={obs.observation_id}
            className="space-y-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-3.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--sd-ink)]">
                  {obs.provider}
                </p>
                <p className="font-mono text-[11px] tabular-nums text-[var(--sd-muted)]">
                  {formatScheduleTimeIST(obs.observed_at)}
                </p>
              </div>
              <Price
                total={obs.price.total}
                currency={obs.price.currency}
                totalComplete={obs.price.total_complete}
                size="sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <PostBookingClassBadge classification={obs.post_booking_class} />
              <FreshnessIndicator
                observedAt={obs.observed_at}
                expiresAt={obs.expires_at}
                availability={obs.availability}
              />
            </div>

            <p className="text-[var(--sd-muted)]">
              Currency: {obs.price.currency} · Availability:{" "}
              <span className="capitalize text-[var(--sd-ink)]">{obs.availability}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FailedChecksDisclosure({
  checks,
  className,
}: {
  checks: PriceCheck[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const nonPriceChecks = checks.filter((chk) => chk.outcome !== "Success");

  if (nonPriceChecks.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Checks that did not produce a price"
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]",
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-[var(--sd-ink)]"
      >
        <span className="inline-flex items-center gap-2">
          <AlertTriangle
            className="h-4 w-4 shrink-0 text-[var(--sd-warning-fg)]"
            aria-hidden="true"
          />
          <span>
            Checks that did not produce a price ({nonPriceChecks.length})
          </span>
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[var(--sd-muted)]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[var(--sd-muted)]" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <div className="border-t border-[var(--sd-border)] px-4 py-3">
          <p className="mb-3 text-xs text-[var(--sd-muted)]">
            These operational attempts returned no verified price and never appear as
            points on the chart.
          </p>
          <ul className="divide-y divide-[var(--sd-border)]">
            {nonPriceChecks.map((chk) => (
              <li
                key={chk.check_id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="warning">{chk.outcome}</Badge>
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
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export interface PriceHistoryWorkspaceAdapters {
  listBookingsPage?: (
    query: BookingListQuery,
    signal?: AbortSignal,
  ) => Promise<BookingListResponse>;
  getBookingPriceHistory?: (
    bookingId: string,
    query: PriceHistoryQuery,
    signal?: AbortSignal,
  ) => Promise<PriceHistoryResponse>;
}

export function BookingPriceHistoryWorkspace({
  initialBookingId,
  adapters,
}: {
  initialBookingId?: string;
  adapters?: PriceHistoryWorkspaceAdapters;
}) {
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    initialBookingId ?? null,
  );
  const [rangePreset, setRangePreset] = useState<PriceHistoryRangePreset>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [selectedProviders, setSelectedProviders] = useState<string[]>([]);
  const [extraPages, setExtraPages] = useState<PriceHistoryResponse[]>([]);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [cursorError, setCursorError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const bookingsFetcher = useCallback(
    (q: BookingListQuery, signal?: AbortSignal) =>
      (adapters?.listBookingsPage ?? listBookingsPage)(q, signal),
    [adapters?.listBookingsPage],
  );

  const bookingsState = useBookingsPage(
    { status: "all", sort: "last_checked_desc", page: 1, page_size: 25 },
    bookingsFetcher,
  );

  const bookings: Booking[] = useMemo(
    () => (bookingsState.status === "success" ? bookingsState.data.items : []),
    [bookingsState],
  );

  useEffect(() => {
    if (!selectedBookingId && bookings.length > 0) {
      const monitored =
        bookings.find((b) => b.status === "Monitoring") ?? bookings[0]!;
      setSelectedBookingId(monitored.booking_id);
    }
  }, [bookings, selectedBookingId]);

  const activeBooking = useMemo(
    () => bookings.find((b) => b.booking_id === selectedBookingId) ?? null,
    [bookings, selectedBookingId],
  );

  const rangeBounds = useMemo(
    () => computePriceHistoryRangeBounds(rangePreset, customFrom, customTo),
    [rangePreset, customFrom, customTo],
  );

  const historyFetcher = useCallback(
    (id: string, query: PriceHistoryQuery, signal?: AbortSignal) => {
      void retryNonce;
      return (adapters?.getBookingPriceHistory ?? getBookingPriceHistory)(
        id,
        query,
        signal,
      );
    },
    [adapters?.getBookingPriceHistory, retryNonce],
  );

  const historyQuery: PriceHistoryQuery = useMemo(
    () => ({
      from: rangeBounds.from,
      to: rangeBounds.to,
    }),
    [rangeBounds.from, rangeBounds.to],
  );

  const historyState = useBookingPriceHistoryQuery(
    selectedBookingId,
    historyQuery,
    historyFetcher,
  );

  // Merge base page with any cursor-loaded older pages
  const combinedHistory = useMemo(() => {
    const base =
      historyState.status === "success" || historyState.status === "partial"
        ? historyState.data
        : null;
    if (!base) return null;
    if (extraPages.length === 0) return base;

    const obsMap = new Map<string, Observation>();
    for (const obs of base.observations) obsMap.set(obs.observation_id, obs);
    const chkMap = new Map<string, PriceCheck>();
    for (const chk of base.checks) chkMap.set(chk.check_id, chk);

    let lastCursor = base.next_cursor ?? null;
    for (const page of extraPages) {
      for (const obs of page.observations) obsMap.set(obs.observation_id, obs);
      for (const chk of page.checks) chkMap.set(chk.check_id, chk);
      lastCursor = page.next_cursor ?? null;
    }

    return {
      ...base,
      observations: Array.from(obsMap.values()),
      checks: Array.from(chkMap.values()),
      next_cursor: lastCursor,
    };
  }, [historyState, extraPages]);

  const availableProviders = useMemo(() => {
    const set = new Set<string>();
    for (const obs of combinedHistory?.observations ?? []) {
      if (obs.price.total_complete && obs.price.total !== null) {
        set.add(obs.provider);
      }
    }
    return Array.from(set);
  }, [combinedHistory?.observations]);

  const filteredObservations = useMemo(() => {
    const base = (combinedHistory?.observations ?? []).filter(
      (obs) => obs.price.total_complete && obs.price.total !== null,
    );
    if (selectedProviders.length === 0) return base;
    return base.filter((obs) => selectedProviders.includes(obs.provider));
  }, [combinedHistory?.observations, selectedProviders]);

  const filteredChecks = useMemo(() => {
    const checks = combinedHistory?.checks ?? [];
    if (selectedProviders.length === 0) return checks;
    return checks.filter((chk) => selectedProviders.includes(chk.provider));
  }, [combinedHistory?.checks, selectedProviders]);

  function handleSelectBooking(nextId: string) {
    setSelectedBookingId(nextId);
    setSelectedProviders([]);
    setExtraPages([]);
    setCursorError(null);
  }

  function handleRangeChange(next: PriceHistoryRangePreset) {
    setRangePreset(next);
    setExtraPages([]);
    setCursorError(null);
  }

  function toggleProviderChip(provider: string) {
    setSelectedProviders((prev) =>
      prev.includes(provider)
        ? prev.filter((p) => p !== provider)
        : [...prev, provider],
    );
  }

  async function handleLoadOlder() {
    if (!selectedBookingId || !combinedHistory?.next_cursor || loadingOlder) return;
    setLoadingOlder(true);
    setCursorError(null);
    try {
      const nextPage = await historyFetcher(selectedBookingId, {
        from: rangeBounds.from,
        to: rangeBounds.to,
        cursor: combinedHistory.next_cursor,
      });
      setExtraPages((prev) => [...prev, nextPage]);
    } catch (err) {
      setCursorError(
        err instanceof Error ? err.message : "Could not load older observations.",
      );
    } finally {
      setLoadingOlder(false);
    }
  }

  const isPreview = Boolean(
    bookingsState.isPreview ||
      historyState.isPreview ||
      combinedHistory?.is_preview,
  );
  const allValidCount = (combinedHistory?.observations ?? []).filter(
    (o) => o.price.total_complete && o.price.total !== null,
  ).length;

  return (
    <div className="space-y-6 pb-8">
      {/* Selector & Filter Controls */}
      <section
        aria-label="Price history filters"
        className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isPreview ? <PreviewBadge isPreview /> : null}
            {activeBooking ? (
              <span className="text-xs text-[var(--sd-muted)]">
                Ref{" "}
                <span className="font-mono">
                  {maskBookingReference(
                    activeBooking.masked_reference,
                    activeBooking.booking_id,
                  )}
                </span>{" "}
                · {formatDateRange(activeBooking.check_in, activeBooking.check_out)}
              </span>
            ) : null}
          </div>

          {selectedBookingId ? (
            <Link
              href={`/bookings/${encodeURIComponent(selectedBookingId)}`}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Back to booking detail
            </Link>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <FormField id="history-booking-selector" label="Reservation">
            {({ id }) =>
              bookings.length > 0 ? (
                <Select
                  id={id}
                  value={selectedBookingId ?? ""}
                  onValueChange={handleSelectBooking}
                  options={bookings.map((b) => ({
                    value: b.booking_id,
                    label: `${b.hotel_name} (${formatDateRange(b.check_in, b.check_out)})`,
                  }))}
                />
              ) : (
                <Input
                  id={id}
                  value={selectedBookingId ?? ""}
                  readOnly
                  aria-label="Selected reservation ID"
                />
              )
            }
          </FormField>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-[var(--sd-ink)]">
              Date window
            </span>
            <div
              role="group"
              aria-label="Select history date range"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  { key: "7d", label: "Last 7 days" },
                  { key: "30d", label: "Last 30 days" },
                  { key: "custom", label: "Custom" },
                ] as const
              ).map(({ key, label }) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={rangePreset === key ? "primary" : "outline"}
                  aria-pressed={rangePreset === key}
                  onClick={() => handleRangeChange(key)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {rangePreset === "custom" ? (
          <div className="grid gap-3 border-t border-[var(--sd-border)] pt-3 sm:max-w-md sm:grid-cols-2">
            <FormField id="history-from-date" label="From date">
              {({ id }) => (
                <Input
                  id={id}
                  type="date"
                  value={customFrom}
                  className="font-mono tabular-nums"
                  onChange={(e) => {
                    setCustomFrom(e.target.value);
                    setExtraPages([]);
                  }}
                />
              )}
            </FormField>
            <FormField id="history-to-date" label="To date">
              {({ id }) => (
                <Input
                  id={id}
                  type="date"
                  value={customTo}
                  className="font-mono tabular-nums"
                  onChange={(e) => {
                    setCustomTo(e.target.value);
                    setExtraPages([]);
                  }}
                />
              )}
            </FormField>
          </div>
        ) : null}

        {availableProviders.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--sd-border)] pt-3">
            <span className="text-xs font-medium text-[var(--sd-muted)]">
              Providers:
            </span>
            <Button
              type="button"
              size="sm"
              variant={selectedProviders.length === 0 ? "secondary" : "ghost"}
              aria-pressed={selectedProviders.length === 0}
              onClick={() => setSelectedProviders([])}
            >
              All providers
            </Button>
            {availableProviders.map((provider) => {
              const active = selectedProviders.includes(provider);
              return (
                <Button
                  key={provider}
                  type="button"
                  size="sm"
                  variant={active ? "primary" : "outline"}
                  aria-pressed={active}
                  onClick={() => toggleProviderChip(provider)}
                >
                  {provider}
                </Button>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* States */}
      {historyState.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading price history" className="space-y-4">
          <div className="h-64 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
          <div className="h-44 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
        </div>
      ) : historyState.status === "unavailable" ||
        historyState.status === "error" ? (
        <ErrorState
          title="Unable to load price history"
          message={
            historyState.status === "error"
              ? historyState.error.message
              : historyState.reason
          }
          onRetry={() => setRetryNonce((n) => n + 1)}
        />
      ) : historyState.status === "empty" || allValidCount === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
            title="No completed price observations recorded yet"
            description="Scheduled monitoring runs up to four times per day (Asia/Kolkata). Observed prices appear here once an authorised India source returns a valid offer for this stay."
          />
          {combinedHistory ? (
            <FailedChecksDisclosure checks={combinedHistory.checks} />
          ) : null}
        </div>
      ) : filteredObservations.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={<History className="h-4 w-4" aria-hidden="true" />}
            title="No observations match the selected filters"
            description="Clear provider filters or expand the date window to inspect stored observations."
            action={
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSelectedProviders([]);
                  setRangePreset("30d");
                  setCustomFrom("");
                  setCustomTo("");
                }}
              >
                Reset filters
              </Button>
            }
          />
          {combinedHistory ? (
            <FailedChecksDisclosure checks={filteredChecks} />
          ) : null}
        </div>
      ) : (
        <div className="space-y-6">
          <HistoricalPriceChart
            observations={filteredObservations}
            checks={filteredChecks}
            originalTotal={activeBooking?.original_total ?? null}
            currency={
              activeBooking?.currency ??
              filteredObservations[0]?.price.currency ??
              "INR"
            }
            hotelName={activeBooking?.hotel_name}
            gapThresholdHours={combinedHistory?.gap_threshold_hours ?? 12}
            rangeKey={`${selectedBookingId}-${rangePreset}-${customFrom}-${customTo}-${selectedProviders.join(",")}`}
          />

          <ObservationLogTable observations={filteredObservations} />

          {combinedHistory ? (
            <FailedChecksDisclosure checks={filteredChecks} />
          ) : null}

          {combinedHistory?.next_cursor ? (
            <div className="flex flex-col items-center gap-2 pt-2">
              {cursorError ? (
                <p className="text-xs text-[var(--sd-error-fg)]">{cursorError}</p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                loading={loadingOlder}
                disabled={loadingOlder}
                onClick={() => void handleLoadOlder()}
              >
                Load older observations
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
