import type { DecimalString } from "@staydrop/contracts/offer.schema";

export interface FormatINROptions {
  showZeroDecimals?: boolean;
  fallback?: string;
}

const DECIMAL_PATTERN = /^(-)?(\d+)(?:\.(\d+))?$/;

function groupIndianDigits(integerPart: string): string {
  const trimmed = integerPart.replace(/^0+(?=\d)/, "");
  if (trimmed.length <= 3) {
    return trimmed;
  }
  const lastThree = trimmed.slice(-3);
  const remaining = trimmed.slice(0, -3);
  const pairs: string[] = [];
  for (let i = remaining.length; i > 0; i -= 2) {
    const start = Math.max(0, i - 2);
    pairs.unshift(remaining.slice(start, i));
  }
  return `${pairs.join(",")},${lastThree}`;
}

/**
 * Formats a decimal string in Indian Rupee grouping (e.g., "105000" -> "₹1,05,000",
 * "1234567.5" -> "₹12,34,567.50") using pure string manipulation and zero floating-point arithmetic.
 */
export function formatINR(
  amount: DecimalString | null | undefined,
  options: FormatINROptions = {},
): string {
  const { showZeroDecimals = false, fallback = "—" } = options;
  if (amount === null || amount === undefined) {
    return fallback;
  }

  const normalized = amount.trim();
  const match = DECIMAL_PATTERN.exec(normalized);
  if (!match) {
    return fallback;
  }

  const sign = match[1] ? "-" : "";
  const intPart = match[2] ?? "0";
  const rawFrac = match[3] ?? "";

  const groupedInt = groupIndianDigits(intPart);
  const hasNonZeroFraction = /[1-9]/.test(rawFrac);

  if (!hasNonZeroFraction && !showZeroDecimals) {
    return `${sign}₹${groupedInt}`;
  }

  const paddedFrac = rawFrac.length === 0 ? "00" : rawFrac.length === 1 ? `${rawFrac}0` : rawFrac;
  return `${sign}₹${groupedInt}.${paddedFrac}`;
}

export function formatMoney(
  amount: DecimalString | null | undefined,
  currency: string,
  options: FormatINROptions = {},
): string {
  if (currency.toUpperCase() === "INR") {
    return formatINR(amount, options);
  }
  if (amount === null || amount === undefined) {
    return options.fallback ?? "—";
  }
  const normalized = amount.trim();
  if (!DECIMAL_PATTERN.test(normalized)) {
    return options.fallback ?? "—";
  }
  return `${currency.toUpperCase()} ${normalized}`;
}
