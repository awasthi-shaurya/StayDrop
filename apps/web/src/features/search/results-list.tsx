"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, SearchX } from "lucide-react";
import {
  deriveSearchMachineStatus,
  getSearch,
  getSearchResults,
  useSearchResults,
} from "@staydrop/api-client/searches";
import type {
  SearchCriteria,
  SearchDraftInput,
} from "@staydrop/contracts/search-request.schema";
import type {
  Search,
  SearchFilterParams,
  SearchResultsQuery,
  SearchResultsResponse,
  SearchSortOption,
} from "@staydrop/contracts/search-result.schema";
import { Button, buttonVariants, cn } from "@staydrop/ui/button";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { PreviewBadge } from "@staydrop/ui/status-badge";
import { LoadingState } from "@/components/loading-state";
import { HotelResultCard } from "../hotels/hotel-summary";
import { ProviderCoveragePanel } from "./provider-coverage-panel";
import {
  countActiveFilters,
  deriveAvailableFilterOptions,
  MobileFiltersSheet,
  parseSearchDraftFromParams,
  ResultsToolbar,
  SearchCriteriaSummary,
  SearchFilterPanel,
  SearchPagination,
  serializeSearchCriteriaToParams,
} from "./results-toolbar";
import { SearchForm } from "./search-form";

function parseSortParam(raw: string | null): SearchSortOption {
  if (
    raw === "lowest_total_overall" ||
    raw === "best_cancellation_flexibility"
  ) {
    return raw;
  }
  return "lowest_equivalent_total";
}

function draftToDisplayCriteria(draft: SearchDraftInput): SearchCriteria {
  return {
    query: {
      type: draft.queryType,
      value: draft.queryValue || "India stay",
      canonical_destination_id: draft.canonicalDestinationId,
      canonical_hotel_id: draft.canonicalHotelId,
    },
    stay: {
      check_in: draft.checkIn || "",
      check_out: draft.checkOut || "",
    },
    occupancy: {
      rooms: draft.rooms,
      adults: draft.adults,
      children: draft.children,
      child_ages: draft.childAges.filter((a): a is number => a !== null),
    },
    currency: "INR",
  };
}

export function SearchPageClient() {
  const searchParams = useSearchParams();
  const initialDraft = useMemo(
    () => parseSearchDraftFromParams(searchParams),
    [searchParams],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:py-12">
      <div className="space-y-2">
        <h1 className="font-serif text-3xl text-[var(--sd-ink)] sm:text-4xl">
          Compare before you book.
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)] sm:text-base">
          Enter a destination or hotel in India, stay dates, and exact guest occupancy to
          compare offers across enabled authorised sources.
        </p>
      </div>

      <SearchForm variant="full" initialDraft={initialDraft} />
    </div>
  );
}

