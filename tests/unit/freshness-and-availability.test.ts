import { describe, expect, it } from "vitest";
import { mapProviderOutcomeToCoverage } from "@staydrop/api-client/offers";
import type { ProviderRunOutcome } from "@staydrop/contracts/provider-coverage.schema";
import { deriveFreshnessState } from "@/features/comparison/freshness-indicator";

describe("mapProviderOutcomeToCoverage", () => {
  const cases: Array<[ProviderRunOutcome, string]> = [
    ["Success", "checked"],
    ["Partial", "inconclusive"],
    ["NoInventory", "no_inventory"],
    ["Unavailable", "unavailable"],
    ["RateLimited", "rate_limited"],
    ["Failed", "inconclusive"],
    ["Unsupported", "unsupported"],
  ];

  it.each(cases)("maps %s to %s", (outcome, expected) => {
    expect(mapProviderOutcomeToCoverage(outcome)).toBe(expected);
  });
});

describe("deriveFreshnessState", () => {
  const now = new Date("2026-12-20T10:00:00Z");

  it("derives Fresh, Stale, and Unavailable accurately without calling stale offers live", () => {
    expect(
      deriveFreshnessState({
        observedAt: "2026-12-20T09:50:00Z",
        expiresAt: "2026-12-20T10:15:00Z",
        availability: "available",
        now,
      }),
    ).toBe("Fresh");

    expect(
      deriveFreshnessState({
        observedAt: "2026-12-20T09:00:00Z",
        expiresAt: "2026-12-20T09:45:00Z",
        availability: "available",
        now,
      }),
    ).toBe("Stale");

    expect(
      deriveFreshnessState({
        observedAt: "2026-12-20T09:55:00Z",
        expiresAt: null,
        availability: "available",
        availabilityState: "UNAVAILABLE_OR_STALE",
        now,
      }),
    ).toBe("Stale");

    expect(
      deriveFreshnessState({
        observedAt: "2026-12-20T09:55:00Z",
        expiresAt: null,
        availability: "unavailable",
        now,
      }),
    ).toBe("Unavailable");
  });
});
