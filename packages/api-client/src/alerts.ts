"use client";

import { useEffect, useState } from "react";
import type {
  Alert,
  AlertListQuery,
  AlertListResponse,
} from "@staydrop/contracts/alert.schema";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  AssistantMessageRequest,
  AssistantMessageResponse,
  AssistantSessionResponse,
} from "@staydrop/contracts/assistant.schema";
import type {
  NotificationPreferences,
  UpdateNotificationPreferencesInput,
} from "@staydrop/contracts/notification.schema";
import { apiRequest, mapErrorToResourceState } from "./client";
import { toApiError } from "./errors";

export const ALERTS_UPDATED_EVENT = "staydrop:alerts-updated";

export function notifyAlertsUpdated(unreadCount?: number): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(ALERTS_UPDATED_EVENT, { detail: { unreadCount } }),
    );
  }
}

/**
 * Ensures repeated unchanged alerts (same dedup_key or alert_id) are never shown twice.
 */
export function deduplicateAlerts(alerts: Alert[]): Alert[] {
  const seen = new Set<string>();
  const unique: Alert[] = [];
  for (const alert of alerts) {
    const key = alert.dedup_key ?? alert.alert_id;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(alert);
  }
  return unique;
}

export async function listAlerts(
  queryOrSignal?: AlertListQuery | AbortSignal,
  maybeSignal?: AbortSignal,
): Promise<AlertListResponse> {
  const isAbort =
    queryOrSignal !== undefined &&
    typeof (queryOrSignal as AbortSignal).aborted === "boolean";
  const query = isAbort ? undefined : (queryOrSignal as AlertListQuery | undefined);
  const signal = isAbort ? (queryOrSignal as AbortSignal) : maybeSignal;

  const params = new URLSearchParams();
  if (query?.unread_only) params.set("unread_only", "true");
  if (query?.booking_id && query.booking_id !== "all") {
    params.set("booking_id", query.booking_id);
  }
  if (query?.post_booking_class && query.post_booking_class !== "all") {
    params.set("post_booking_class", query.post_booking_class);
  }
  if (typeof query?.page === "number") params.set("page", String(query.page));
  if (typeof query?.page_size === "number") {
    params.set("page_size", String(query.page_size));
  }
  const qs = params.toString();

  const res = await apiRequest<AlertListResponse>(`/alerts${qs ? `?${qs}` : ""}`, {
    signal,
  });
  return {
    ...res,
    alerts: deduplicateAlerts(res.alerts),
  };
}

export async function markAlertRead(
  alertId: string,
  signal?: AbortSignal,
): Promise<Alert> {
  const updated = await apiRequest<Alert>(
    `/alerts/${encodeURIComponent(alertId)}/read`,
    {
      method: "POST",
      signal,
    },
  );
  notifyAlertsUpdated();
  return updated;
}

export type AlertReadMutationResult =
  | { status: "success"; data: Alert }
  | { status: "error"; message: string; retryable: boolean };

export async function executeMarkAlertRead(
  alertId: string,
  markFn: (id: string) => Promise<Alert> = markAlertRead,
): Promise<AlertReadMutationResult> {
  try {
    const data = await markFn(alertId);
    notifyAlertsUpdated();
    return { status: "success", data };
  } catch (err) {
    const apiErr = toApiError(err);
    return {
      status: "error",
      message: apiErr.message,
      retryable: apiErr.retryable,
    };
  }
}

/**
 * BACKEND CONTRACT PENDING: SRD v4.0 §13 lists GET /api/v1/alerts and POST /alerts/{id}/read
 * but omits a dedicated GET /api/v1/alerts/{id} route. Surfaces `unavailable` on 404/501.
 */
export async function getAlertDetail(
  alertId: string,
  signal?: AbortSignal,
): Promise<ResourceState<Alert>> {
  try {
    const alert = await apiRequest<Alert>(`/alerts/${encodeURIComponent(alertId)}`, {
      signal,
    });
    return { status: "success", data: alert, isPreview: Boolean(alert.is_preview) };
  } catch (err) {
    return mapErrorToResourceState<Alert>(err, { contractPending: true });
  }
}

/**
 * BACKEND CONTRACT PENDING: SRD v4.0 defines PATCH /api/v1/notification-preferences
 * for mutations; GET /api/v1/notification-preferences returns `unavailable` if not enabled.
 */
export async function getNotificationPreferences(
  signal?: AbortSignal,
): Promise<ResourceState<NotificationPreferences>> {
  try {
    const prefs = await apiRequest<NotificationPreferences>(
      "/notification-preferences",
      { signal },
    );
    return { status: "success", data: prefs, isPreview: Boolean(prefs.is_preview) };
  } catch (err) {
    return mapErrorToResourceState<NotificationPreferences>(err, {
      contractPending: true,
    });
  }
}

