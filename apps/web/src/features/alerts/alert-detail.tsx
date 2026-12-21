"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  MailOpen,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type {
  Alert,
  AlertListQuery,
  AlertListResponse,
  NotificationDeliveryStatus,
} from "@staydrop/contracts/alert.schema";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type { ClickoutRequest, ClickoutResponse } from "@staydrop/contracts/clickout.schema";
import {
  executeMarkAlertRead,
  getAlertDetail,
  listAlerts,
  markAlertRead,
  useAlertDetail,
} from "@staydrop/api-client/alerts";
import {
  assertSafeHttpsRedirectUrl,
  createOfferClickout,
  useOfferClickout,
} from "@staydrop/api-client/offers";
import { formatMoney } from "@staydrop/i18n/currency-format";
import {
  formatDateRange,
  formatRelativeTime,
  formatScheduleTimeIST,
} from "@staydrop/i18n/date-format";
import {
  deriveFreshnessState,
  FreshnessIndicator,
} from "@/features/comparison/freshness-indicator";
import { Button, buttonVariants } from "@staydrop/ui/button";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { Price } from "@staydrop/ui/price-display";
import {
  Badge,
  PostBookingClassBadge,
  PreviewBadge,
  type BadgeTone,
} from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";

const DELIVERY_STATUS_META: Record<
  NotificationDeliveryStatus,
  { tone: BadgeTone; label: string; icon: React.ReactNode }
