import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  validateSearchDraft,
  type SearchDraftInput,
} from "@staydrop/contracts/search-request.schema";
import {
  formatDate,
  formatDateRange,
  formatRelativeTime,
  formatScheduleTimeIST,
  getNightsCount,
} from "@staydrop/i18n/date-format";
import { previewFixtureAdapter } from "@staydrop/testkit/provider-mock";
import { OccupancyEditor } from "@/features/search/occupancy-editor";
import {
  parseSearchDraftFromParams,
  SearchCriteriaSummary,
  serializeSearchCriteriaToParams,
} from "@/features/search/results-toolbar";
import { SearchForm } from "@/features/search/search-form";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/searches",
  useRouter: () => ({ push: mockPush, replace: vi.fn(), refresh: vi.fn() }),
}));

describe("date and timezone formatting utilities", () => {
  it("formats hotel-local YYYY-MM-DD dates without timezone drift", () => {
    expect(formatDate("2027-01-15")).toBe("15 Jan 2027");
    expect(formatDate("2027-02-29")).toBe("—"); // 2027 is not a leap year
    expect(formatDate(null)).toBe("—");
  });

  it("formats date ranges across same month, cross-month, and cross-year", () => {
    expect(formatDateRange("2027-01-15", "2027-01-18")).toBe("15–18 Jan 2027");
    expect(formatDateRange("2027-01-30", "2027-02-02")).toBe("30 Jan–2 Feb 2027");
    expect(formatDateRange("2026-12-30", "2027-01-02")).toBe("30 Dec 2026–2 Jan 2027");
  });

  it("computes exact nights count and returns null on invalid/inverted stays", () => {
    expect(getNightsCount("2027-01-15", "2027-01-18")).toBe(3);
    expect(getNightsCount("2027-01-15", "2027-01-15")).toBeNull();
    expect(getNightsCount("2027-01-18", "2027-01-15")).toBeNull();
  });

  it("formats schedule timestamps in Asia/Kolkata (IST) and relative observation time", () => {
    const istLabel = formatScheduleTimeIST("2026-12-20T03:30:00Z");
    expect(istLabel).toContain("09:00");
    expect(istLabel).toContain("IST");

    const now = new Date("2026-12-20T10:00:00Z");
    expect(formatRelativeTime("2026-12-20T09:59:30Z", now)).toBe("just now");
    expect(formatRelativeTime("2026-12-20T09:45:00Z", now)).toBe("15m ago");
    expect(formatRelativeTime("2026-12-20T07:00:00Z", now)).toBe("3h ago");
    expect(formatRelativeTime("2026-12-18T10:00:00Z", now)).toBe("2d ago");
    expect(formatRelativeTime("invalid", now)).toBe("unknown");
  });
});

function baseDraft(overrides: Partial<SearchDraftInput> = {}): SearchDraftInput {
  return {
    queryType: "destination",
    queryValue: "Jaipur",
    checkIn: "2027-01-15",
    checkOut: "2027-01-18",
    rooms: 1,
    adults: 2,
    children: 0,
    childAges: [],
    ...overrides,
  };
}

