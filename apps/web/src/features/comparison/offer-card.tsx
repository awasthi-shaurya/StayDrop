"use client";

import { CheckCircle2, ExternalLink, Info } from "lucide-react";
import type { PreBookingComparisonItem } from "@staydrop/contracts/comparison.schema";
import { Button, cn } from "@staydrop/ui/button";
import { Price } from "@staydrop/ui/price-display";
import { Badge, PreBookingClassBadge } from "@staydrop/ui/status-badge";
import { FreshnessIndicator } from "./freshness-indicator";
import { PriceBreakdown } from "./price-breakdown";
import { RateDifferences } from "./rate-differences";

export function OfferCard({
  item,
  isLowestEquivalent = false,
  clickoutPending = false,
  onSelectOfferDetails,
  onClickout,
}: {
  item: PreBookingComparisonItem;
  isLowestEquivalent?: boolean;
  clickoutPending?: boolean;
  onSelectOfferDetails: (item: PreBookingComparisonItem) => void;
  onClickout: (offerId: string) => void;
}) {
  const { offer } = item;
  const totalComplete = offer.price.total_complete && offer.price.total !== null;
  const highlightEligible =
    isLowestEquivalent &&
    item.classification === "EQUIVALENT_RATE" &&
    totalComplete;

  return (
    <article
      className={cn(
        "space-y-4 rounded-[var(--sd-radius-lg)] border bg-[var(--sd-surface)] p-4 shadow-[var(--sd-shadow-xs)]",
        highlightEligible
          ? "border-[var(--sd-teal)] bg-[var(--sd-info-bg)]/35"
          : "border-[var(--sd-border)]",
      )}
    >
      {/* Top: Total first on mobile + provider + classification */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sd-border)] pb-3">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-[var(--sd-ink)]">{offer.provider}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {highlightEligible && (
              <Badge
                tone="verified"
                icon={<CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              >
                Lowest equivalent total
              </Badge>
            )}
            <PreBookingClassBadge
              classification={item.classification}
              availabilityState={item.availability_state}
            />
          </div>
        </div>

        <Price
          total={offer.price.total}
          currency={offer.currency}
          totalComplete={totalComplete}
          basis={offer.price.basis}
          size="lg"
        />
      </div>

      {/* Critical terms (no hidden fields on mobile) */}
      <dl className="grid grid-cols-1 gap-2 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sd-muted)]">Room &amp; bed</dt>
          <dd className="text-right font-medium text-[var(--sd-ink)]">
            {offer.room.name}
            {offer.room.bed ? ` · ${offer.room.bed}` : ""}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sd-muted)]">Meals</dt>
          <dd className="text-right text-[var(--sd-ink)]">
            {offer.meal_plan ?? "Not specified"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sd-muted)]">Cancellation</dt>
          <dd className="text-right text-[var(--sd-ink)]">
            {offer.cancellation.refundable === null
              ? "Unknown"
              : offer.cancellation.refundable
                ? "Refundable"
                : "Non-refundable"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sd-muted)]">Payment</dt>
          <dd className="text-right text-[var(--sd-ink)]">
            {offer.payment.description ?? offer.payment.type.replace("_", " ")}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sd-muted)]">Availability</dt>
          <dd className="text-right capitalize text-[var(--sd-ink)]">{offer.availability}</dd>
        </div>
      </dl>

      <FreshnessIndicator
        observedAt={offer.observed_at}
        expiresAt={offer.expires_at}
        availability={offer.availability}
        isStale={offer.is_stale}
        availabilityState={item.availability_state}
      />

      <PriceBreakdown price={offer.price} currency={offer.currency} />

      {item.field_outcomes.length > 0 && (
        <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-2.5">
          <p className="mb-1 text-xs font-semibold text-[var(--sd-ink)]">Differences</p>
          <RateDifferences outcomes={item.field_outcomes} />
        </div>
      )}

      <div className="flex flex-col gap-2 pt-1 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => onSelectOfferDetails(item)}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Offer details</span>
        </Button>

        <Button
          type="button"
          variant="primary"
          size="sm"
          loading={clickoutPending}
          disabled={offer.availability === "unavailable"}
          className="flex-1"
          onClick={() => onClickout(offer.offer_id)}
        >
          <span>Open {offer.provider}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>

      {item.affiliate_disclosure && (
        <p className="text-xs text-[var(--sd-muted)]">{item.affiliate_disclosure}</p>
      )}
    </article>
  );
}
