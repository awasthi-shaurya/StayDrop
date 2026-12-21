// ISOLATED DEV FIXTURE ADAPTER
// ---------------------------------------------------------------------------
// LAUNCH GATE NOTICE: This fixture adapter does NOT satisfy the PRD v4.0 /
// SRD v4.0 provider-readiness launch gate. It is active ONLY when
// NEXT_PUBLIC_PREVIEW_FIXTURES === "true" and must NEVER be imported by
// production application or api-client paths.
// ---------------------------------------------------------------------------

import type { AlertListQuery, AlertListResponse } from "@staydrop/contracts/alert.schema";
import type {
  Booking,
  BookingConfirmInput,
  BookingConfirmResponse,
  BookingListQuery,
  BookingListResponse,
  BookingUrlResponse,
} from "@staydrop/contracts/booking.schema";
import type { ClickoutResponse } from "@staydrop/contracts/clickout.schema";
import type { ComparisonResponse } from "@staydrop/contracts/comparison.schema";
import type {
  ExtractionResult,
  UploadUrlResponse,
} from "@staydrop/contracts/document-extraction.schema";
import type {
  PriceHistoryQuery,
  PriceHistoryResponse,
} from "@staydrop/contracts/monitoring.schema";
import type { ProviderRun } from "@staydrop/contracts/provider-coverage.schema";
import type { SearchCriteria } from "@staydrop/contracts/search-request.schema";
import type {
  Search,
  SearchResultsQuery,
  SearchResultsResponse,
  SearchSortOption,
} from "@staydrop/contracts/search-result.schema";
import {
  createFixtureAlertsListResponse,
  createFixtureBookingDetailScenario,
  createFixtureBookingsPageResponse,
  createFixtureConfirmResponse,
  createFixtureDashboardBookingsList,
  createFixtureExtractionScenario,
  createFixtureMultiProviderHistoryScenario,
  createFixtureUrlIntakeResponse,
  type FixtureBookingDetailScenarioKey,
  type FixtureExtractionScenarioKey,
} from "./booking-factory";
import {
  createFixtureHotelResult,
  createFixtureHotelResultsList,
} from "./hotel-factory";
import { createFixtureComparisonItems } from "./offer-factory";

export function isFixtureAdapterActive(): boolean {
  return process.env.NEXT_PUBLIC_PREVIEW_FIXTURES === "true";
}

function assertFixturesEnabled(): void {
  if (!isFixtureAdapterActive()) {
    throw new Error(
      "Fixture adapter is disabled unless NEXT_PUBLIC_PREVIEW_FIXTURES=true.",
    );
  }
}

const PREVIEW_PROVIDER_RUNS: ProviderRun[] = [
  {
    id: "run-1",
    provider: "provider_a",
    outcome: "Success",
    coverage_status: "checked",
    started_at: "2026-12-20T09:29:58Z",
    finished_at: "2026-12-20T09:30:00Z",
    error_code: null,
    message: null,
  },
  {
    id: "run-2",
    provider: "provider_b",
    outcome: "RateLimited",
    coverage_status: "rate_limited",
    started_at: "2026-12-20T09:29:58Z",
    finished_at: "2026-12-20T09:29:59Z",
    error_code: "RATE_LIMIT_429",
    message: "Provider quota reached.",
  },
  {
    id: "run-3",
    provider: "provider_c",
    outcome: "Partial",
    coverage_status: "inconclusive",
    started_at: "2026-12-20T09:29:58Z",
    finished_at: "2026-12-20T09:30:01Z",
    error_code: null,
    message: "Taxes omitted by source.",
  },
];