describe("validateSearchDraft (Prompt 06 schema validation)", () => {
  const today = "2026-12-20";

  it("rejects past dates, same-day checkout, non-India queries, missing child ages, and out-of-bounds occupancy", () => {
    const past = validateSearchDraft(baseDraft({ checkIn: "2026-12-19" }), today);
    expect(past.valid).toBe(false);
    if (!past.valid) {
      expect(past.errors.check_in).toMatch(/past/i);
      expect(past.firstInvalidField).toBe("check_in");
    }

    const sameDay = validateSearchDraft(
      baseDraft({ checkIn: "2027-01-15", checkOut: "2027-01-15" }),
      today,
    );
    expect(sameDay.valid).toBe(false);
    if (!sameDay.valid) {
      expect(sameDay.errors.check_out).toMatch(/after check-in/i);
    }

    const foreign = validateSearchDraft(baseDraft({ queryValue: "London" }), today);
    expect(foreign.valid).toBe(false);
    if (!foreign.valid) {
      expect(foreign.errors.query).toMatch(/India only/i);
    }

    const missingChildAge = validateSearchDraft(
      baseDraft({ children: 2, childAges: [7, null] }),
      today,
    );
    expect(missingChildAge.valid).toBe(false);
    if (!missingChildAge.valid) {
      expect(missingChildAge.errors["child_ages.1"]).toMatch(/Select age/i);
      expect(missingChildAge.firstInvalidField).toBe("child_ages.1");
    }

    const overBounds = validateSearchDraft(
      baseDraft({ rooms: 99, adults: 99, children: 20 }),
      today,
    );
    expect(overBounds.valid).toBe(false);
    if (!overBounds.valid) {
      expect(overBounds.errors.rooms).toBeTruthy();
      expect(overBounds.errors.adults).toBeTruthy();
      expect(overBounds.errors.children).toBeTruthy();
    }
  });

  it("produces normalized INR criteria on valid input and round-trips through URL params", () => {
    const res = validateSearchDraft(
      baseDraft({ children: 1, childAges: [8] }),
      today,
    );
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.criteria.currency).toBe("INR");
      expect(res.criteria.occupancy.child_ages).toEqual([8]);
      const params = serializeSearchCriteriaToParams(res.criteria);
      const parsed = parseSearchDraftFromParams(params);
      expect(parsed.queryValue).toBe("Jaipur");
      expect(parsed.childAges).toEqual([8]);
    }
  });
});

describe("OccupancyEditor, SearchForm submission, and fixture toggle", () => {
  afterEach(() => {
    cleanup();
    mockPush.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("adds and removes child age controls cleanly as children count changes", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      createElement(OccupancyEditor, {
        rooms: 1,
        adults: 2,
        childrenCount: 0,
        childAges: [],
        onChange,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Increase Children" }));
    expect(onChange).toHaveBeenCalledWith({
      rooms: 1,
      adults: 2,
      children: 1,
      childAges: [null],
    });

    rerender(
      createElement(OccupancyEditor, {
        rooms: 1,
        adults: 2,
        childrenCount: 2,
        childAges: [6, 11],
        onChange,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Decrease Children" }));
    expect(onChange).toHaveBeenLastCalledWith({
      rooms: 1,
      adults: 2,
      children: 1,
      childAges: [6],
    });
  });

  it("submits valid criteria with fixtures on (navigating to results) and surfaces unavailable with fixtures off", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");
    render(
      createElement(SearchForm, {
        variant: "full",
        initialDraft: {
          queryType: "destination",
          queryValue: "Goa",
          checkIn: "2027-01-15",
          checkOut: "2027-01-18",
          rooms: 1,
          adults: 2,
          children: 0,
          childAges: [],
        },
        submitSearch: (criteria) => previewFixtureAdapter.createSearch(criteria),
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Search stays" }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining("/searches/srch-preview-001?q=Goa"),
      );
    });

    cleanup();
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "false");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: "NOT_IMPLEMENTED",
              message: "No live source enabled.",
              retryable: false,
              correlation_id: "c-unavailable",
            },
          }),
          { status: 501 },
        ),
      ),
    );

    render(
      createElement(SearchForm, {
        variant: "full",
        initialDraft: {
          queryType: "destination",
          queryValue: "Goa",
          checkIn: "2027-01-15",
          checkOut: "2027-01-18",
          rooms: 1,
          adults: 2,
          children: 0,
          childAges: [],
        },
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Search stays" }));
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain("No live source enabled.");
    });
  });

  it("renders SearchCriteriaSummary with edit affordance", () => {
    const onEdit = vi.fn();
    render(
      createElement(SearchCriteriaSummary, {
        criteria: {
          query: { type: "destination", value: "Udaipur" },
          stay: { check_in: "2027-01-15", check_out: "2027-01-18" },
          occupancy: { rooms: 1, adults: 2, children: 0, child_ages: [] },
          currency: "INR",
        },
        onEdit,
      }),
    );

    expect(screen.getByText("Udaipur")).toBeTruthy();
    expect(screen.getByText(/3 nights/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit search" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});
