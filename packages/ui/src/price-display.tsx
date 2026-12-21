import { AlertTriangle } from "lucide-react";
import type { DecimalString, PriceBasis } from "@staydrop/contracts/offer.schema";
import { formatMoney } from "@staydrop/i18n/currency-format";
import { cn } from "./typography";

export interface PriceProps {
  total: DecimalString | null | undefined;
  currency?: string;
  totalComplete?: boolean;
  referenceTotal?: DecimalString | null;
  basis?: PriceBasis;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const BASIS_LABEL: Record<PriceBasis, string> = {
  full_stay: "Full-stay total",
  per_night: "Per night",
  per_room: "Per room",
};

export function Price({
  total,
  currency = "INR",
  totalComplete = true,
  referenceTotal = null,
  basis = "full_stay",
  size = "md",
  className,
}: PriceProps) {
  const hasCompleteTotal = Boolean(totalComplete && total !== null && total !== undefined);
  const formattedTotal = formatMoney(total, currency);
  const formattedReference =
    referenceTotal !== null && referenceTotal !== undefined
      ? formatMoney(referenceTotal, currency)
      : null;

  const sizeClass =
    size === "lg"
      ? "text-2xl font-semibold"
      : size === "sm"
        ? "text-sm font-medium"
        : "text-lg font-semibold";

  return (
    <div className={cn("inline-flex flex-col items-start gap-0.5", className)}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span
          className={cn(
            "font-mono tabular-nums tracking-tight text-[var(--sd-ink)]",
            sizeClass,
          )}
        >
          {formattedTotal}
        </span>
        {formattedReference && (
          <span className="font-mono tabular-nums text-xs text-[var(--sd-muted)] line-through">
            <span className="sr-only">Original price </span>
            {formattedReference}
          </span>
        )}
      </div>

      {!hasCompleteTotal ? (
        <span className="inline-flex items-center gap-1 rounded-[var(--sd-radius-sm)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-1.5 py-0.5 text-xs font-medium text-[var(--sd-warning-fg)]">
          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Incomplete total</span>
        </span>
      ) : (
        <span className="text-xs text-[var(--sd-muted)]">{BASIS_LABEL[basis]}</span>
      )}
    </div>
  );
}