export function SearchResultsView({
  searchId,
  fetchResults = getSearchResults,
  fetchSearch = getSearch,
  submitSearch,
}: {
  searchId: string;
  fetchResults?: (
    id: string,
    q?: SearchResultsQuery,
    signal?: AbortSignal,
  ) => Promise<SearchResultsResponse>;
  fetchSearch?: (id: string, signal?: AbortSignal) => Promise<Search>;
  submitSearch?: (
    criteria: SearchCriteria,
    idempotencyKey: string,
    signal?: AbortSignal,
  ) => Promise<Search>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resultsTopRef = useRef<HTMLHeadingElement | null>(null);
  const [editingSearch, setEditingSearch] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [hasRenderedResultsOnce, setHasRenderedResultsOnce] = useState(false);

  const draftFromUrl = useMemo(
    () => parseSearchDraftFromParams(searchParams),
    [searchParams],
  );
  const sort = parseSortParam(searchParams.get("sort"));
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const filters: SearchFilterParams = useMemo(
    () => ({
      equivalent_only: searchParams.get("equivalent_only") === "true",
      refundable_only: searchParams.get("refundable_only") === "true",
      meal_included: searchParams.get("meal_included") === "true",
    }),
    [searchParams],
  );

  const apiQuery: SearchResultsQuery = useMemo(
    () => ({
      sort,
      page,
      page_size: 10,
      ...filters,
    }),
    [filters, page, sort],
  );

  const { state, searchStatus, lastUpdatedAt, isPolling, refresh } =
    useSearchResults(searchId, apiQuery, fetchResults, fetchSearch);

  useEffect(() => {
    if (state.status === "success" || state.status === "partial") {
      setHasRenderedResultsOnce(true);
    }
  }, [state.status]);

  const updateUrlQuery = useCallback(
    (updates: {
      sort?: SearchSortOption;
      page?: number;
      filters?: SearchFilterParams;
    }) => {
      const nextParams = new URLSearchParams(searchParams.toString());
      if (updates.sort !== undefined) {
        nextParams.set("sort", updates.sort);
        nextParams.set("page", "1");
      }
      if (updates.page !== undefined) {
        nextParams.set("page", String(updates.page));
      }
      if (updates.filters !== undefined) {
        if (updates.filters.equivalent_only) nextParams.set("equivalent_only", "true");
        else nextParams.delete("equivalent_only");

        if (updates.filters.refundable_only) nextParams.set("refundable_only", "true");
        else nextParams.delete("refundable_only");

        if (updates.filters.meal_included) nextParams.set("meal_included", "true");
        else nextParams.delete("meal_included");

        nextParams.set("page", "1");
      }
      router.replace(`/searches/${encodeURIComponent(searchId)}?${nextParams.toString()}`);
    },
    [router, searchId, searchParams],
  );

  const resultsData =
    state.status === "success" || state.status === "partial" ? state.data : null;
  const providerRuns = resultsData?.provider_runs ?? searchStatus?.provider_runs ?? [];
  const results = resultsData?.results ?? [];
  const filterOptions = deriveAvailableFilterOptions(resultsData?.facets, results);
  const activeFilterCount = countActiveFilters(filters);

  const displayCriteria =
    searchStatus?.criteria ?? draftToDisplayCriteria(draftFromUrl);
  const criteriaQueryString = serializeSearchCriteriaToParams(displayCriteria).toString();

  const effectiveMachineStatus = searchStatus
    ? deriveSearchMachineStatus(searchStatus, results.length)
    : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Editable criteria summary (sticky on mobile) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1
            ref={resultsTopRef}
            tabIndex={-1}
            className="font-serif text-2xl text-[var(--sd-ink)] focus:outline-none sm:text-3xl"
          >
            Hotel search results
          </h1>
          <PreviewBadge isPreview={state.isPreview} />
        </div>

        <SearchCriteriaSummary
          criteria={displayCriteria}
          stickyMobile
          onEdit={() => setEditingSearch((prev) => !prev)}
        />

        {editingSearch && (
          <SearchForm
            variant="full"
            initialDraft={draftFromUrl}
            submitSearch={submitSearch}
          />
        )}
      </div>

      {/* Live-region announcement for result count changes */}
      <p className="sr-only" aria-live="polite">
        {state.status === "loading"
          ? "Loading hotel search results."
          : resultsData
            ? `${results.length} hotel ${results.length === 1 ? "property" : "properties"} displayed.`
            : "Search results updated."}
      </p>

      {/* Source Coverage Panel (queried sources only) */}
      <ProviderCoveragePanel providerRuns={providerRuns} isPolling={isPolling} />

      {/* Main layout: desktop filter sidebar + results column */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[16rem_1fr]">
        <aside
          aria-label="Search filters"
          className="hidden lg:block lg:rounded-[var(--sd-radius-lg)] lg:border lg:border-[var(--sd-border)] lg:bg-[var(--sd-surface)] lg:p-4 lg:self-start"
        >
          <SearchFilterPanel
            options={filterOptions}
            filters={filters}
            onChange={(nextFilters) => updateUrlQuery({ filters: nextFilters })}
            onClear={() => updateUrlQuery({ filters: {} })}
          />
        </aside>

        <div className="space-y-4">
          <ResultsToolbar
            sort={sort}
            onSortChange={(nextSort) => updateUrlQuery({ sort: nextSort })}
            activeFilterCount={activeFilterCount}
            onOpenMobileFilters={() => setMobileFiltersOpen(true)}
            lastUpdatedAt={lastUpdatedAt}
            isPolling={isPolling}
            onConfirmRefresh={refresh}
          />

          <MobileFiltersSheet
            open={mobileFiltersOpen}
            onOpenChange={setMobileFiltersOpen}
            options={filterOptions}
            filters={filters}
            onApply={(nextFilters) => updateUrlQuery({ filters: nextFilters })}
          />

          {state.status === "loading" && (
            <LoadingState label="Querying authorised hotel sources..." rows={4} />
          )}

          {state.status === "partial" && (
            <div
              role="status"
              className="rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-4 py-3 text-xs text-[var(--sd-warning-fg)]"
            >
              {state.warning} Available properties are shown below while remaining
              sources are pending or incomplete.
            </div>
          )}

          {resultsData && (
            <>
              <h2 className="sr-only">Available hotel properties</h2>
              <div className="space-y-4">
                {results.map((hotel, idx) => (
                  <HotelResultCard
                    key={hotel.canonical_hotel_id}
                    hotel={hotel}
                    searchId={searchId}
                    criteriaQueryString={criteriaQueryString}
                    index={idx}
                    animateInitialEntrance={!hasRenderedResultsOnce}
                  />
                ))}
              </div>

              <SearchPagination
                pagination={resultsData.pagination}
                onPageChange={(nextPage) => {
                  updateUrlQuery({ page: nextPage });
                  requestAnimationFrame(() => resultsTopRef.current?.focus());
                }}
              />
            </>
          )}

          {state.status === "empty" && (
            <EmptyState
              icon={<SearchX className="h-4 w-4" aria-hidden="true" />}
              title={
                effectiveMachineStatus === "NoInventory"
                  ? "No matching inventory for these dates"
                  : "No hotel results returned"
              }
              description={
                state.reason ??
                "Authorised sources returned no available rooms matching your dates, occupancy, or active filters."
              }
              action={
                <div className="flex flex-wrap gap-3">
                  {activeFilterCount > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateUrlQuery({ filters: {} })}
                    >
                      Clear filters
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setEditingSearch(true)}
                  >
                    Edit dates or guests
                  </Button>
                </div>
              }
            />
          )}

          {state.status === "unavailable" && (
            <EmptyState
              title={
                state.noLiveSource
                  ? "No live hotel rate source enabled"
                  : "Live search results currently unavailable"
              }
              description={
                state.noLiveSource?.reason ??
                state.reason ??
                "StayDrop only displays rates from authorised, connected India hotel sources."
              }
              action={
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" size="sm" onClick={refresh}>
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Check again
                  </Button>
                  <Link
                    href="/coverage"
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                  >
                    View coverage policy
                  </Link>
                </div>
              }
            />
          )}

          {state.status === "error" && (
            <ErrorState
              title={
                state.error.code === "RATE_LIMITED" || state.error.httpStatus === 429
                  ? "Provider rate limit reached"
                  : "Could not load search results"
              }
              message={state.error.message}
              onRetry={refresh}
            />
          )}
        </div>
      </div>
    </div>
  );
}
