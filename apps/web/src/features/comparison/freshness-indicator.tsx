"use client";

import { AlertTriangle, CheckCircle2, CircleSlash } from "lucide-react";
import type { PreBookingOfferState } from "@staydrop/contracts/comparison.schema";
import type { OfferAvailability } from "@staydrop/contracts/offer.schema";
import { formatRelativeTime } from "@staydrop/i18n/date-format";
import { Badge, type BadgeTone } from "@staydrop/ui/status-badge";

export type FreshnessStatus = "Fresh" | "Stale" | "Unavailable";

export function deriveFreshnessState({
  observedAt,
  expiresAt,
  availability,
  isStale,
  availabilityState,
  now = new Date(),
}: {
  observedAt: string;
  expiresAt: string | null;
  availability: OfferAvailability;
  isStale?: boolean;
  availabilityState?: PreBookingOfferState;
  now?: Date;
}): FreshnessStatus {
  if (availability === "unavailable") {
    return "Unavailable";
  }
  const obs = new Date(observedAt);
  if (!observedAt || Number.isNaN(obs.getTime())) {
    return "Stale";
  }
  if (isStale || availabilityState === "UNAVAILABLE_OR_STALE") {
    return "Stale";
  }
  if (expiresAt) {
    const exp = new Date(expiresAt);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() <= now.getTime()) {
      return "Stale";
    }
  }
  if (availability === "unconfirmed") {
    return "Stale";
  }
  return "Fresh";
}

const FRESHNESS_META: Record<
  FreshnessStatus,
  { tone: BadgeTone; label: string; icon: React.ReactNode }
> = {
  Fresh: {
    tone: "verified",
    label: "Fresh quote",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Stale: {
    tone: "warning",
    label: "Stale — verify on provider",
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  Unavailable: {
    tone: "error",
    label: "Unavailable",
    icon: <CircleSlash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function FreshnessIndicator({
  observedAt,
  expiresAt,
  availability,
  isStale,
  availabilityState,
}: {
  observedAt: string;
  expiresAt: string | null;
  availability: OfferAvailability;
  isStale?: boolean;
  availabilityState?: PreBookingOfferState;
}) {
  const status = deriveFreshnessState({
    observedAt,
    expiresAt,
    availability,
    isStale,
    availabilityState,
  });
  const meta = FRESHNESS_META[status];

  return (
    <div className="space-y-1">
      <Badge tone={meta.tone} icon={meta.icon}>
        {meta.label}
      </Badge>
      <p className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
        Observed {formatRelativeTime(observedAt)}
      </p>
    </div>
  );
}
