"use client";

import { Fragment, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Info } from "lucide-react";
import type { ComparisonFieldOutcome, PostBookingClass } from "@staydrop/contracts/comparison.schema";
import type { Observation } from "@staydrop/contracts/monitoring.schema";
import type { DecimalString } from "@staydrop/contracts/offer.schema";
import { formatMoney } from "@staydrop/i18n/currency-format";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { FreshnessIndicator } from "@/features/comparison/freshness-indicator";
import { Price } from "@staydrop/ui/price-display";
import { Badge, PostBookingClassBadge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";

export interface PostBookingComparisonTableProps {
  observations: Observation[];
  originalTotal: DecimalString | null;
  currency: string;
  className?: string;
}

const POST_BOOKING_GROUPS: Array<{
  key: PostBookingClass;
  heading: string;
  description: string;
}> = [
  {
    key: "EXACT_MATCH",
    heading: "Exact Match offers",
    description:
      "Verified matches across confirmed property, dates, occupancy, room, meal, payment, and refundability.",
  },
  {
    key: "COMPARABLE_ALTERNATIVE",
    heading: "Comparable Alternatives",
    description:
      "Rates for the same stay with material differences (for example non-refundable vs refundable or meal exclusion). Never counted as verified drops.",
  },
  {
    key: "NOT_COMPARABLE",
    heading: "Not Comparable",
    description:
      "Different room grades or unverifiable terms excluded from savings claims.",
  },
];

const ALL_COMPARISON_FIELD_ORDER: Array<{
  field: ComparisonFieldOutcome["field"];
  label: string;
}> = [
  { field: "property", label: "Property" },
  { field: "dates", label: "Dates" },
  { field: "occupancy", label: "Occupancy" },
  { field: "room", label: "Room & bed" },
  { field: "meal_plan", label: "Meal plan" },
  { field: "cancellation", label: "Cancellation" },
  { field: "payment", label: "Payment" },
  { field: "price", label: "Price" },
  { field: "availability", label: "Availability" },
];

function FieldOutcomesGrid({
  outcomes,
}: {
  outcomes?: ComparisonFieldOutcome[];
}) {
  if (!outcomes || outcomes.length === 0) {
    return (
      <p className="text-xs text-[var(--sd-muted)]">
        No per-field comparison breakdown attached by backend for this observation.
      </p>
    );
  }

  const byField = new Map<string, ComparisonFieldOutcome>();
  for (const item of outcomes) {
    byField.set(item.field, item);
  }

  return (
    <dl className="grid gap-2.5 sm:grid-cols-3">
      {ALL_COMPARISON_FIELD_ORDER.map(({ field, label }) => {
        const entry = byField.get(field);
        if (!entry) return null;
        return (
          <div
            key={field}
            className={cn(
              "rounded-[var(--sd-radius-sm)] border p-2.5 text-xs",
              entry.equivalent === false
                ? "border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)]"
                : "border-[var(--sd-border)] bg-[var(--sd-surface)]",
            )}
          >
            <dt className="flex items-center justify-between gap-1 font-medium text-[var(--sd-ink)]">
              <span>{label}</span>
              {entry.equivalent === true ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[var(--sd-success-fg)]"
                  aria-hidden="true"
                />
              ) : entry.equivalent === false ? (
                <AlertTriangle
                  className="h-3.5 w-3.5 shrink-0 text-[var(--sd-warning-fg)]"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className="h-3.5 w-3.5 shrink-0 text-[var(--sd-muted)]"
                  aria-hidden="true"
                />
              )}
            </dt>
            <dd className="mt-1 text-[var(--sd-muted)]">{entry.summary}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function deriveObservationDifferences(obs: Observation): string[] {
  if (obs.differences_summary && obs.differences_summary.length > 0) {
    return obs.differences_summary;
  }
  const nonEq = (obs.field_outcomes ?? [])
    .filter((o) => o.equivalent !== true)
    .map((o) => o.summary);
  return nonEq;
}

export function PostBookingComparisonTable({
  observations,
  originalTotal,
  currency,
  className,
}: PostBookingComparisonTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (observations.length === 0) {
    return (
      <section
        aria-label="Post-booking rate comparisons"
        className={cn(
          "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5",
          className,
        )}
      >
        <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
          Post-booking offer comparisons
        </h2>
        <p className="mt-2 text-sm text-[var(--sd-muted)]">
          No comparison offers have been observed for this reservation yet. Confirmed
          rate observations will appear grouped as Exact Match, Comparable Alternative,
          or Not Comparable once monitoring checks complete.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Post-booking rate comparisons"
      className={cn("space-y-6", className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-normal text-[var(--sd-ink)]">
            Post-booking offer comparisons
          </h2>
          <p className="text-xs text-[var(--sd-muted)]">
            Offers are classified server-side. Comparable Alternatives with non-refundable
            or reduced terms are never grouped with Exact Match offers.
          </p>
        </div>
        {originalTotal ? (
          <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            Your confirmed total: {formatMoney(originalTotal, currency)}
          </span>
        ) : null}
      </div>

      {POST_BOOKING_GROUPS.map((group) => {
        const groupRows = observations.filter(
          (obs) => obs.post_booking_class === group.key,
        );
        if (groupRows.length === 0) return null;

        return (
          <div
            key={group.key}
            className="space-y-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <PostBookingClassBadge classification={group.key} />
                <h3 className="text-base font-semibold text-[var(--sd-ink)]">
                  {group.heading}
                </h3>
              </div>
              <p className="text-xs text-[var(--sd-muted)]">{group.description}</p>
            </div>

            {/* Desktop Wide Table */}
            <div
              role="region"
              aria-label={`${group.heading} comparison table (horizontally scrollable)`}
              tabIndex={0}
              className="hidden overflow-x-auto rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] md:block"
            >
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">{group.heading}</caption>
                <thead>
                  <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-paper)] text-[var(--sd-ink)]">
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Provider & time
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Total payable
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Room & meal
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Cancellation & payment
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Freshness & status
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Differences
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 text-right font-semibold">
                      Fields
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {groupRows.map((obs) => {
                    const isOpen = expandedId === obs.observation_id;
                    const diffs = deriveObservationDifferences(obs);

                    return (
                      <Fragment key={obs.observation_id}>
                        <tr
                          className="border-b border-[var(--sd-border)] last:border-b-0"
                        >
                          <td className="px-3.5 py-3 align-top">
                            <p className="font-semibold text-[var(--sd-ink)]">
                              {obs.provider}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--sd-muted)]">
                              {formatScheduleTimeIST(obs.observed_at)}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 align-top">
                            <Price
                              total={obs.price.total}
                              currency={obs.price.currency}
                              totalComplete={obs.price.total_complete}
                              basis={
                                obs.price.basis === "per_night"
                                  ? "per_night"
                                  : "full_stay"
                              }
                              size="sm"
                            />
                          </td>
                          <td className="px-3.5 py-3 align-top text-[var(--sd-ink)]">
                            <p>{obs.room.name}</p>
                            <p className="mt-0.5 text-[var(--sd-muted)]">
                              {obs.meal_plan ?? "Meal unconfirmed"}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 align-top text-[var(--sd-ink)]">
                            <p>
                              {obs.cancellation.refundable === true
                                ? "Refundable"
                                : obs.cancellation.refundable === false
                                  ? "Non-refundable"
                                  : "Unknown"}
                            </p>
                            <p className="mt-0.5 text-[var(--sd-muted)]">
                              {obs.payment.description ?? obs.payment.type}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 align-top space-y-1.5">
                            <FreshnessIndicator
                              observedAt={obs.observed_at}
                              expiresAt={obs.expires_at}
                              availability={obs.availability}
                            />
                            {obs.comparison_status_note ? (
                              <Badge tone="warning">
                                {obs.comparison_status_note}
                              </Badge>
                            ) : null}
                          </td>
                          <td className="px-3.5 py-3 align-top text-[var(--sd-ink)]">
                            {diffs.length === 0 ? (
                              <span className="text-[var(--sd-success-fg)]">
                                No material differences
                              </span>
                            ) : (
                              <ul className="list-disc space-y-0.5 pl-4 text-[var(--sd-warning-fg)]">
                                {diffs.map((d, idx) => (
                                  <li key={idx}>{d}</li>
                                ))}
                              </ul>
                            )}
                          </td>
                          <td className="px-3.5 py-3 text-right align-top">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() =>
                                setExpandedId(isOpen ? null : obs.observation_id)
                              }
                              className="inline-flex min-h-11 md:min-h-9 items-center gap-1 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2.5 text-xs font-medium text-[var(--sd-teal)] hover:bg-[var(--sd-paper-subtle)]"
                            >
                              {isOpen ? "Hide" : "Inspect"}
                              {isOpen ? (
                                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </td>
                        </tr>
                        {isOpen ? (
                          <tr
                            key={`${obs.observation_id}-details`}
                            className="border-b border-[var(--sd-border)] bg-[var(--sd-paper)]"
                          >
                            <td colSpan={7} className="px-4 py-3.5">
                              <FieldOutcomesGrid outcomes={obs.field_outcomes} />
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Differences-First Cards */}
            <ul className="space-y-3 md:hidden">
              {groupRows.map((obs) => {
                const isOpen = expandedId === obs.observation_id;
                const diffs = deriveObservationDifferences(obs);

                return (
                  <li
                    key={obs.observation_id}
                    className="space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5"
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
                      <FreshnessIndicator
                        observedAt={obs.observed_at}
                        expiresAt={obs.expires_at}
                        availability={obs.availability}
                      />
                      {obs.comparison_status_note ? (
                        <Badge tone="warning">{obs.comparison_status_note}</Badge>
                      ) : null}
                    </div>

                    {/* Differences first */}
                    <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-2.5 text-xs">
                      <p className="font-medium text-[var(--sd-ink)]">
                        {diffs.length === 0
                          ? "Exact Match across confirmed terms"
                          : "Material differences:"}
                      </p>
                      {diffs.length > 0 ? (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--sd-warning-fg)]">
                          {diffs.map((d, idx) => (
                            <li key={idx}>{d}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedId(isOpen ? null : obs.observation_id)}
                      className="inline-flex min-h-11 w-full items-center justify-between rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 text-xs font-medium text-[var(--sd-teal)]"
                    >
                      <span>{isOpen ? "Hide field breakdown" : "Inspect 9 comparison fields"}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    {isOpen ? <FieldOutcomesGrid outcomes={obs.field_outcomes} /> : null}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
