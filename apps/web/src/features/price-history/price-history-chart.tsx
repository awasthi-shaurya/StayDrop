"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, LineChart } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { DecimalString } from "@staydrop/contracts/offer.schema";
import type {
  Observation,
  PriceCheck,
  PriceHistoryResponse,
} from "@staydrop/contracts/monitoring.schema";
import { formatMoney } from "@staydrop/i18n/currency-format";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { useReducedMotionTransition } from "@staydrop/ui/button";
import { PostBookingClassBadge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";

export interface PriceHistoryPreviewChartProps {
  history: PriceHistoryResponse | null | undefined;
  originalTotal?: DecimalString | null;
  currency?: string;
  hotelName?: string;
  compact?: boolean;
  className?: string;
}

interface PlotPoint {
  observation: Observation;
  numericValue: number;
  x: number;
  y: number;
}

export function PriceHistoryPreviewChart({
  history,
  originalTotal = null,
  currency = "INR",
  hotelName,
  compact = false,
  className,
}: PriceHistoryPreviewChartProps) {
  const validObservations = (history?.observations ?? []).filter(
    (obs) => obs.price.total_complete && obs.price.total !== null,
  );
  const failedChecks = (history?.checks ?? []).filter(
    (chk) => chk.outcome !== "Success",
  );

  if (validObservations.length === 0) {
    return (
      <section
        aria-label="Price history preview"
        className={cn(
          "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5",
          className,
        )}
      >
        <div className="flex items-center gap-2">
          <LineChart className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
            Price history preview
          </h3>
        </div>
        <p className="mt-2 text-xs text-[var(--sd-muted)]">
          No completed rate observations recorded yet. Observed rates appear here once
          authorised monitoring checks succeed.
        </p>
        {failedChecks.length > 0 ? (
          <div className="mt-3 flex items-start gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-3 py-2 text-xs text-[var(--sd-warning-fg)]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {failedChecks.length} operational check{" "}
              {failedChecks.length === 1 ? "attempt did" : "attempts did"} not complete (
              {failedChecks.map((c) => c.error_code ?? c.outcome).join(", ")}). Failed
              checks are never plotted as price movement.
            </span>
          </div>
        ) : null}
      </section>
    );
  }

  const ordered = [...validObservations].sort((a, b) =>
    a.observed_at.localeCompare(b.observed_at),
  );
  const parsedOriginal =
    originalTotal !== null ? Number.parseFloat(originalTotal) : Number.NaN;
  const values = ordered.map((obs) => Number.parseFloat(obs.price.total ?? "0"));
  const allScaleValues = Number.isFinite(parsedOriginal)
    ? [...values, parsedOriginal]
    : values;
  const minVal = Math.min(...allScaleValues);
  const maxVal = Math.max(...allScaleValues);
  const span = maxVal - minVal > 0 ? maxVal - minVal : Math.max(maxVal * 0.1, 1);

  const width = 420;
  const height = compact ? 132 : 170;
  const padX = 24;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const toY = (val: number) =>
    padY + innerH - ((val - minVal) / span) * innerH;

  const points: PlotPoint[] = ordered.map((obs, idx) => {
    const val = Number.parseFloat(obs.price.total ?? "0");
    const x =
      ordered.length === 1
        ? width / 2
        : padX + (idx / (ordered.length - 1)) * innerW;
    return {
      observation: obs,
      numericValue: val,
      x,
      y: toY(val),
    };
  });

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const baselineY = Number.isFinite(parsedOriginal) ? toY(parsedOriginal) : null;

  return (
    <section
      aria-label="Price history preview"
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
            Price history preview{hotelName ? ` — ${hotelName}` : ""}
          </h3>
          <p className="text-xs text-[var(--sd-muted)]">
            Plotted strictly from verified rate observations; failed checks excluded.
          </p>
        </div>
        {originalTotal ? (
          <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            Booked baseline: {formatMoney(originalTotal, currency)}
          </span>
        ) : null}
      </div>

      <div className="mt-4 overflow-hidden rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3">
        <svg
          role="img"
          aria-label={`Price history trend showing ${points.length} completed observations`}
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
        >
          <title>
            {`Observed total rates${hotelName ? ` for ${hotelName}` : ""}`}
          </title>
          {baselineY !== null ? (
            <line
              x1={padX}
              y1={baselineY}
              x2={width - padX}
              y2={baselineY}
              stroke="var(--sd-muted)"
              strokeDasharray="4 4"
              strokeWidth="1.25"
            />
          ) : null}
          {points.length > 1 ? (
            <polyline
              fill="none"
              stroke="var(--sd-teal)"
              strokeWidth="2"
              points={polylinePoints}
            />
          ) : null}
          {points.map((pt) => (
            <circle
              key={pt.observation.observation_id}
              cx={pt.x}
              cy={pt.y}
              r="4.5"
              fill="var(--sd-surface)"
              stroke="var(--sd-teal)"
              strokeWidth="2"
            />
          ))}
        </svg>
      </div>

      <ul className="mt-3 divide-y divide-[var(--sd-border)]">
        {ordered.slice(-3).map((obs) => (
          <li
            key={obs.observation_id}
            className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs first:pt-0 last:pb-0"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono tabular-nums text-[var(--sd-muted)]">
                {formatScheduleTimeIST(obs.observed_at)}
              </span>
              <span className="font-medium text-[var(--sd-ink)]">{obs.provider}</span>
              <PostBookingClassBadge classification={obs.post_booking_class} />
            </div>
            <span className="font-mono font-semibold tabular-nums text-[var(--sd-ink)]">
              {formatMoney(obs.price.total, obs.price.currency)}
            </span>
          </li>
        ))}
      </ul>

      {failedChecks.length > 0 ? (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--sd-warning-fg)]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {failedChecks.length} non-successful check{" "}
            {failedChecks.length === 1 ? "attempt" : "attempts"} logged separately as
            operational status.
          </span>
        </p>
      ) : null}
    </section>
  );
}