export const previewFixtureAdapter = {
  async createSearch(criteria: SearchCriteria): Promise<Search> {
    assertFixturesEnabled();
    return {
      search_id: "srch-preview-001",
      criteria,
      status: "partial",
      created_at: "2026-12-20T09:29:58Z",
      expires_at: "2026-12-20T09:59:58Z",
      provider_runs: PREVIEW_PROVIDER_RUNS,
      is_preview: true,
    };
  },

  async getSearchResults(
    searchId: string,
    query?: SearchResultsQuery,
  ): Promise<SearchResultsResponse> {
    assertFixturesEnabled();
    let items = createFixtureHotelResultsList();

    if (query?.refundable_only) {
      items = items.filter((h) => Boolean(h.refundable_available));
    }
    if (query?.meal_included) {
      items = items.filter((h) => Boolean(h.meal_included_available));
    }
    if (query?.equivalent_only) {
      items = items.filter((h) => h.has_equivalent_offers);
    }

    if (query?.sort === "lowest_total_overall") {
      items = [...items].sort((a, b) => {
        if (a.best_total === null) return 1;
        if (b.best_total === null) return -1;
        return Number(a.best_total) - Number(b.best_total);
      });
    } else if (query?.sort === "best_cancellation_flexibility") {
      items = [...items].sort(
        (a, b) => Number(Boolean(b.refundable_available)) - Number(Boolean(a.refundable_available)),
      );
    } else {
      // lowest_equivalent_total excludes incomplete totals from equivalent ranking
      items = [...items].sort((a, b) => {
        const aEligible = a.has_equivalent_offers && a.best_total_complete !== false;
        const bEligible = b.has_equivalent_offers && b.best_total_complete !== false;
        if (aEligible !== bEligible) return aEligible ? -1 : 1;
        return 0;
      });
    }

    const page = query?.page ?? 1;
    const pageSize = query?.page_size ?? 10;
    const paged = items.slice((page - 1) * pageSize, page * pageSize);

    return {
      search_id: searchId,
      status: "partial",
      results: paged.length > 0 ? paged : [createFixtureHotelResult()],
      provider_runs: PREVIEW_PROVIDER_RUNS,
      pagination: {
        page,
        page_size: pageSize,
        total_items: items.length,
        total_pages: Math.max(1, Math.ceil(items.length / pageSize)),
        has_next: page * pageSize < items.length,
        has_prev: page > 1,
      },
      facets: {
        refundable_available: true,
        meal_included_available: true,
        equivalent_available: true,
      },
      last_updated_at: "2026-12-20T09:30:00Z",
      is_preview: true,
    };
  },

  async getComparison(
    searchId: string,
    hotelId = "00000000-0000-4000-8000-000000000101",
    sort: SearchSortOption = "lowest_equivalent_total",
  ): Promise<ComparisonResponse> {
    assertFixturesEnabled();
    const offers = createFixtureComparisonItems();
    const sorted =
      sort === "lowest_total_overall"
        ? [...offers].sort((a, b) => {
            if (a.offer.price.total === null) return 1;
            if (b.offer.price.total === null) return -1;
            return Number(a.offer.price.total) - Number(b.offer.price.total);
          })
        : offers;

    return {
      search_id: searchId,
      hotel_id: hotelId,
      sort,
      lowest_equivalent_offer_id: "offer-equiv-refundable",
      hotel: {
        canonical_hotel_id: hotelId,
        name: "Sample Courtyard Jaipur",
        address: "MI Road, Jaipur",
        city: "Jaipur",
        state: "Rajasthan",
        country_code: "IN",
        identity_evidence_note: "Matched via provider ID and address evidence (preview).",
      },
      offers: sorted,
      provider_runs: PREVIEW_PROVIDER_RUNS,
      is_preview: true,
    };
  },

  async createClickout(offerId: string): Promise<ClickoutResponse> {
    assertFixturesEnabled();
    return {
      offer_id: offerId,
      provider: "Provider A",
      redirect_url: `https://provider-a.example.com/checkout/${encodeURIComponent(offerId)}`,
      disclosure_text:
        "Checkout, final price, and inventory are managed by the external provider.",
      recorded_at: "2026-12-20T09:31:00Z",
      is_preview: true,
    };
  },

  async listBookings(): Promise<Booking[]> {
    assertFixturesEnabled();
    return createFixtureDashboardBookingsList();
  },

  async listBookingsPage(query: BookingListQuery = {}): Promise<BookingListResponse> {
    assertFixturesEnabled();
    return createFixtureBookingsPageResponse(query, true);
  },

  async getBookingDetailScenario(
    scenario: FixtureBookingDetailScenarioKey = "verified_known_fee",
  ) {
    assertFixturesEnabled();
    return createFixtureBookingDetailScenario(scenario);
  },

  async getPriceHistory(
    bookingId = "bkg-preview-001",
    query: PriceHistoryQuery = {},
  ): Promise<PriceHistoryResponse> {
    assertFixturesEnabled();
    if (query.from || query.to || query.cursor) {
      return createFixtureMultiProviderHistoryScenario(bookingId, query);
    }
    return createFixtureMultiProviderHistoryScenario(bookingId, {});
  },

  async listAlerts(query: AlertListQuery = {}): Promise<AlertListResponse> {
    assertFixturesEnabled();
    return createFixtureAlertsListResponse(query);
  },

  async submitBookingUrl(rawUrl: string): Promise<BookingUrlResponse> {
    assertFixturesEnabled();
    return createFixtureUrlIntakeResponse(rawUrl);
  },

  async createBookingUploadUrl(): Promise<UploadUrlResponse> {
    assertFixturesEnabled();
    return {
      document_id: "doc-preview-mixed",
      booking_id: "bkg-preview-mixed",
      signed_upload_url: "https://preview.staydrop.local/private-upload/doc-preview-mixed",
      upload_url: "https://preview.staydrop.local/private-upload/doc-preview-mixed",
      expires_at: "2026-12-20T10:30:00Z",
    };
  },

  async getBookingExtraction(
    scenario: FixtureExtractionScenarioKey = "mixed_confidence",
  ): Promise<ExtractionResult> {
    assertFixturesEnabled();
    return createFixtureExtractionScenario(scenario);
  },

  async confirmBooking(
    bookingId: string,
    input: BookingConfirmInput,
    eligible = true,
  ): Promise<BookingConfirmResponse> {
    assertFixturesEnabled();
    return createFixtureConfirmResponse(bookingId, input, eligible);
  },
};
