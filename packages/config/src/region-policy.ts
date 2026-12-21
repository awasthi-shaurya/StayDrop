export const MVP_MARKET_COUNTRY = "IN" as const;
export const MVP_DEFAULT_CURRENCY = "INR" as const;
export const MVP_DEFAULT_TIMEZONE = "Asia/Kolkata" as const;

const UNSUPPORTED_FOREIGN_DESTINATIONS = [
  "london",
  "paris",
  "new york",
  "dubai",
  "singapore",
  "bangkok",
  "tokyo",
  "bali",
  "phuket",
  "sydney",
  "toronto",
  "rome",
  "barcelona",
  "amsterdam",
  "zurich",
  "maldives",
  "united states",
  "united kingdom",
  "uk",
  "usa",
  "uae",
  "thailand",
  "france",
  "italy",
  "japan",
  "australia",
] as const;

export function isUnsupportedNonIndiaQuery(query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return false;
  return UNSUPPORTED_FOREIGN_DESTINATIONS.some(
    (place) =>
      normalized === place ||
      normalized.endsWith(`, ${place}`) ||
      normalized.includes(`${place},`),
  );
}
