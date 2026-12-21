"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown } from "lucide-react";
import type { OfferPrice } from "@staydrop/contracts/offer.schema";
import { formatMoney } from "@staydrop/i18n/currency-format";
import { cn } from "@staydrop/ui/button";

export function getMissingPriceComponents(price: OfferPrice): string[] {
  const missing: string[] = [];
  if (price.base === null) missing.push("Base rate");
  if (price.taxes === null) missing.push("Taxes");
  if (price.mandatory_fees === null) missing.push("Mandatory fees");
  if (price.total === null) missing.push("Full-stay total");
  return missing;
}

export function PriceBreakdown({
  price,
  currency,
  defaultExpanded = false,
  className,
}: {
  price: OfferPrice;
  currency: string;
  defaultExpanded?: boolean;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const missing = getMissingPriceComponents(price);
  const isComplete = price.total_complete && price.total !== null && missing.length === 0;

  return (
    <div className={cn("space-y-1.5 text-xs", className)}>
      {!isComplete && (
        <p className="inline-flex items-center gap-1 font-medium text-[var(--sd-warning-fg)]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Total incomplete
            {missing.length > 0 ? `: missing ${missing.join(", ")}` : ""}
          </span>
        </p>
      )}

      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex min-h-11 sm:min-h-8 items-center gap-1 font-medium text-[var(--sd-teal)] hover:underline"
      >
        <span>{expanded ? "Hide breakdown" : "Fee breakdown"}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 transition-transform",
            expanded && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <dl className="space-y-1 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-2.5">
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--sd-muted)]">Base stay</dt>
            <dd className="font-mono tabular-nums text-[var(--sd-ink)]">
              {price.base !== null ? formatMoney(price.base, currency) : "Missing"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--sd-muted)]">Taxes</dt>
            <dd className="font-mono tabular-nums text-[var(--sd-ink)]">
              {price.taxes !== null ? formatMoney(price.taxes, currency) : "Missing"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--sd-muted)]">Mandatory fees</dt>
            <dd className="font-mono tabular-nums text-[var(--sd-ink)]">
              {price.mandatory_fees !== null
                ? formatMoney(price.mandatory_fees, currency)
                : "Missing"}
            </dd>
          </div>
          {price.optional_charges !== undefined && price.optional_charges !== null && (
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--sd-muted)]">Optional charges</dt>
              <dd className="font-mono tabular-nums text-[var(--sd-muted)]">
                {formatMoney(price.optional_charges, currency)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t border-[var(--sd-border)] pt-1 font-semibold">
            <dt className="text-[var(--sd-ink)]">Total payable</dt>
            <dd className="font-mono tabular-nums text-[var(--sd-ink)]">
              {isComplete ? formatMoney(price.total, currency) : "Incomplete"}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}