> = {
  Sending: {
    tone: "teal",
    label: "Sending",
    icon: <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Sent: {
    tone: "teal",
    label: "Sent",
    icon: <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Delivered: {
    tone: "verified",
    label: "Delivered",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Failed: {
    tone: "error",
    label: "Failed",
    icon: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function DeliveryStatusBadge({ status }: { status: NotificationDeliveryStatus }) {
  const meta = DELIVERY_STATUS_META[status];
  return (
    <Badge tone={meta.tone} icon={meta.icon}>
      {meta.label}
    </Badge>
  );
}

export interface AlertDetailPanelProps {
  alert: Alert;
  readPending?: boolean;
  readError?: string | null;
  onMarkRead?: (alertId: string) => void;
  clickoutFn?: (
    request: ClickoutRequest,
    signal?: AbortSignal,
  ) => Promise<ClickoutResponse>;
  onBackToList?: () => void;
  backHref?: string;
  className?: string;
}

export function AlertDetailPanel({
  alert,
  readPending = false,
  readError = null,
  onMarkRead,
  clickoutFn = createOfferClickout,
  onBackToList,
  backHref,
  className,
}: AlertDetailPanelProps) {
  const [directLinkError, setDirectLinkError] = useState<string | null>(null);
  const {
    status: clickoutStatus,
    errorMessage: clickoutError,
    triggerClickout,
    retry: retryClickout,
  } = useOfferClickout(clickoutFn);

  const freshness = deriveFreshnessState({
    observedAt: alert.observed_at,
    expiresAt: alert.expires_at ?? null,
    availability: alert.availability ?? "available",
  });

  const isUnread = alert.read_at === null;
  const costsUnknown =
    alert.savings.estimated_net === null ||
    alert.savings.known_switch_costs === null;
  const isVerifiedDrop = alert.post_booking_class === "EXACT_MATCH";
  const canOpenProvider =
    Boolean(alert.deep_link_available) &&
    freshness !== "Unavailable" &&
    (Boolean(alert.offer_id) || Boolean(alert.authorised_provider_url));

  async function handleOpenProvider() {
    setDirectLinkError(null);
    if (alert.offer_id) {
      await triggerClickout(alert.offer_id, alert.booking_id);
      return;
    }
    if (alert.authorised_provider_url) {
      try {
        const safeUrl = assertSafeHttpsRedirectUrl(alert.authorised_provider_url);
        if (typeof window !== "undefined" && typeof window.open === "function") {
          window.open(safeUrl, "_blank", "noopener,noreferrer");
        }
      } catch (err) {
        setDirectLinkError(
          err instanceof Error ? err.message : "Invalid provider redirect link.",
        );
      }
    }
  }

  return (
    <article
      aria-label={`Alert detail for ${alert.hotel_name}`}
      className={cn(
        "space-y-5 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]",
        className,
      )}
    >
      {onBackToList ? (
        <Button type="button" variant="ghost" size="sm" onClick={onBackToList}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to alerts
        </Button>
      ) : backHref ? (
        <Link href={backHref} className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to alerts
        </Link>
      ) : null}

      <div className="space-y-2 border-b border-[var(--sd-border)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={isUnread ? "teal" : "neutral"}
              icon={<MailOpen className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {isUnread ? "Unread" : "Read"}
            </Badge>
            <PostBookingClassBadge classification={alert.post_booking_class} />
            {alert.is_preview ? <PreviewBadge isPreview /> : null}
          </div>

          {isUnread && onMarkRead ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={readPending}
              disabled={readPending}
              onClick={() => onMarkRead(alert.alert_id)}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Mark as read
            </Button>
          ) : null}
        </div>

        <h2 className="font-serif text-2xl font-normal text-[var(--sd-ink)]">
          {alert.hotel_name}
        </h2>
        <p className="text-xs text-[var(--sd-muted)]">
          <span className="font-mono tabular-nums">
            {formatDateRange(alert.check_in, alert.check_out)}
          </span>{" "}
          · Source: <span className="font-medium text-[var(--sd-ink)]">{alert.provider}</span>{" "}
          · Observed {formatScheduleTimeIST(alert.observed_at)} (
          {formatRelativeTime(alert.observed_at)})
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <FreshnessIndicator
            observedAt={alert.observed_at}
            expiresAt={alert.expires_at ?? null}
            availability={alert.availability ?? "available"}
          />
          {alert.availability ? (
            <Badge tone={alert.availability === "unavailable" ? "error" : "neutral"}>
              Availability: {alert.availability}
            </Badge>
          ) : null}
        </div>
      </div>

      {readError ? (
        <ErrorState
          title="Could not update read state"
          message={readError}
          onRetry={onMarkRead ? () => onMarkRead(alert.alert_id) : undefined}
        />
      ) : null}

      {freshness !== "Fresh" ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] p-3 text-xs text-[var(--sd-warning-fg)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            {freshness === "Unavailable"
              ? "This alert's recorded offer is now marked unavailable. Verify live inventory on the provider site or wait for the next scheduled check."
              : "This quote is now stale or unconfirmed. Verify live availability and total payable with the provider before taking action."}
          </p>
        </div>
      ) : null}

      {!isVerifiedDrop ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] p-3 text-xs text-[var(--sd-warning-fg)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Not classified as Exact Match: rate conditions differ from your confirmed
            reservation.
          </p>
        </div>
      ) : null}

      {/* Savings Breakdown */}
      <div className="space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-xs text-[var(--sd-muted)]">
              Original reservation total
            </span>
            <Price
              total={alert.savings.original_total}
              currency={alert.savings.currency}
              size="md"
            />
          </div>
          <div>
            <span className="block text-xs text-[var(--sd-muted)]">
              Observed alternative total
            </span>
            <Price
              total={alert.savings.alternative_total}
              currency={alert.savings.currency}
              size="md"
            />
          </div>
        </div>

        <div className="space-y-1.5 border-t border-[var(--sd-border)] pt-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[var(--sd-ink)]">Gross potential savings</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--sd-terracotta-ink)]">
              {formatMoney(alert.savings.gross, alert.savings.currency)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[var(--sd-ink)]">Estimated net savings</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--sd-ink)]">
              {costsUnknown || alert.savings.estimated_net === null
                ? "Cannot be calculated yet"
                : formatMoney(alert.savings.estimated_net, alert.savings.currency)}
            </span>
          </div>
          {costsUnknown ? (
            <p className="pt-1 text-[var(--sd-warning-fg)]">
              {alert.savings.unknown_cost_reason ??
                "Cancellation or switching costs cannot be calculated yet and are never assumed to be zero."}
            </p>
          ) : null}
        </div>
      </div>

      {/* Condition differences */}
      {alert.condition_differences && alert.condition_differences.length > 0 ? (
        <div className="space-y-1.5 text-xs">
          <h3 className="font-semibold text-[var(--sd-ink)]">
            Condition notes & differences
          </h3>
          <ul className="list-disc space-y-1 pl-4 text-[var(--sd-muted)]">
            {alert.condition_differences.map((diff, i) => (
              <li key={i}>{diff}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Delivery Channels */}
      {alert.delivery_records && alert.delivery_records.length > 0 ? (
        <div className="space-y-2 border-t border-[var(--sd-border)] pt-3 text-xs">
          <h3 className="font-semibold text-[var(--sd-ink)]">Notification delivery</h3>
          <ul className="space-y-2">
            {alert.delivery_records.map((rec) => (
              <li
                key={rec.delivery_id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-paper)] px-3 py-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium capitalize text-[var(--sd-ink)]">
                      {rec.channel}
                    </span>
                    <DeliveryStatusBadge status={rec.status} />
                  </div>
                  {rec.failure_reason ? (
                    <p className="text-[var(--sd-error-fg)]">{rec.failure_reason}</p>
                  ) : null}
                </div>
                <span className="font-mono tabular-nums text-[var(--sd-muted)]">
                  {formatScheduleTimeIST(rec.updated_at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Non-reservation caveat */}
      <div className="flex items-start gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-sage)] px-3.5 py-3 text-xs text-[var(--sd-ink)]">
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]"
          aria-hidden="true"
        />
        <p>
          This price is not reserved or held by StayDrop. Rates and availability can
          change before you reach the provider checkout, and you decide independently
          whether to rebook or keep your stay.
        </p>
      </div>

      {/* Actions */}
      <div className="space-y-2.5 border-t border-[var(--sd-border)] pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {canOpenProvider ? (
            <Button
              type="button"
              variant="primary"
              loading={clickoutStatus === "pending"}
              disabled={clickoutStatus === "pending"}
              onClick={() => void handleOpenProvider()}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Open provider offer
            </Button>
          ) : (
            <span className="text-xs text-[var(--sd-muted)]">
              Authorised provider link is currently unavailable for this observation.
            </span>
          )}

          <Link
            href={`/bookings/${encodeURIComponent(alert.booking_id)}`}
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            View reservation
          </Link>
        </div>

        {clickoutStatus === "failed" && clickoutError ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sd-error-fg)]">
            <span>{clickoutError}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void retryClickout()}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry provider link
            </Button>
          </div>
        ) : null}

        {directLinkError ? (
          <p className="text-xs text-[var(--sd-error-fg)]">{directLinkError}</p>
        ) : null}
      </div>
    </article>
  );
}

export interface AlertDetailRouteAdapters {
  getAlertDetail?: (
    alertId: string,
    signal?: AbortSignal,
  ) => Promise<ResourceState<Alert>>;
  listAlerts?: (
    query?: AlertListQuery | AbortSignal,
    signal?: AbortSignal,
  ) => Promise<AlertListResponse>;
  markAlertRead?: (alertId: string) => Promise<Alert>;
  createOfferClickout?: (
    request: ClickoutRequest,
    signal?: AbortSignal,
  ) => Promise<ClickoutResponse>;
}

export function AlertDetailRouteWorkspace({
  alertId,
  adapters,
}: {
  alertId: string;
  adapters?: AlertDetailRouteAdapters;
}) {
  const [fallbackAlert, setFallbackAlert] = useState<Alert | null>(null);
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const [fallbackError, setFallbackError] = useState<string | null>(null);
  const [readOverride, setReadOverride] = useState<string | null>(null);
  const [readPending, setReadPending] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const autoMarkedRef = useRef<string | null>(null);

  const detailState = useAlertDetail(
    alertId,
    adapters?.getAlertDetail ?? getAlertDetail,
  );

  // Derive from GET /api/v1/alerts when single-alert detail is BACKEND CONTRACT PENDING (unavailable)
  useEffect(() => {
    if (detailState.status !== "unavailable") return;
    const controller = new AbortController();
    setFallbackLoading(true);
    setFallbackError(null);

    const fetcher = adapters?.listAlerts ?? listAlerts;
    fetcher({ page_size: 50 }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        const match = res.alerts.find((a) => a.alert_id === alertId) ?? null;
        setFallbackAlert(match);
        setFallbackLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setFallbackError(
          err instanceof Error ? err.message : "Could not look up alert detail.",
        );
        setFallbackLoading(false);
      });

    return () => controller.abort();
  }, [alertId, detailState.status, adapters?.listAlerts]);

  const resolvedAlert: Alert | null =
    detailState.status === "success"
      ? detailState.data
      : fallbackAlert;

  const alertWithReadState: Alert | null = useMemo(
    () =>
      resolvedAlert
        ? {
            ...resolvedAlert,
            read_at: readOverride ?? resolvedAlert.read_at,
          }
        : null,
    [resolvedAlert, readOverride],
  );

  const handleMarkRead = useCallback(
    async (id: string) => {
      setReadPending(true);
      setReadError(null);
      const res = await executeMarkAlertRead(
        id,
        adapters?.markAlertRead ?? markAlertRead,
      );
      setReadPending(false);
      if (res.status === "success") {
        setReadOverride(res.data.read_at ?? new Date().toISOString());
      } else {
        setReadError(res.message);
      }
    },
    [adapters?.markAlertRead],
  );

  // Auto-mark unread alert on open cleanly once
  useEffect(() => {
    if (
      alertWithReadState &&
      alertWithReadState.read_at === null &&
      autoMarkedRef.current !== alertWithReadState.alert_id
    ) {
      autoMarkedRef.current = alertWithReadState.alert_id;
      void handleMarkRead(alertWithReadState.alert_id);
    }
  }, [alertWithReadState, handleMarkRead]);

  if (detailState.status === "loading" || fallbackLoading) {
    return (
      <div aria-busy="true" className="h-72 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
    );
  }

  if (detailState.status === "error") {
    return <ErrorState title="Unable to load alert" message={detailState.error.message} />;
  }

  if (fallbackError) {
    return <ErrorState title="Unable to load alert" message={fallbackError} />;
  }

  if (!alertWithReadState) {
    return (
      <EmptyState
        title="Alert not found"
        description="This alert may have been removed or superseded."
        action={
          <Link href="/alerts" className={buttonVariants({ variant: "primary" })}>
            Return to alerts
          </Link>
        }
      />
    );
  }

  return (
    <AlertDetailPanel
      alert={alertWithReadState}
      readPending={readPending}
      readError={readError}
      onMarkRead={(id) => void handleMarkRead(id)}
      clickoutFn={adapters?.createOfferClickout ?? createOfferClickout}
      backHref="/alerts"
    />
  );
}
