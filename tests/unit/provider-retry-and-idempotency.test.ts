import { afterEach, describe, expect, it, vi } from "vitest";
import { getAlertDetail } from "@staydrop/api-client/alerts";
import { stopBooking } from "@staydrop/api-client/bookings";
import { parseErrorEnvelope, StayDropApiError } from "@staydrop/api-client/errors";
import { createOfferClickout } from "@staydrop/api-client/offers";
import { getProfile, requestAccountDeletion } from "@staydrop/api-client/privacy";
import {
  classifySearchResultsState,
  createSearch,
  suggestDestinations,
} from "@staydrop/api-client/searches";
import {
  isFixtureAdapterActive,
  previewFixtureAdapter,
} from "@staydrop/testkit/provider-mock";

describe("parseErrorEnvelope", () => {
  it("parses standard SRD error envelopes into StayDropApiError", () => {
    const err = parseErrorEnvelope(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Provider quota reached.",
          retryable: true,
          correlation_id: "corr-123",
        },
      },
      429,
    );

    expect(err).toBeInstanceOf(StayDropApiError);
    expect(err.code).toBe("RATE_LIMITED");
    expect(err.message).toBe("Provider quota reached.");
    expect(err.retryable).toBe(true);
    expect(err.correlation_id).toBe("corr-123");
    expect(err.status).toBe(429);
    expect(err.isUnavailableStatus).toBe(false);
  });

  it("produces safe fallback error and marks 404/501/503 as unavailable", () => {
    const err501 = parseErrorEnvelope("non-json", 501, "corr-501");
    expect(err501.code).toBe("NOT_IMPLEMENTED");
    expect(err501.correlation_id).toBe("corr-501");
    expect(err501.isUnavailableStatus).toBe(true);

    const err404 = parseErrorEnvelope(null, 404);
    expect(err404.code).toBe("NOT_FOUND");
    expect(err404.isUnavailableStatus).toBe(true);
  });
});

describe("Idempotency-Key header on POST /searches and POST /offers/{id}/clickout", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends Idempotency-Key header on createSearch", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          search_id: "srch-1",
          criteria: {
            query: { type: "destination", value: "Goa" },
            stay: { check_in: "2027-01-15", check_out: "2027-01-18" },
            occupancy: { rooms: 1, adults: 2, children: 0, child_ages: [] },
            currency: "INR",
          },
          status: "pending",
          created_at: "2026-12-20T09:00:00Z",
          expires_at: "2026-12-20T09:30:00Z",
          provider_runs: [],
        }),
        { status: 201 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await createSearch(
      {
        query: { type: "destination", value: "Goa" },
        stay: { check_in: "2027-01-15", check_out: "2027-01-18" },
        occupancy: { rooms: 1, adults: 2, children: 0, child_ages: [] },
        currency: "INR",
      },
      "idem-search-001",
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe(
      "idem-search-001",
    );
  });

  it("sends Idempotency-Key header on createOfferClickout", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          offer_id: "offer-1",
          provider: "provider_a",
          redirect_url: "https://provider.example.com/book",
          disclosure_text: null,
          recorded_at: "2026-12-20T09:00:00Z",
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await createOfferClickout({
      offer_id: "offer-1",
      search_id: "srch-1",
      idempotency_key: "idem-click-001",
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe(
      "idem-click-001",
    );
  });

  it("surfaces unavailable on BACKEND CONTRACT PENDING stubs when API returns 501", async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(
        JSON.stringify({
          error: {
            code: "NOT_IMPLEMENTED",
            message: "Scaffold placeholder",
            retryable: false,
            correlation_id: "scaffold",
          },
        }),
        { status: 501 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const [suggest, stop, profile, del, alert] = await Promise.all([
      suggestDestinations("Goa"),
      stopBooking("bkg-1"),
      getProfile(),
      requestAccountDeletion({ confirmation_text: "DELETE" }),
      getAlertDetail("alt-1"),
    ]);

    for (const state of [suggest, stop, profile, del, alert]) {
      expect(state.status).toBe("unavailable");
      if (state.status === "unavailable") {
        expect(state.contractPending).toBe(true);
      }
    }
  });
});

describe("NoLiveSource and fixture adapter flag", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns unavailable with NoLiveSource when no enabled provider ran", () => {
    const state = classifySearchResultsState({
      search_id: "srch-none",
      status: "no_live_source",
      results: [],
      provider_runs: [
        {
          id: "run-1",
          provider: "provider_a",
          outcome: "Unsupported",
          coverage_status: "unsupported",
          started_at: "2026-12-20T09:00:00Z",
          finished_at: "2026-12-20T09:00:01Z",
          error_code: "PROVIDER_DISABLED",
          message: null,
        },
      ],
    });

    expect(state.status).toBe("unavailable");
    if (state.status === "unavailable") {
      expect(state.noLiveSource?.kind).toBe("NO_LIVE_SOURCE");
    }
  });

  it("requires NEXT_PUBLIC_PREVIEW_FIXTURES=true and flags every fixture payload as preview", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "false");
    expect(isFixtureAdapterActive()).toBe(false);
    await expect(previewFixtureAdapter.getSearchResults("s-1")).rejects.toThrow();

    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");
    expect(isFixtureAdapterActive()).toBe(true);

    const results = await previewFixtureAdapter.getSearchResults("s-1");
    const comparison = await previewFixtureAdapter.getComparison("s-1");
    const bookings = await previewFixtureAdapter.listBookings();
    const history = await previewFixtureAdapter.getPriceHistory();
    const alerts = await previewFixtureAdapter.listAlerts();

    expect(results.is_preview).toBe(true);
    expect(comparison.is_preview).toBe(true);
    expect(bookings[0]?.is_preview).toBe(true);
    expect(history.is_preview).toBe(true);
    expect(alerts.is_preview).toBe(true);
  });
});
