import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StayDropApiError } from "@staydrop/api-client/errors";
import { assertSafeHttpsRedirectUrl } from "@staydrop/api-client/offers";
import type { ProviderRun } from "@staydrop/contracts/provider-coverage.schema";
import {
  createFixtureHotelResult,
  createFixtureHotelResultsList,
} from "@staydrop/testkit/hotel-factory";
import { createFixtureComparisonItems } from "@staydrop/testkit/offer-factory";
import { previewFixtureAdapter } from "@staydrop/testkit/provider-mock";
import {
  HotelComparisonView,
  OfferComparisonTable,
} from "@/features/comparison/offer-comparison-table";
import { HotelResultCard } from "@/features/hotels/hotel-summary";
import { ProviderCoveragePanel } from "@/features/search/provider-coverage-panel";
import { SearchResultsView } from "@/features/search/results-list";

const mockReplace = vi.fn();
let mockQueryString = "q=Jaipur&type=destination&checkIn=2027-01-15&checkOut=2027-01-18&rooms=1&adults=2&children=0";

vi.mock("next/navigation", () => ({
  usePathname: () => "/searches/srch-preview-001",
  useSearchParams: () => new URLSearchParams(mockQueryString),
  useRouter: () => ({ push: vi.fn(), replace: mockReplace, refresh: vi.fn() }),
}));

describe("HotelResultCard & ProviderCoveragePanel (Prompt 07)", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders hotel card with indicative total, incomplete total state, and no fabricated ratings", () => {
    const completeHotel = createFixtureHotelResult({ best_total_basis_label: null });
    const incompleteHotel = createFixtureHotelResultsList()[2]!;

    render(
      createElement(
        "div",
        null,
        createElement(HotelResultCard, {
          hotel: completeHotel,
          searchId: "srch-1",
        }),
        createElement(HotelResultCard, {
          hotel: incompleteHotel,
          searchId: "srch-1",
        }),
      ),
    );

    expect(screen.getByText("Sample Courtyard Jaipur")).toBeTruthy();
    expect(screen.getByText("₹12,400")).toBeTruthy();
    expect(screen.getByText("Incomplete total")).toBeTruthy();
    expect(screen.queryByText(/cheapest/i)).toBeNull();
    expect(screen.queryByText(/stars|reviews|rating/i)).toBeNull();
    const compareLinks = screen.getAllByRole("link", { name: /Compare offers/i });
    expect(compareLinks[0]?.getAttribute("href")).toBe(
      "/searches/srch-1/hotels/00000000-0000-4000-8000-000000000101",
    );
  });

  it("renders one line per queried provider run with honest coverage states", () => {
    const runs: ProviderRun[] = [
      {
        id: "r1",
        provider: "provider_a",
        outcome: "Success",
        coverage_status: "checked",
        started_at: "2026-12-20T09:29:00Z",
        finished_at: "2026-12-20T09:30:00Z",
        error_code: null,
        message: null,
      },
      {
        id: "r2",
        provider: "provider_b",
        outcome: "RateLimited",
        coverage_status: "rate_limited",
        started_at: "2026-12-20T09:29:00Z",
        finished_at: "2026-12-20T09:30:00Z",
        error_code: "429",
        message: "Quota reached",
      },
      {
        id: "r3",
        provider: "provider_c",
        outcome: "Failed",
        coverage_status: "inconclusive",
        started_at: "2026-12-20T09:29:00Z",
        finished_at: "2026-12-20T09:30:00Z",
        error_code: "TIMEOUT",
        message: "Timed out",
      },
    ];

    render(createElement(ProviderCoveragePanel, { providerRuns: runs }));
    expect(screen.getByText("Source coverage (3 sources queried)")).toBeTruthy();
    expect(screen.getByText("Checked")).toBeTruthy();
    expect(screen.getByText("Rate-limited")).toBeTruthy();
    expect(screen.getByText("Inconclusive")).toBeTruthy();
  });
});