export async function updateNotificationPreferences(
  input: UpdateNotificationPreferencesInput,
  signal?: AbortSignal,
): Promise<NotificationPreferences> {
  return apiRequest<NotificationPreferences>("/notification-preferences", {
    method: "PATCH",
    body: input,
    signal,
  });
}

/**
 * BACKEND CONTRACT PENDING: Assistant session creation is P1 and stays hidden unless enabled.
 */
export async function createAssistantSession(
  signal?: AbortSignal,
): Promise<ResourceState<AssistantSessionResponse>> {
  try {
    const session = await apiRequest<AssistantSessionResponse>(
      "/assistant/sessions",
      { method: "POST", signal },
    );
    return { status: "success", data: session, isPreview: false };
  } catch (err) {
    return mapErrorToResourceState<AssistantSessionResponse>(err, {
      contractPending: true,
    });
  }
}

export async function sendAssistantMessage(
  sessionId: string,
  payload: AssistantMessageRequest,
  signal?: AbortSignal,
): Promise<AssistantMessageResponse> {
  return apiRequest<AssistantMessageResponse>(
    `/assistant/sessions/${encodeURIComponent(sessionId)}/messages`,
    { method: "POST", body: payload, signal },
  );
}

export function useAlerts(
  fetcher: (signal?: AbortSignal) => Promise<AlertListResponse> = listAlerts,
): ResourceState<AlertListResponse> {
  const [state, setState] = useState<ResourceState<AlertListResponse>>({
    status: "loading",
    isPreview: false,
  });
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ unreadCount?: number }>).detail;
      if (typeof detail?.unreadCount === "number") {
        const nextCount = detail.unreadCount;
        setState((prev) =>
          prev.status === "success"
            ? {
                ...prev,
                data: {
                  ...prev.data,
                  unread_count: nextCount,
                },
              }
            : prev,
        );
      } else {
        setRefreshTick((t) => t + 1);
      }
    };
    window.addEventListener(ALERTS_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(ALERTS_UPDATED_EVENT, onUpdated);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    if (refreshTick === 0) {
      setState({ status: "loading", isPreview: false });
    }

    fetcher(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        const deduped = deduplicateAlerts(res.alerts);
        const isPreview = Boolean(res.is_preview);
        if (deduped.length === 0) {
          setState({ status: "empty", isPreview, reason: "No verified price alerts yet." });
          return;
        }
        setState({
          status: "success",
          data: { ...res, alerts: deduped },
          isPreview,
        });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<AlertListResponse>(err));
        }
      });

    return () => controller.abort();
  }, [fetcher, refreshTick]);

  return state;
}

export function useAlertsQuery(
  query: AlertListQuery,
  fetcher: (query: AlertListQuery, signal?: AbortSignal) => Promise<AlertListResponse> = listAlerts,
): ResourceState<AlertListResponse> {
  const [state, setState] = useState<ResourceState<AlertListResponse>>({
    status: "loading",
    isPreview: false,
  });

  const unreadOnly = Boolean(query.unread_only);
  const bookingId = query.booking_id ?? "all";
  const classification = query.post_booking_class ?? "all";
  const pageNum = query.page ?? 1;
  const pageSizeNum = query.page_size ?? 20;

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(
      {
        unread_only: unreadOnly || undefined,
        booking_id: bookingId !== "all" ? bookingId : undefined,
        post_booking_class: classification,
        page: pageNum,
        page_size: pageSizeNum,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        const deduped = deduplicateAlerts(res.alerts);
        const isPreview = Boolean(res.is_preview);
        if (deduped.length === 0) {
          setState({
            status: "empty",
            isPreview,
            reason: "No verified price alerts match the current filters.",
          });
          return;
        }
        setState({
          status: "success",
          data: { ...res, alerts: deduped },
          isPreview,
        });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<AlertListResponse>(err));
        }
      });

    return () => controller.abort();
  }, [unreadOnly, bookingId, classification, pageNum, pageSizeNum, fetcher]);

  return state;
}

export function useAlertDetail(
  alertId: string | null,
  fetcher: (id: string, signal?: AbortSignal) => Promise<ResourceState<Alert>> = getAlertDetail,
): ResourceState<Alert> {
  const [state, setState] = useState<ResourceState<Alert>>({
    status: "idle",
    isPreview: false,
  });

  useEffect(() => {
    if (!alertId) {
      setState({ status: "idle", isPreview: false });
      return;
    }
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(alertId, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setState(res);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<Alert>(err, { contractPending: true }));
        }
      });

    return () => controller.abort();
  }, [alertId, fetcher]);

  return state;
}