export interface ChartObservationPoint {
  observation: Observation;
  timestampMs: number;
  numericValue: number;
}

export interface ProviderChartSeries {
  provider: string;
  strokeVar: string;
  segments: ChartObservationPoint[][];
  totalPoints: number;
  gapCount: number;
}

const PROVIDER_STROKE_TOKENS = [
  "var(--sd-teal)",
  "var(--sd-terracotta-ink)",
  "var(--sd-ink)",
  "var(--sd-success-fg)",
] as const;

/**
 * Maps real completed observations into per-provider series split cleanly into
 * separate line segments whenever an observation gap exceeds `gapHoursThreshold`
 * or when a failed check intervened between two points. Never interpolates gaps.
 */
export function buildPriceHistoryChartSeries(
  observations: Observation[],
  checks: PriceCheck[] = [],
  gapHoursThreshold = 12,
): ProviderChartSeries[] {
  const valid = observations
    .filter((obs) => {
      if (!obs.price.total_complete || obs.price.total === null) return false;
      const t = new Date(obs.observed_at).getTime();
      const v = Number.parseFloat(obs.price.total);
      return Number.isFinite(t) && Number.isFinite(v);
    })
    .sort(
      (a, b) =>
        new Date(a.observed_at).getTime() - new Date(b.observed_at).getTime(),
    );

  const byProvider = new Map<string, ChartObservationPoint[]>();
  for (const obs of valid) {
    const list = byProvider.get(obs.provider) ?? [];
    list.push({
      observation: obs,
      timestampMs: new Date(obs.observed_at).getTime(),
      numericValue: Number.parseFloat(obs.price.total ?? "0"),
    });
    byProvider.set(obs.provider, list);
  }

  const failedByProvider = new Map<string, number[]>();
  for (const chk of checks) {
    if (chk.outcome === "Success") continue;
    const ms = new Date(chk.checked_at).getTime();
    if (!Number.isFinite(ms)) continue;
    const list = failedByProvider.get(chk.provider) ?? [];
    list.push(ms);
    failedByProvider.set(chk.provider, list);
  }

  const gapMs = Math.max(1, gapHoursThreshold) * 3_600_000;
  const result: ProviderChartSeries[] = [];
  let colorIdx = 0;

  for (const [provider, points] of byProvider.entries()) {
    const failedTimes = failedByProvider.get(provider) ?? [];
    const segments: ChartObservationPoint[][] = [];
    let currentSegment: ChartObservationPoint[] = [];

    for (let i = 0; i < points.length; i += 1) {
      const pt = points[i]!;
      if (i === 0) {
        currentSegment.push(pt);
        continue;
      }
      const prev = points[i - 1]!;
      const timeDiff = pt.timestampMs - prev.timestampMs;
      const hasInterveningFailure = failedTimes.some(
        (failMs) => failMs > prev.timestampMs && failMs < pt.timestampMs,
      );

      if (timeDiff > gapMs || hasInterveningFailure) {
        segments.push(currentSegment);
        currentSegment = [pt];
      } else {
        currentSegment.push(pt);
      }
    }
    if (currentSegment.length > 0) {
      segments.push(currentSegment);
    }

    result.push({
      provider,
      strokeVar: PROVIDER_STROKE_TOKENS[colorIdx % PROVIDER_STROKE_TOKENS.length]!,
      segments,
      totalPoints: points.length,
      gapCount: Math.max(0, segments.length - 1),
    });
    colorIdx += 1;
  }

  return result;
}