describe("SearchResultsView partial, unavailable, and rate-limited states", () => {
  afterEach(() => {
    cleanup();
    mockReplace.mockReset();
    mockQueryString = "q=Jaipur&type=destination&checkIn=2027-01-15&checkOut=2027-01-18&rooms=1&adults=2&children=0";
    vi.unstubAllEnvs();
  });

  it("renders partial results from fixtures with PreviewBadge, coverage panel, and refresh quota dialog", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");

    render(
      createElement(SearchResultsView, {
        searchId: "srch-preview-001",
        fetchResults: (id, q) => previewFixtureAdapter.getSearchResults(id, q),
        fetchSearch: async (id) => ({
          search_id: id,
          criteria: {
            query: { type: "destination", value: "Jaipur" },
            stay: { check_in: "2027-01-15", check_out: "2027-01-18" },
            occupancy: { rooms: 1, adults: 2, children: 0, child_ages: [] },
            currency: "INR",
          },
          status: "completed",
          created_at: "2026-12-20T09:29:58Z",
          expires_at: "2026-12-20T09:59:58Z",
          provider_runs: [],
          is_preview: true,
        }),
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Sample Courtyard Jaipur")).toBeTruthy();
    });

    expect(screen.getByText("Illustrative Preview: not live data")).toBeTruthy();
    expect(screen.getByText(/Some authorised providers did not return complete results/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Refresh/i }));
    expect(screen.getByText(/Re-run live provider search/i)).toBeTruthy();
  });

  it("renders NoLiveSource unavailable state and rate-limited error state cleanly", async () => {
    const { rerender } = render(
      createElement(SearchResultsView, {
        searchId: "srch-none",
        fetchResults: async (id) => ({
          search_id: id,
          status: "no_live_source",
          results: [],
          provider_runs: [
            {
              id: "r1",
              provider: "provider_a",
              outcome: "Unsupported",
              coverage_status: "unsupported",
              started_at: "2026-12-20T09:00:00Z",
              finished_at: "2026-12-20T09:00:01Z",
              error_code: "DISABLED",
              message: null,
            },
          ],
          no_live_source: {
            kind: "NO_LIVE_SOURCE",
            reason: "No India hotel rate source is enabled.",
          },
        }),
        fetchSearch: async () => {
          throw new Error("skip");
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("No live hotel rate source enabled")).toBeTruthy();
    });

    rerender(
      createElement(SearchResultsView, {
        searchId: "srch-rate-limited",
        fetchResults: async () => {
          throw new StayDropApiError(
            {
              code: "RATE_LIMITED",
              message: "Upstream quota reached; try again shortly.",
              retryable: true,
              correlation_id: "corr-429",
            },
            429,
          );
        },
        fetchSearch: async () => {
          throw new Error("skip");
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Provider rate limit reached")).toBeTruthy();
    });
  });
});

describe("Hotel offer comparison grouping, incomplete totals, and safe click-out (Prompt 08)", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("separates Equivalent Rate, Different/Comparable, and Insufficient Data groups and excludes incomplete totals from winner highlight", () => {
    const items = createFixtureComparisonItems();
    render(
      createElement(OfferComparisonTable, {
        items,
        lowestEquivalentOfferId: "offer-incomplete-total",
        onSelectOfferDetails: vi.fn(),
        onClickout: vi.fn(),
      }),
    );

    expect(screen.getByText("Equivalent Rate (2)")).toBeTruthy();
    expect(screen.getByText("Different / Comparable Rate (1)")).toBeTruthy();
    expect(screen.getByText("Insufficient Data (1)")).toBeTruthy();
    expect(screen.queryByText("Lowest equivalent total")).toBeNull();
    expect(screen.queryByText(/Exact Match/i)).toBeNull();
    expect(
      screen.getByRole("region", {
        name: /Equivalent Rate comparison table \(horizontally scrollable\)/i,
      }).getAttribute("tabindex"),
    ).toBe("0");
  });

  it("rejects non-HTTPS redirect URLs and opens only validated HTTPS server targets", async () => {
    expect(() => assertSafeHttpsRedirectUrl("javascript:alert(1)")).toThrow();
    expect(() => assertSafeHttpsRedirectUrl("http://insecure.example.com")).toThrow();
    expect(assertSafeHttpsRedirectUrl("https://provider-a.example.com/book")).toBe(
      "https://provider-a.example.com/book",
    );

    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");
    const openSpy = vi.fn();
    vi.stubGlobal("open", openSpy);

    render(
      createElement(HotelComparisonView, {
        searchId: "srch-preview-001",
        hotelId: "00000000-0000-4000-8000-000000000101",
        fetchComparison: (sId, hId, sort) =>
          previewFixtureAdapter.getComparison(sId, hId, sort),
        clickoutFn: (req) => previewFixtureAdapter.createClickout(req.offer_id),
      }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Sample Courtyard Jaipur" }),
      ).toBeTruthy();
    });

    expect(screen.getAllByText("Lowest equivalent total").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/Total incomplete: missing Taxes, Mandatory fees, Full-stay total/i).length,
    ).toBeGreaterThanOrEqual(1);

    const selectButtons = screen.getAllByRole("button", { name: /Select/i });
    fireEvent.click(selectButtons[0]!);

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        "https://provider-a.example.com/checkout/offer-equiv-refundable",
        "_blank",
        "noopener,noreferrer",
      );
    });

    expect(
      screen.getByRole("link", {
        name: /Booked\? Add your reservation to track price changes/i,
      }),
    ).toBeTruthy();
  });
});
