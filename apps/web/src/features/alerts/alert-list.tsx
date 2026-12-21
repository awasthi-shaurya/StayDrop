"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, Mail, MailOpen } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type {
  Alert,
  AlertListQuery,
  AlertListResponse,
  NotificationDeliveryRecord,
} from "@staydrop/contracts/alert.schema";
import type { ClickoutRequest, ClickoutResponse } from "@staydrop/contracts/clickout.schema";
import type { PostBookingClass } from "@staydrop/contracts/comparison.schema";
import {
  deduplicateAlerts,
  executeMarkAlertRead,
  listAlerts,
  markAlertRead,
  notifyAlertsUpdated,
  useAlertsQuery,
} from "@staydrop/api-client/alerts";
import { createOfferClickout } from "@staydrop/api-client/offers";
import { formatMoney } from "@staydrop/i18n/currency-format";
import {
  formatDateRange,
  formatRelativeTime,
  formatScheduleTimeIST,
} from "@staydrop/i18n/date-format";
import { Tabs } from "@staydrop/ui/accessible-table";
import { Button, buttonVariants, useReducedMotionTransition } from "@staydrop/ui/button";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { Checkbox, FormField, Select } from "@staydrop/ui/form-field";
import { Badge, PostBookingClassBadge, PreviewBadge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";
import { AlertDetailPanel, DeliveryStatusBadge } from "./alert-detail";

const CLASSIFICATION_FILTER_OPTIONS = [
  { value: "all", label: "All classifications" },
  { value: "EXACT_MATCH", label: "Exact Match only" },
  { value: "COMPARABLE_ALTERNATIVE", label: "Comparable Alternative" },
  { value: "NOT_COMPARABLE", label: "Not Comparable" },
];

export interface AlertCentreAdapters {
  listAlerts?: (
    query: AlertListQuery,
    signal?: AbortSignal,
  ) => Promise<AlertListResponse>;
  markAlertRead?: (alertId: string) => Promise<Alert>;
  createOfferClickout?: (
    request: ClickoutRequest,
    signal?: AbortSignal,
  ) => Promise<ClickoutResponse>;
}

export function AlertCentreWorkspace({
  adapters,
  pageSize = 20,
}: {
  adapters?: AlertCentreAdapters;
  pageSize?: number;
}) {
  const [activeView, setActiveView] = useState<"alerts" | "activity">("alerts");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [bookingFilter, setBookingFilter] = useState("all");
  const [classFilter, setClassFilter] = useState<PostBookingClass | "all">("all");
  const [page, setPage] = useState(1);
  const [retryNonce, setRetryNonce] = useState(0);

  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [readMap, setReadMap] = useState<Record<string, string>>({});
  const [pendingReadIds, setPendingReadIds] = useState<Set<string>>(() => new Set());
  const [readError, setReadError] = useState<string | null>(null);

  // Track alert IDs seen on initial load so ONLY genuinely new post-load arrivals animate in
  const initialLoadedRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const [newArrivalIds, setNewArrivalIds] = useState<Set<string>>(() => new Set());
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const prefersReducedMotion = Boolean(useReducedMotion());
  const { transition: arrivalTransition } = useReducedMotionTransition(
    "normal",
    "enter",
  );
  const { transition: rowTransition } = useReducedMotionTransition(
    "micro",
    "enter",
  );

  const queryFetcher = useCallback(
    (q: AlertListQuery, signal?: AbortSignal) => {
      void retryNonce;
      return (adapters?.listAlerts ?? listAlerts)(q, signal);
    },
    [adapters?.listAlerts, retryNonce],
  );

  const state = useAlertsQuery(
    {
      unread_only: unreadOnly,
      booking_id: bookingFilter,
      post_booking_class: classFilter,
      page,
      page_size: pageSize,
    },
    queryFetcher,
  );

  const rawAlerts = useMemo(() => {
    if (state.status !== "success") return [];
    return deduplicateAlerts(state.data.alerts).map((a) => ({
      ...a,
      read_at: readMap[a.alert_id] ?? a.read_at,
    }));
  }, [state, readMap]);

  // Detect newly arrived alerts after initial load
  useEffect(() => {
    if (state.status !== "success") return;
    if (!initialLoadedRef.current) {
      initialLoadedRef.current = true;
      seenIdsRef.current = new Set(rawAlerts.map((a) => a.alert_id));
      return;
    }

    const newlyAdded = rawAlerts.filter((a) => !seenIdsRef.current.has(a.alert_id));
    if (newlyAdded.length > 0) {
      for (const item of newlyAdded) {
        seenIdsRef.current.add(item.alert_id);
      }
      setNewArrivalIds(new Set(newlyAdded.map((a) => a.alert_id)));
      setLiveAnnouncement(
        `${newlyAdded.length} new verified price ${newlyAdded.length === 1 ? "alert" : "alerts"} arrived.`,
      );
    }
  }, [rawAlerts, state.status]);

  // Auto-select first alert on desktop when none selected
  useEffect(() => {
    if (rawAlerts.length > 0 && (!selectedAlertId || !rawAlerts.some((a) => a.alert_id === selectedAlertId))) {
      setSelectedAlertId(rawAlerts[0]!.alert_id);
    }
  }, [rawAlerts, selectedAlertId]);

  const bookingOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of rawAlerts) {
      if (!map.has(a.booking_id)) {
        map.set(a.booking_id, a.hotel_name);
      }
    }
    return [
      { value: "all", label: "All reservations" },
      ...Array.from(map.entries()).map(([id, name]) => ({
        value: id,
        label: name,
      })),
    ];
  }, [rawAlerts]);

  const deliveryActivities = useMemo(() => {
    const rows: Array<{
      alert: Alert;
      record: NotificationDeliveryRecord;
    }> = [];
    for (const alert of rawAlerts) {
      for (const rec of alert.delivery_records ?? []) {
        rows.push({ alert, record: rec });
      }
    }
    return rows.sort(
      (a, b) =>
        new Date(b.record.updated_at).getTime() -
        new Date(a.record.updated_at).getTime(),
    );
  }, [rawAlerts]);

  const selectedAlert =
    rawAlerts.find((a) => a.alert_id === selectedAlertId) ?? null;

  const isFiltered =
    unreadOnly || bookingFilter !== "all" || classFilter !== "all";

  const handleMarkRead = useCallback(
    async (alertId: string) => {
      if (pendingReadIds.has(alertId)) return;
      setPendingReadIds((prev) => new Set(prev).add(alertId));
      setReadError(null);

      const res = await executeMarkAlertRead(
        alertId,
        adapters?.markAlertRead ?? markAlertRead,
      );

      setPendingReadIds((prev) => {
        const next = new Set(prev);
        next.delete(alertId);
        return next;
      });

      if (res.status === "success") {
        const nextTimestamp = res.data.read_at ?? new Date().toISOString();
        setReadMap((prev) => {
          const nextMap = { ...prev, [alertId]: nextTimestamp };
          if (state.status === "success") {
            const nextUnreadCount = rawAlerts.filter(
              (item) => (nextMap[item.alert_id] ?? item.read_at) === null,
            ).length;
            notifyAlertsUpdated(nextUnreadCount);
          }
          return nextMap;
        });
      } else {
        setReadError(res.message);
      }
    },
    [adapters?.markAlertRead, pendingReadIds, rawAlerts, state.status],
  );

  function handleSelectAlert(alert: Alert) {
    setSelectedAlertId(alert.alert_id);
    setMobileDetailOpen(true);
    setReadError(null);
    if (alert.read_at === null) {
      void handleMarkRead(alert.alert_id);
    }
  }

  const totalCount = state.status === "success" ? (state.data.total ?? rawAlerts.length) : 0;
  const pageSizeApplied = state.status === "success" ? (state.data.page_size ?? pageSize) : pageSize;

  return (
    <div className="space-y-6 pb-8">
      {/* Live region for newly arrived alerts — never steals focus */}
      <div aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {state.isPreview ? <PreviewBadge isPreview /> : null}
          {state.status === "success" ? (
            <Badge tone="teal">
              {rawAlerts.filter((a) => a.read_at === null).length} unread
            </Badge>
          ) : null}
        </div>
      </div>

      <Tabs
        ariaLabel="Alerts and notification activity views"
        value={activeView}
        onValueChange={(next) => {
          if (next === "alerts" || next === "activity") {
            setActiveView(next);
          }
        }}
        items={[
          {
            value: "alerts",
            label: "Price alerts",
            content: (
              <div className="space-y-5">
                {/* Filter Toolbar */}
                <div className="flex flex-col gap-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:max-w-xl">
                    <FormField id="alerts-booking-filter" label="Reservation">
                      {({ id }) => (
                        <Select
                          id={id}
                          value={bookingFilter}
                          onValueChange={(val) => {
                            setBookingFilter(val);
                            setPage(1);
                          }}
                          options={bookingOptions}
                        />
                      )}
                    </FormField>

                    <FormField id="alerts-class-filter" label="Classification">
                      {({ id }) => (
                        <Select
                          id={id}
                          value={classFilter}
                          onValueChange={(val) => {
                            setClassFilter(val as PostBookingClass | "all");
                            setPage(1);
                          }}
                          options={CLASSIFICATION_FILTER_OPTIONS}
                        />
                      )}
                    </FormField>
                  </div>

                  <Checkbox
                    id="alerts-unread-only"
                    checked={unreadOnly}
                    onCheckedChange={(checked) => {
                      setUnreadOnly(checked);
                      setPage(1);
                    }}
                    label="Unread alerts only"
                  />
                </div>

                {state.status === "loading" ? (
                  <div aria-busy="true" aria-label="Loading alerts" className="space-y-3">
                    <div className="h-24 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
                    <div className="h-24 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
                  </div>
                ) : state.status === "unavailable" || state.status === "error" ? (
                  <ErrorState
                    title="Unable to load price alerts"
                    message={
                      state.status === "error" ? state.error.message : state.reason
                    }
                    onRetry={() => setRetryNonce((n) => n + 1)}
                  />
                ) : state.status === "empty" || rawAlerts.length === 0 ? (
                  <EmptyState
                    icon={<Bell className="h-4 w-4" aria-hidden="true" />}
                    title={
                      isFiltered
                        ? "No alerts match your current filters"
                        : "No verified price-drop alerts yet"
                    }
                    description={
                      isFiltered
                        ? "Clear your filters to inspect all price alerts."
                        : "Alerts trigger only when an authorised India check observes an available, fresh Exact Match lower than your confirmed reservation total. Comparable Alternatives never trigger verified price-drop alerts."
                    }
                    action={
                      <div className="flex flex-wrap gap-2.5">
                        {isFiltered ? (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                              setUnreadOnly(false);
                              setBookingFilter("all");
                              setClassFilter("all");
                              setPage(1);
                            }}
                          >
                            Reset filters
                          </Button>
                        ) : null}
                        <Link
                          href="/bookings"
                          className={buttonVariants({ variant: "outline" })}
                        >
                          Inspect my bookings
                        </Link>
                      </div>
                    }
                  />
                ) : (
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start">
                    {/* List Column (hidden on mobile only when viewing full-screen detail) */}
                    <div className={cn("space-y-4", mobileDetailOpen && "hidden lg:block")}>
                      <ul className="space-y-3" aria-label="Price alerts list">
                        {rawAlerts.map((alert) => {
                          const isUnread = alert.read_at === null;
                          const isSelected = selectedAlertId === alert.alert_id;
                          const isNewArrival = newArrivalIds.has(alert.alert_id);

                          return (
                            <motion.li
                              key={alert.alert_id}
                              initial={
                                isNewArrival && !prefersReducedMotion
                                  ? { opacity: 0, x: 10 }
                                  : false
                              }
                              animate={{ opacity: 1, x: 0 }}
                              transition={
                                isNewArrival ? arrivalTransition : rowTransition
                              }
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectAlert(alert)}
                                aria-current={isSelected ? "true" : undefined}
                                className={cn(
                                  "w-full rounded-[var(--sd-radius-lg)] border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]",
                                  isUnread
                                    ? "border-l-4 border-l-[var(--sd-teal)] border-[var(--sd-border)] bg-[var(--sd-surface)]"
                                    : "border-[var(--sd-border)] bg-[var(--sd-paper)]",
                                  isSelected && "ring-2 ring-[var(--sd-teal)]",
                                )}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                      tone={isUnread ? "teal" : "neutral"}
                                      icon={
                                        isUnread ? (
                                          <Mail className="h-3 w-3" aria-hidden="true" />
                                        ) : (
                                          <Check className="h-3 w-3" aria-hidden="true" />
                                        )
                                      }
                                    >
                                      {isUnread ? "Unread" : "Read"}
                                    </Badge>
                                    <PostBookingClassBadge
                                      classification={alert.post_booking_class}
                                    />
                                  </div>
                                  <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
                                    {formatRelativeTime(alert.observed_at)}
                                  </span>
                                </div>

                                <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-3">
                                  <div>
                                    <h3
                                      className={cn(
                                        "font-serif text-lg text-[var(--sd-ink)]",
                                        isUnread ? "font-semibold" : "font-normal",
                                      )}
                                    >
                                      {alert.hotel_name}
                                    </h3>
                                    <p className="text-xs text-[var(--sd-muted)]">
                                      <span className="font-mono tabular-nums">
                                        {formatDateRange(alert.check_in, alert.check_out)}
                                      </span>{" "}
                                      · {alert.provider}
                                    </p>
                                  </div>

                                  <div className="text-right">
                                    <span className="block font-mono text-sm font-semibold tabular-nums text-[var(--sd-terracotta-ink)]">
                                      Gross{" "}
                                      {formatMoney(
                                        alert.savings.gross,
                                        alert.savings.currency,
                                      )}
                                    </span>
                                    <span className="block font-mono text-xs tabular-nums text-[var(--sd-muted)]">
                                      {formatMoney(
                                        alert.savings.original_total,
                                        alert.savings.currency,
                                      )}{" "}
                                      →{" "}
                                      {formatMoney(
                                        alert.savings.alternative_total,
                                        alert.savings.currency,
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            </motion.li>
                          );
                        })}
                      </ul>

                      {totalCount > pageSizeApplied ? (
                        <nav
                          aria-label="Alerts pagination"
                          className="flex items-center justify-between border-t border-[var(--sd-border)] pt-3 text-xs"
                        >
                          <span className="font-mono tabular-nums text-[var(--sd-muted)]">
                            Page {page} of {Math.ceil(totalCount / pageSizeApplied)}
                          </span>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={page <= 1}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                            >
                              Previous
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={page >= Math.ceil(totalCount / pageSizeApplied)}
                              onClick={() => setPage((p) => p + 1)}
                            >
                              Next
                            </Button>
                          </div>
                        </nav>
                      ) : null}
                    </div>

                    {/* Detail Column (side panel on desktop, full-screen with Back on mobile) */}
                    {selectedAlert ? (
                      <div
                        className={cn(
                          "lg:sticky lg:top-6",
                          mobileDetailOpen ? "block" : "hidden lg:block",
                        )}
                      >
                        <AlertDetailPanel
                          alert={selectedAlert}
                          readPending={pendingReadIds.has(selectedAlert.alert_id)}
                          readError={readError}
                          onMarkRead={(id) => void handleMarkRead(id)}
                          clickoutFn={
                            adapters?.createOfferClickout ?? createOfferClickout
                          }
                          onBackToList={
                            mobileDetailOpen
                              ? () => setMobileDetailOpen(false)
                              : undefined
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            ),
          },
          {
            value: "activity",
            label: "Notification activity",
            content: (
              <div className="space-y-4">
                {state.status === "loading" ? (
                  <div className="h-36 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
                ) : deliveryActivities.length === 0 ? (
                  <EmptyState
                    icon={<MailOpen className="h-4 w-4" aria-hidden="true" />}
                    title="No notification delivery records available"
                    description="Per-channel delivery logs (email or WhatsApp Sending, Sent, Delivered, and Failed statuses) appear here when alerts trigger."
                  />
                ) : (
                  <ul
                    aria-label="Channel delivery activity"
                    className="divide-y divide-[var(--sd-border)] rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]"
                  >
                    {deliveryActivities.map(({ alert, record }) => (
                      <li
                        key={record.delivery_id}
                        className="flex flex-wrap items-start justify-between gap-3 p-4 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[var(--sd-ink)]">
                              {alert.hotel_name}
                            </span>
                            <Badge tone="neutral" className="capitalize">
                              {record.channel}
                            </Badge>
                            <DeliveryStatusBadge status={record.status} />
                          </div>
                          <p className="text-[var(--sd-muted)]">
                            Provider: {alert.provider} ·{" "}
                            <Link
                              href={`/alerts/${encodeURIComponent(alert.alert_id)}`}
                              className="text-[var(--sd-teal)] hover:underline"
                            >
                              Open alert detail
                            </Link>
                          </p>
                          {record.failure_reason ? (
                            <p className="text-[var(--sd-error-fg)]">
                              Delivery failure: {record.failure_reason}
                            </p>
                          ) : null}
                        </div>
                        <span className="font-mono tabular-nums text-[var(--sd-muted)]">
                          {formatScheduleTimeIST(record.updated_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
