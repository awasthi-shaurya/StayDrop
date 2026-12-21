"use client";

import { useEffect, useState } from "react";
import type {
  ComparisonFieldOutcome,
  PreBookingComparisonItem,
} from "@staydrop/contracts/comparison.schema";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { formatMoney } from "@staydrop/i18n/currency-format";
import { Drawer } from "@staydrop/ui/dialog";
import { PreBookingClassBadge } from "@staydrop/ui/status-badge";
import { FreshnessIndicator } from "./freshness-indicator";
import { PriceBreakdown } from "./price-breakdown";

export function RateDifferences({
  outcomes,
}: {
  outcomes: ComparisonFieldOutcome[];
}) {
  const nonEquivalent = outcomes.filter((o) => o.equivalent !== true);
  const items = nonEquivalent.length > 0 ? nonEquivalent : outcomes;

  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="space-y-1 text-xs text-[var(--sd-muted)]">
      {items.map((item) => (
        <li key={`${item.field}-${item.reason_code}`}>
          <span className="font-medium text-[var(--sd-ink)] capitalize">
            {item.field.replace("_", " ")}:
          </span>{" "}
          <span>{item.summary}</span>
        </li>
      ))}
    </ul>
  );
}

export function OfferDetailsDrawer({
  item,
  open,
  onOpenChange,
}: {
  item: PreBookingComparisonItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (!item) {
    return null;
  }

  const { offer } = item;

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={`${offer.provider} — Offer details`}
      side={isMobile ? "bottom" : "right"}
    >
      <div className="space-y-5 pb-6 text-sm text-[var(--sd-ink)]">
        <div className="flex flex-wrap items-center gap-2">
          <PreBookingClassBadge
            classification={item.classification}
            availabilityState={item.availability_state}
          />
          <FreshnessIndicator
            observedAt={offer.observed_at}
            expiresAt={offer.expires_at}
            availability={offer.availability}
            isStale={offer.is_stale}
            availabilityState={item.availability_state}
          />
        </div>

        <section className="space-y-1.5 border-t border-[var(--sd-border)] pt-4">
          <h3 className="text-xs font-semibold text-[var(--sd-muted)]">Room &amp; meal</h3>
          <p className="font-medium">{offer.room.name}</p>
          {offer.room.bed && (
            <p className="text-xs text-[var(--sd-muted)]">Bed: {offer.room.bed}</p>
          )}
          <p className="text-xs text-[var(--sd-muted)]">
            Meals: {offer.meal_plan ?? "Not specified"}
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[var(--sd-border)] pt-4">
          <h3 className="text-xs font-semibold text-[var(--sd-muted)]">
            Cancellation policy &amp; deadline
          </h3>
          <p className="text-xs leading-relaxed">
            {offer.cancellation.policy_text ?? "Policy text not supplied by source."}
          </p>
          <p className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            Refundable:{" "}
            {offer.cancellation.refundable === null
              ? "Unknown"
              : offer.cancellation.refundable
                ? "Yes"
                : "No"}
            {offer.cancellation.deadline
              ? ` · Deadline: ${formatScheduleTimeIST(offer.cancellation.deadline)}`
              : ""}
            {offer.cancellation.timezone ? ` (${offer.cancellation.timezone})` : ""}
          </p>
          {offer.cancellation.penalty_amount && (
            <p className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
              Penalty: {formatMoney(offer.cancellation.penalty_amount, offer.currency)}
            </p>
          )}
        </section>

        <section className="space-y-1.5 border-t border-[var(--sd-border)] pt-4">
          <h3 className="text-xs font-semibold text-[var(--sd-muted)]">Payment terms</h3>
          <p className="text-xs">
            {offer.payment.description ?? offer.payment.type.replace("_", " ")}
          </p>
        </section>

        <section className="space-y-2 border-t border-[var(--sd-border)] pt-4">
          <h3 className="text-xs font-semibold text-[var(--sd-muted)]">Price breakdown</h3>
          <PriceBreakdown price={offer.price} currency={offer.currency} defaultExpanded />
        </section>

        <section className="space-y-1.5 border-t border-[var(--sd-border)] pt-4">
          <h3 className="text-xs font-semibold text-[var(--sd-muted)]">
            Source evidence &amp; comparison rule ({item.rule_version})
          </h3>
          <p className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            Offer ref: {offer.provider_offer_id}
          </p>
          <p className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            Observed: {formatScheduleTimeIST(offer.observed_at)}
            {offer.expires_at ? ` · Expires: ${formatScheduleTimeIST(offer.expires_at)}` : ""}
          </p>
          <RateDifferences outcomes={item.field_outcomes} />
        </section>
      </div>
    </Drawer>
  );
}
