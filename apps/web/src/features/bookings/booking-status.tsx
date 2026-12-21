"use client";

import type { ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  ShieldAlert,
  Slash,
  Square,
  XCircle,
} from "lucide-react";
import type {
  Booking,
  MonitoringDisplayState,
} from "@staydrop/contracts/booking.schema";
import type { PriceHistoryResponse } from "@staydrop/contracts/monitoring.schema";
import { Badge, StatusDot, type BadgeTone } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";

interface MonitoringStatusMeta {
  label: string;
  tone: BadgeTone;
  activePulse?: boolean;
  icon: ReactNode;
}

const MONITORING_STATUS_META: Record<MonitoringDisplayState, MonitoringStatusMeta> = {
  Active: {
    label: "Active",
    tone: "verified",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Scheduled: {
    label: "Scheduled",
    tone: "teal",
    icon: <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Processing: {
    label: "Processing",
    tone: "teal",
    activePulse: true,
    icon: <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Partial: {
    label: "Partial coverage",
    tone: "warning",
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Failed: {
    label: "Check failed",
    tone: "error",
    icon: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Paused: {
    label: "Paused",
    tone: "neutral",
    icon: <PauseCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Completed: {
    label: "Completed",
    tone: "neutral",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Stopped: {
    label: "Stopped",
    tone: "neutral",
    icon: <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  PendingConfirmation: {
    label: "Needs confirmation",
    tone: "warning",
    icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  NoAuthorizedSource: {
    label: "No authorised source",
    tone: "warning",
    icon: <Slash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Error: {
    label: "Error",
    tone: "error",
    icon: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function MonitoringStatusBadge({
  state,
  className,
}: {
  state: MonitoringDisplayState;
  className?: string;
}) {
  const meta = MONITORING_STATUS_META[state];
  if (meta.activePulse) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-[var(--sd-radius-sm)] border border-[var(--sd-info-border)] bg-[var(--sd-info-bg)] px-2 py-0.5 text-xs font-medium text-[var(--sd-info-fg)]",
          className,
        )}
      >
        <StatusDot active tone="teal" label={meta.label} />
      </span>
    );
  }

  return (
    <Badge tone={meta.tone} icon={meta.icon} className={className}>
      {meta.label}
    </Badge>
  );
}

/**
 * Canonical single-module mapper deriving user-facing MonitoringDisplayState
 * strictly from backend booking status, monitoring_state, and check outcomes.
 */
export function mapBookingToMonitoringDisplayState(
  booking: Booking,
  history?: PriceHistoryResponse | null,
): MonitoringDisplayState {
  if (booking.status === "Stopped") return "Stopped";
  if (booking.status === "Completed") return "Completed";
  if (booking.status === "Paused") return "Paused";
  if (booking.status === "Draft" || booking.status === "NeedsConfirmation") {
    return "PendingConfirmation";
  }
  if (booking.status === "Error") return "Error";

  if (
    booking.monitoring_state === "NoAuthorizedSource" ||
    booking.monitoring_state === "Paused" ||
    booking.monitoring_state === "Stopped" ||
    booking.monitoring_state === "Completed" ||
    booking.monitoring_state === "PendingConfirmation" ||
    booking.monitoring_state === "Processing" ||
    booking.monitoring_state === "Scheduled" ||
    booking.monitoring_state === "Failed" ||
    booking.monitoring_state === "Partial" ||
    booking.monitoring_state === "Error"
  ) {
    return booking.monitoring_state;
  }

  const checks = history?.checks ?? [];
  if (checks.length > 0) {
    const hasSuccess = checks.some((c) => c.outcome === "Success");
    const hasNonSuccess = checks.some((c) => c.outcome !== "Success");
    if (!hasSuccess && hasNonSuccess) {
      return "Failed";
    }
    if (hasSuccess && hasNonSuccess) {
      return "Partial";
    }
  }

  return "Active";
}

/**
 * Masks reservation references in booking lists so full confirmation codes
 * are never exposed in overview tables or cards.
 */
export function maskBookingReference(
  reference?: string | null,
  fallbackId?: string,
): string {
  const raw = (reference ?? fallbackId ?? "").trim();
  if (!raw) return "••••";
  if (raw.includes("••••")) return raw;
  const cleaned = raw.replace(/\s+/g, "");
  if (cleaned.length <= 4) {
    return `••••${cleaned.slice(-2)}`;
  }
  const suffix = cleaned.slice(-4);
  return `••••${suffix}`;
}
