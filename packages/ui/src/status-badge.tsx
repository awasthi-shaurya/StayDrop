"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  Info,
  Scale,
  XCircle,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type {
  PostBookingClass,
  PreBookingClass,
  PreBookingOfferState,
} from "@staydrop/contracts/comparison.schema";
import { cn } from "./button";
import { STATUS_PULSE_TRANSITION } from "./typography";

export const PREVIEW_BADGE_LABEL = "Illustrative Preview: not live data";

export type BadgeTone = "verified" | "warning" | "error" | "teal" | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
  verified:
    "border-[var(--sd-success-border)] bg-[var(--sd-success-bg)] text-[var(--sd-success-fg)]",
  warning:
    "border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] text-[var(--sd-warning-fg)]",
  error:
    "border-[var(--sd-error-border)] bg-[var(--sd-error-bg)] text-[var(--sd-error-fg)]",
  teal: "border-[var(--sd-info-border)] bg-[var(--sd-info-bg)] text-[var(--sd-info-fg)]",
  neutral:
    "border-[var(--sd-neutral-border)] bg-[var(--sd-neutral-bg)] text-[var(--sd-neutral-fg)]",
};

const TONE_ICONS: Record<BadgeTone, ReactNode> = {
  verified: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  error: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  teal: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  neutral: <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
};

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Semantic status badge. Always renders icon + label (never colour alone).
 */
export function Badge({ tone = "neutral", icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--sd-radius-sm)] border px-2 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {icon ?? TONE_ICONS[tone]}
      <span>{children}</span>
    </span>
  );
}

const PRE_BOOKING_META: Record<
  PreBookingClass | Extract<PreBookingOfferState, "UNAVAILABLE_OR_STALE">,
  { label: string; tone: BadgeTone; icon: ReactNode }
> = {
  EQUIVALENT_RATE: {
    label: "Equivalent rate",
    tone: "verified",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  DIFFERENT_COMPARABLE_RATE: {
    label: "Different / comparable rate",
    tone: "warning",
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  INSUFFICIENT_DATA: {
    label: "Insufficient data",
    tone: "neutral",
    icon: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  UNAVAILABLE_OR_STALE: {
    label: "Unavailable or stale",
    tone: "error",
    icon: <CircleSlash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

/**
 * Pre-booking comparison badge only. Strictly separated from PostBookingClassBadge.
 */
export function PreBookingClassBadge({
  classification,
  availabilityState = "CURRENT",
  className,
}: {
  classification: PreBookingClass;
  availabilityState?: PreBookingOfferState;
  className?: string;
}) {
  const key =
    availabilityState === "UNAVAILABLE_OR_STALE"
      ? "UNAVAILABLE_OR_STALE"
      : classification;
  const meta = PRE_BOOKING_META[key];

  return (
    <Badge tone={meta.tone} icon={meta.icon} className={className}>
      {meta.label}
    </Badge>
  );
}

const POST_BOOKING_META: Record<
  PostBookingClass,
  { label: string; tone: BadgeTone; icon: ReactNode }
> = {
  EXACT_MATCH: {
    label: "Exact Match",
    tone: "verified",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  COMPARABLE_ALTERNATIVE: {
    label: "Comparable Alternative",
    tone: "warning",
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  NOT_COMPARABLE: {
    label: "Not Comparable",
    tone: "neutral",
    icon: <CircleSlash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

/**
 * Post-booking monitoring badge only. Strictly separated from PreBookingClassBadge.
 */
export function PostBookingClassBadge({
  classification,
  className,
}: {
  classification: PostBookingClass;
  className?: string;
}) {
  const meta = POST_BOOKING_META[classification];
  return (
    <Badge tone={meta.tone} icon={meta.icon} className={className}>
      {meta.label}
    </Badge>
  );
}

export function PreviewBadge({ isPreview }: { isPreview: boolean }) {
  if (!isPreview) {
    return null;
  }

  return (
    <Badge tone="teal" className="bg-[var(--sd-sage)] text-[var(--sd-ink)]">
      {PREVIEW_BADGE_LABEL}
    </Badge>
  );
}

export function StatusDot({
  active = false,
  tone = "teal",
  label,
  className,
}: {
  active?: boolean;
  tone?: BadgeTone;
  label: string;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const dotColor =
    tone === "verified"
      ? "bg-[var(--sd-success-fg)]"
      : tone === "warning"
        ? "bg-[var(--sd-warning-fg)]"
        : tone === "error"
          ? "bg-[var(--sd-error-fg)]"
          : tone === "teal"
            ? "bg-[var(--sd-teal)]"
            : "bg-[var(--sd-neutral-fg)]";

  return (
    <span className={cn("inline-flex items-center gap-2 text-xs text-[var(--sd-ink)]", className)}>
      <span className="relative inline-flex h-2.5 w-2.5 items-center justify-center">
        {active && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            className={cn("absolute inset-0 rounded-full opacity-55", dotColor)}
            animate={{ scale: [1, 1.75], opacity: [0.55, 0] }}
            transition={STATUS_PULSE_TRANSITION}
          />
        )}
        <span aria-hidden="true" className={cn("relative h-2 w-2 rounded-full", dotColor)} />
      </span>
      <span>{label}</span>
    </span>
  );
}
