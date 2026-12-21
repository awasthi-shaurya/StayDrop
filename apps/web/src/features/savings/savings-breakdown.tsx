"use client";

import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { Booking } from "@staydrop/contracts/booking.schema";
import type { Observation } from "@staydrop/contracts/monitoring.schema";
import type { DashboardSavingsSummary } from "@staydrop/contracts/savings.schema";
import { formatMoney } from "@staydrop/i18n/currency-format";
import { formatDate, formatRelativeTime, formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { FreshnessIndicator } from "@/features/comparison/freshness-indicator";
import { useReducedMotionTransition } from "@staydrop/ui/button";
import { Price } from "@staydrop/ui/price-display";
import { Badge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";

export interface SavingsBreakdownPanelProps {
  summary: DashboardSavingsSummary | null | undefined;
  loading?: boolean;
  className?: string;
}

function AnimatedAmount({
  valueKey,
  text,
  accent = false,
}: {
  valueKey: string;
  text: string;
  accent?: boolean;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { transition } = useReducedMotionTransition("medium", "enter");

  return (
    <motion.span
      key={valueKey}
      initial={prefersReducedMotion ? false : { opacity: 0.35, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition}
      className={cn(
        "block font-mono text-2xl font-semibold tracking-tight tabular-nums",
        accent ? "text-[var(--sd-terracotta-ink)]" : "text-[var(--sd-ink)]",
      )}
    >
      {text}
    </motion.span>
  );
}

export function SavingsBreakdownPanel({
  summary,
  loading = false,
  className,
}: SavingsBreakdownPanelProps) {
  if (loading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading savings summary"
        className={cn(
          "space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6",
          className,
        )}
      >
        <div className="h-5 w-48 motion-safe:animate-pulse rounded bg-[var(--sd-paper-subtle)]" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-28 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
          <div className="h-28 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
          <div className="h-28 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
        </div>
      </div>
    );
  }

  const potential = summary?.potential ?? null;
  const verified = summary?.verified_opportunity ?? null;
  const realised = summary?.realised ?? null;

  const potentialGrossText =
    potential && potential.gross !== null
      ? formatMoney(potential.gross, potential.currency)
      : "Not available";

  const verifiedGrossText =
    verified && verified.gross !== null
      ? formatMoney(verified.gross, verified.currency)
      : "Not available";

  const verifiedNetText = !verified
    ? "Not available"
    : verified.estimated_net !== null
      ? formatMoney(verified.estimated_net, verified.currency)
      : "Cannot be calculated yet";

  const realisedAmountText =
    realised && realised.reported_by_user && realised.amount !== null
      ? formatMoney(realised.amount, realised.currency)
      : realised === null
        ? "Not available"
        : "Not reported yet";

  return (
    <section
      aria-label="Savings summary across separate states"
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 shadow-[var(--sd-shadow-xs)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--sd-border)] pb-4">
        <div>
          <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            Savings ledger by verification state
          </h2>
          <p className="mt-0.5 text-xs text-[var(--sd-muted)]">
            Potential, Verified, and Realised amounts are reported from API records and
            never combined.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {/* 1. Potential savings */}
        <article className="flex flex-col justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4">
          <div className="space-y-2">
            <Badge
              tone="teal"
              icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Potential savings
            </Badge>
            <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
              Indicative difference on comparable alternatives before full term or switch
              cost confirmation.
            </p>
          </div>

          <div className="space-y-1 border-t border-[var(--sd-border)] pt-3">
            <span className="text-[11px] font-medium text-[var(--sd-muted)]">
              Gross indicative amount
            </span>
            <AnimatedAmount
              valueKey={`potential-${potentialGrossText}`}
              text={potentialGrossText}
            />
            {potential && potential.estimated_net === null ? (
              <p className="text-xs text-[var(--sd-warning-fg)]">
                Estimated net: Cannot be calculated yet
                {potential.unknown_cost_reason
                  ? ` (${potential.unknown_cost_reason})`
                  : ""}
              </p>
            ) : potential && potential.estimated_net !== null ? (
              <p className="font-mono text-xs tabular-nums text-[var(--sd-ink)]">
                Estimated net: {formatMoney(potential.estimated_net, potential.currency)}
              </p>
            ) : null}
          </div>
        </article>

        {/* 2. Verified opportunity */}
        <article className="flex flex-col justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-success-border)] bg-[var(--sd-sage)] p-4">
          <div className="space-y-2">
            <Badge
              tone="verified"
              icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Verified opportunity
            </Badge>
            <p className="text-xs leading-relaxed text-[var(--sd-ink)]">
              Exact Match lower total observed against confirmed room, dates, occupancy,
              meal, and refundability.
            </p>
          </div>

          <div className="space-y-1.5 border-t border-[var(--sd-success-border)] pt-3">
            <div>
              <span className="text-[11px] font-medium text-[var(--sd-muted)]">
                Gross difference
              </span>
              <AnimatedAmount
                valueKey={`verified-${verifiedGrossText}`}
                text={verifiedGrossText}
                accent={Boolean(verified?.gross !== null)}
              />
            </div>

            <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2.5 py-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sd-muted)]">Estimated net:</span>
                <span className="font-mono font-medium tabular-nums text-[var(--sd-ink)]">
                  {verifiedNetText}
                </span>
              </div>
              {verified && verified.estimated_net === null ? (
                <p className="mt-1 flex items-start gap-1 text-[11px] text-[var(--sd-warning-fg)]">
                  <AlertTriangle
                    className="mt-0.5 h-3 w-3 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {verified.unknown_cost_reason ??
                      "Cancellation or switching fees are unknown."}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </article>

        {/* 3. Realised savings */}
        <article className="flex flex-col justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4">
          <div className="space-y-2">
            <Badge
              tone={realised?.reported_by_user ? "verified" : "neutral"}
              icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Realised savings
            </Badge>
            <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
              Recorded only when you independently report completing a lower-rate
              rebooking.
            </p>
          </div>

          <div className="space-y-1 border-t border-[var(--sd-border)] pt-3">
            <span className="text-[11px] font-medium text-[var(--sd-muted)]">
              User-confirmed outcome
            </span>
            <AnimatedAmount
              valueKey={`realised-${realisedAmountText}`}
              text={realisedAmountText}
            />
            {realised?.reported_by_user && realised.reported_at ? (
              <p className="text-xs text-[var(--sd-success-fg)]">
                Reported on {formatDate(realised.reported_at)}
              </p>
            ) : (
              <p className="text-xs text-[var(--sd-muted)]">
                Alert views or provider click-outs never count as realised savings.
              </p>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}

export interface BookingSavingsDetailPanelProps {
  booking: Booking;
  observations: Observation[];
  className?: string;
}

export function BookingSavingsDetailPanel({
  booking,
  observations,
  className,
}: BookingSavingsDetailPanelProps) {
  const verifiedObs = observations.find(
    (o) => o.post_booking_class === "EXACT_MATCH" && o.savings,
  );
  const candidateObs = verifiedObs ?? observations.find((o) => Boolean(o.savings)) ?? null;
  const savings = candidateObs?.savings ?? null;

  const prefersReducedMotion = Boolean(useReducedMotion());
  const { transition } = useReducedMotionTransition("medium", "enter");

  if (!candidateObs || !savings) {
    return (
      <section
        aria-label="Booking savings breakdown"
        className={cn(
          "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5",
          className,
        )}
      >
        <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
          Savings breakdown
        </h2>
        <p className="mt-2 text-sm text-[var(--sd-muted)]">
          No lower-rate comparison observation is currently attached to this booking.
          Verified opportunity requires a fresh, available Exact Match with a complete
          full-stay total.
        </p>
      </section>
    );
  }

  const stateLabel =
    savings.status === "Realised"
      ? "Realised savings (user-reported)"
      : savings.status === "Verified"
        ? "Verified opportunity"
        : "Potential savings (terms differ)";

  const stateTone =
    savings.status === "Verified" || savings.status === "Realised"
      ? "verified"
      : "warning";

  const costsUnknown =
    savings.estimated_net === null || savings.known_switch_costs === null;
  const breakdown = savings.cost_breakdown;

  return (
    <motion.section
      aria-label="Booking savings breakdown"
      initial={prefersReducedMotion ? false : { opacity: 0.4, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition}
      className={cn(
        "space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--sd-border)] pb-3.5">
        <div className="space-y-1">
          <Badge tone={stateTone}>{stateLabel}</Badge>
          <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            Savings & switching cost breakdown
          </h2>
        </div>
        <FreshnessIndicator
          observedAt={candidateObs.observed_at}
          expiresAt={candidateObs.expires_at}
          availability={candidateObs.availability}
        />
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3">
          <dt className="text-xs text-[var(--sd-muted)]">Original confirmed total</dt>
          <dd className="mt-1">
            <Price total={savings.original_total} currency={savings.currency} size="md" />
          </dd>
        </div>

        <div className="rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3">
          <dt className="text-xs text-[var(--sd-muted)]">
            Observed rate ({candidateObs.provider})
          </dt>
          <dd className="mt-1">
            <Price
              total={savings.alternative_total}
              currency={savings.currency}
              size="md"
            />
          </dd>
        </div>
      </dl>

      <div className="space-y-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-[var(--sd-ink)]">Gross potential difference</span>
          <span className="font-mono text-sm font-semibold tabular-nums text-[var(--sd-terracotta-ink)]">
            {formatMoney(savings.gross, savings.currency)}
          </span>
        </div>

        {breakdown ? (
          <div className="space-y-1 border-t border-[var(--sd-border)] pt-2 text-[var(--sd-muted)]">
            <p className="font-medium text-[var(--sd-ink)]">Itemised known switching costs:</p>
            {breakdown.cancellation_fee !== undefined && breakdown.cancellation_fee !== null ? (
              <div className="flex justify-between">
                <span>Cancellation fee</span>
                <span className="font-mono tabular-nums">
                  −{formatMoney(breakdown.cancellation_fee, savings.currency)}
                </span>
              </div>
            ) : null}
            {breakdown.non_refundable_loss !== undefined &&
            breakdown.non_refundable_loss !== null ? (
              <div className="flex justify-between">
                <span>Non-refundable loss</span>
                <span className="font-mono tabular-nums">
                  −{formatMoney(breakdown.non_refundable_loss, savings.currency)}
                </span>
              </div>
            ) : null}
            {breakdown.new_booking_fees !== undefined &&
            breakdown.new_booking_fees !== null ? (
              <div className="flex justify-between">
                <span>New booking fees</span>
                <span className="font-mono tabular-nums">
                  −{formatMoney(breakdown.new_booking_fees, savings.currency)}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2 border-t border-[var(--sd-border)] pt-2">
          <span className="font-semibold text-[var(--sd-ink)]">Estimated net savings</span>
          <span className="font-mono text-sm font-semibold tabular-nums text-[var(--sd-ink)]">
            {costsUnknown || savings.estimated_net === null
              ? "Cannot be calculated yet"
              : formatMoney(savings.estimated_net, savings.currency)}
          </span>
        </div>

        {costsUnknown ? (
          <p className="flex items-start gap-1.5 rounded-[var(--sd-radius-sm)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-2.5 py-2 text-[var(--sd-warning-fg)]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {savings.unknown_cost_reason ??
                "Switching or cancellation fees are unknown and cannot be treated as zero."}
            </span>
          </p>
        ) : null}
      </div>

      <div className="flex items-start gap-2 text-xs text-[var(--sd-muted)]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
        <p>
          Observed {formatScheduleTimeIST(candidateObs.observed_at)} (
          {formatRelativeTime(candidateObs.observed_at)}). StayDrop does not reserve,
          hold, cancel, or rebook rooms on your behalf—checkout and pricing remain with the
          external provider for {booking.hotel_name}.
        </p>
      </div>
    </motion.section>
  );
}