export interface HistoricalPriceChartProps {
  observations: Observation[];
  checks?: PriceCheck[];
  originalTotal: DecimalString | null;
  currency: string;
  hotelName?: string;
  gapThresholdHours?: number;
  rangeKey?: string;
  className?: string;
}

export function HistoricalPriceChart({
  observations,
  checks = [],
  originalTotal,
  currency,
  hotelName,
  gapThresholdHours = 12,
  rangeKey = "default",
  className,
}: HistoricalPriceChartProps) {
  const [selectedObsId, setSelectedObsId] = useState<string | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { transition: drawTransition } = useReducedMotionTransition(
    "medium",
    "enter",
  );
  const { transition: tooltipTransition } = useReducedMotionTransition(
    "fast",
    "enter",
  );

  const seriesList = useMemo(
    () => buildPriceHistoryChartSeries(observations, checks, gapThresholdHours),
    [observations, checks, gapThresholdHours],
  );

  const flatPoints = useMemo(
    () => seriesList.flatMap((s) => s.segments.flat()),
    [seriesList],
  );

  const selectedPoint =
    flatPoints.find((p) => p.observation.observation_id === selectedObsId) ?? null;

  if (flatPoints.length === 0) {
    return null;
  }

  const parsedOriginal =
    originalTotal !== null ? Number.parseFloat(originalTotal) : Number.NaN;
  const allTimes = flatPoints.map((p) => p.timestampMs);
  const allValues = flatPoints.map((p) => p.numericValue);
  if (Number.isFinite(parsedOriginal)) {
    allValues.push(parsedOriginal);
  }

  const minTime = Math.min(...allTimes);
  const maxTime = Math.max(...allTimes);
  const timeSpan = maxTime - minTime > 0 ? maxTime - minTime : 1;

  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const valSpan = maxVal - minVal > 0 ? maxVal - minVal : Math.max(maxVal * 0.1, 1);

  const width = 680;
  const height = 260;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const toX = (ms: number) =>
    allTimes.length === 1 || maxTime === minTime
      ? padLeft + innerW / 2
      : padLeft + ((ms - minTime) / timeSpan) * innerW;

  const toY = (val: number) =>
    padTop + innerH - ((val - minVal) / valSpan) * innerH;

  const baselineY = Number.isFinite(parsedOriginal) ? toY(parsedOriginal) : null;
  const totalGaps = seriesList.reduce((acc, s) => acc + s.gapCount, 0);

  return (
    <section
      aria-label="Observed price history chart"
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--sd-border)] pb-3.5">
        <div>
          <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            Observed rate timeline{hotelName ? ` — ${hotelName}` : ""}
          </h2>
          <p className="text-xs text-[var(--sd-muted)]">
            {flatPoints.length} completed{" "}
            {flatPoints.length === 1 ? "observation" : "observations"} across{" "}
            {seriesList.length} {seriesList.length === 1 ? "provider" : "providers"}.
            {totalGaps > 0
              ? ` ${totalGaps} observation ${totalGaps === 1 ? "gap" : "gaps"} shown as unbridged breaks.`
              : ""}
          </p>
        </div>
        {originalTotal ? (
          <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            Original total baseline: {formatMoney(originalTotal, currency)}
          </span>
        ) : null}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        {/* Horizontally scrollable on narrow phones */}
        <div className="space-y-3">
          <div
            role="region"
            aria-label="Price history chart (horizontally scrollable on narrow viewports)"
            tabIndex={0}
            className="overflow-x-auto rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            <svg
              role="img"
              aria-label={`Price history chart with ${flatPoints.length} real observations across ${seriesList.length} providers. Hover, focus, or tap any marker to inspect details.`}
              viewBox={`0 0 ${width} ${height}`}
              className="h-auto min-w-[520px] w-full"
            >
              <title>
                {`Price history chart${hotelName ? ` for ${hotelName}` : ""}`}
              </title>

              {/* Y-axis min / max labels */}
              <text
                x={padLeft - 8}
                y={padTop + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--sd-muted)"
                className="font-mono"
              >
                {formatMoney(String(Math.round(maxVal)), currency)}
              </text>
              <text
                x={padLeft - 8}
                y={padTop + innerH}
                textAnchor="end"
                fontSize="10"
                fill="var(--sd-muted)"
                className="font-mono"
              >
                {formatMoney(String(Math.round(minVal)), currency)}
              </text>

              {/* Reference horizontal line for original confirmed booking total */}
              {baselineY !== null ? (
                <g>
                  <line
                    x1={padLeft}
                    y1={baselineY}
                    x2={width - padRight}
                    y2={baselineY}
                    stroke="var(--sd-muted)"
                    strokeDasharray="5 4"
                    strokeWidth="1.25"
                  />
                  <text
                    x={width - padRight}
                    y={baselineY - 6}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--sd-muted)"
                  >
                    Original booking total
                  </text>
                </g>
              ) : null}

              {/* Disjoint segments per provider — NEVER interpolated across gaps */}
              {seriesList.map((series) =>
                series.segments.map((segment, segIdx) => {
                  const ptsAttr = segment
                    .map(
                      (p) =>
                        `${toX(p.timestampMs).toFixed(1)},${toY(p.numericValue).toFixed(1)}`,
                    )
                    .join(" ");

                  return (
                    <g key={`${series.provider}-seg-${segIdx}`}>
                      {segIdx > 0 && segment[0] ? (
                        <line
                          x1={toX(segment[0].timestampMs)}
                          y1={padTop}
                          x2={toX(segment[0].timestampMs)}
                          y2={padTop + innerH}
                          stroke="var(--sd-border)"
                          strokeDasharray="2 3"
                          strokeWidth="1"
                        />
                      ) : null}
                      {segment.length > 1 ? (
                        <motion.polyline
                          key={`${series.provider}-${segIdx}-${rangeKey}`}
                          fill="none"
                          stroke={series.strokeVar}
                          strokeWidth="2.25"
                          points={ptsAttr}
                          initial={prefersReducedMotion ? false : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={drawTransition}
                        />
                      ) : null}
                    </g>
                  );
                }),
              )}

              {/* Individually marked keyboard/mouse/tap observation points */}
              {seriesList.map((series) =>
                series.segments.flat().map((pt) => {
                  const isSelected =
                    selectedObsId === pt.observation.observation_id;
                  const cx = toX(pt.timestampMs);
                  const cy = toY(pt.numericValue);
                  const pointLabel = `${pt.observation.provider}, ${formatMoney(pt.observation.price.total, pt.observation.price.currency)}, ${formatScheduleTimeIST(pt.observation.observed_at)}, ${pt.observation.post_booking_class}`;

                  return (
                    <circle
                      key={pt.observation.observation_id}
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6.5 : 5}
                      fill="var(--sd-surface)"
                      stroke={series.strokeVar}
                      strokeWidth={isSelected ? 3 : 2.25}
                      role="button"
                      tabIndex={0}
                      aria-label={pointLabel}
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() =>
                        setSelectedObsId(pt.observation.observation_id)
                      }
                      onFocus={() =>
                        setSelectedObsId(pt.observation.observation_id)
                      }
                      onClick={() =>
                        setSelectedObsId(pt.observation.observation_id)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedObsId(pt.observation.observation_id);
                        }
                      }}
                    />
                  );
                }),
              )}

              {/* X-axis start / end IST labels */}
              <text
                x={padLeft}
                y={height - 10}
                textAnchor="start"
                fontSize="10"
                fill="var(--sd-muted)"
                className="font-mono"
              >
                {formatScheduleTimeIST(new Date(minTime).toISOString())}
              </text>
              {maxTime !== minTime ? (
                <text
                  x={width - padRight}
                  y={height - 10}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--sd-muted)"
                  className="font-mono"
                >
                  {formatScheduleTimeIST(new Date(maxTime).toISOString())}
                </text>
              ) : null}
            </svg>
          </div>

          {/* Hover / Focus / Tap Inspection Tooltip Bar */}
          <AnimatePresence mode="wait">
            {selectedPoint ? (
              <motion.div
                key={selectedPoint.observation.observation_id}
                role="status"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={tooltipTransition}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] px-3.5 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--sd-ink)]">
                    {selectedPoint.observation.provider}
                  </span>
                  <PostBookingClassBadge
                    classification={selectedPoint.observation.post_booking_class}
                  />
                  <span className="font-mono text-[var(--sd-muted)] tabular-nums">
                    {formatScheduleTimeIST(selectedPoint.observation.observed_at)}
                  </span>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-[var(--sd-ink)]">
                  {formatMoney(
                    selectedPoint.observation.price.total,
                    selectedPoint.observation.price.currency,
                  )}{" "}
                  ({selectedPoint.observation.price.currency})
                </span>
              </motion.div>
            ) : (
              <p className="text-xs text-[var(--sd-muted)]">
                Hover, focus, or tap any plotted point to inspect provider, total,
                currency, timestamp, and classification.
              </p>
            )}
          </AnimatePresence>
        </div>

        {/* Side Legend */}
        <aside
          aria-label="Provider chart legend"
          className="space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5 text-xs"
        >
          <h3 className="font-semibold text-[var(--sd-ink)]">Sources plotted</h3>
          <ul className="space-y-2">
            {seriesList.map((series) => (
              <li
                key={series.provider}
                className="flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2 text-[var(--sd-ink)]">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: series.strokeVar }}
                  />
                  <span className="font-medium">{series.provider}</span>
                </span>
                <span className="font-mono text-[var(--sd-muted)] tabular-nums">
                  {series.totalPoints} pts
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-[var(--sd-border)] pt-2 text-[11px] text-[var(--sd-muted)]">
            Disjoint lines indicate missing observation windows ({gapThresholdHours}h+
            gaps or failed check attempts). No points are interpolated.
          </p>
        </aside>
      </div>
    </section>
  );
}
