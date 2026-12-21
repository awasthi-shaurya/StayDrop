"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type { ComparisonResponse } from "@staydrop/contracts/comparison.schema";
import type { Offer } from "@staydrop/contracts/offer.schema";
import type { ProviderRun } from "@staydrop/contracts/provider-coverage.schema";
import {
  validateSearchDraft,
  type DestinationSuggestion,
  type SearchCriteria,
  type SearchDraftInput,
  type SearchFieldKey,
  type SearchValidationErrors,
} from "@staydrop/contracts/search-request.schema";
import type {
  Search,
  SearchResultsQuery,
  SearchResultsResponse,
  SearchSortOption,
} from "@staydrop/contracts/search-result.schema";
import { apiRequest, mapErrorToResourceState } from "./client";
import { toApiError } from "./errors";

export async function createSearch(
  criteria: SearchCriteria,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<Search> {
  return apiRequest<Search>("/searches", {
    method: "POST",
    body: criteria,
    idempotencyKey,
    signal,
  });
}

export async function getSearch(
  searchId: string,
  signal?: AbortSignal,
): Promise<Search> {
  return apiRequest<Search>(`/searches/${encodeURIComponent(searchId)}`, { signal });
}

export function buildResultsApiQueryString(query?: SearchResultsQuery): string {
  if (!query) return "";
  const params = new URLSearchParams();
  if (query.sort) params.set("sort", query.sort);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.page_size !== undefined) params.set("page_size", String(query.page_size));
  if (query.refundable_only) params.set("refundable_only", "true");
  if (query.meal_included) params.set("meal_included", "true");
  if (query.equivalent_only) params.set("equivalent_only", "true");
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function getSearchResults(
  searchId: string,
  queryOrSignal?: SearchResultsQuery | AbortSignal,
  maybeSignal?: AbortSignal,
): Promise<SearchResultsResponse> {
  const isSignal =
    queryOrSignal !== undefined &&
    typeof (queryOrSignal as AbortSignal).aborted === "boolean";
  const query = isSignal ? undefined : (queryOrSignal as SearchResultsQuery | undefined);
  const signal = isSignal ? (queryOrSignal as AbortSignal) : maybeSignal;

  return apiRequest<SearchResultsResponse>(
    `/searches/${encodeURIComponent(searchId)}/results${buildResultsApiQueryString(query)}`,
    { signal },
  );
}

export async function getHotelOffers(
  searchId: string,
  hotelId: string,
  signal?: AbortSignal,
): Promise<Offer[]> {
  return apiRequest<Offer[]>(
    `/searches/${encodeURIComponent(searchId)}/hotels/${encodeURIComponent(hotelId)}/offers`,
    { signal },
  );
}

export async function getSearchComparison(
  searchId: string,
  hotelId?: string,
  sortOrSignal?: SearchSortOption | AbortSignal,
  maybeSignal?: AbortSignal,
): Promise<ComparisonResponse> {
  const isSignal =
    sortOrSignal !== undefined &&
    typeof (sortOrSignal as AbortSignal).aborted === "boolean";
  const sort = isSignal ? undefined : (sortOrSignal as SearchSortOption | undefined);
  const signal = isSignal ? (sortOrSignal as AbortSignal) : maybeSignal;

  const params = new URLSearchParams();
  if (hotelId) params.set("hotelId", hotelId);
  if (sort) params.set("sort", sort);
  const qs = params.toString();

  return apiRequest<ComparisonResponse>(
    `/searches/${encodeURIComponent(searchId)}/comparison${qs ? `?${qs}` : ""}`,
    { signal },
  );
}

/**
 * BACKEND CONTRACT PENDING: SRD v4.0 §13 does not define a destination/hotel suggest endpoint.
 * Surfaces `unavailable` on 404/501 rather than failing.
 */
export async function suggestDestinations(
  query: string,
  signal?: AbortSignal,
): Promise<ResourceState<DestinationSuggestion[]>> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { status: "idle", isPreview: false };
  }
  try {
    const items = await apiRequest<DestinationSuggestion[]>(
      `/destinations/suggest?q=${encodeURIComponent(trimmed)}`,
      { signal },
    );
    if (items.length === 0) {
      return { status: "empty", isPreview: false, reason: "No matching destinations in India." };
    }
    return { status: "success", data: items, isPreview: false };
  } catch (err) {
    return mapErrorToResourceState<DestinationSuggestion[]>(err, { contractPending: true });
  }
}

export function classifySearchResultsState(
  res: SearchResultsResponse,
): ResourceState<SearchResultsResponse> {
  const isPreview = Boolean(res.is_preview);
  const hasEnabledProvider = res.provider_runs.some((run) => run.outcome !== "Unsupported");

  if (res.status === "no_live_source" || res.no_live_source || (!hasEnabledProvider && res.provider_runs.length > 0)) {
    return {
      status: "unavailable",
      isPreview: false,
      reason: res.no_live_source?.reason ?? "No authorised live provider is enabled for this search.",
      noLiveSource: res.no_live_source ?? {
        kind: "NO_LIVE_SOURCE",
        reason: "No authorised provider is enabled.",
      },
    };
  }

  if (res.results.length === 0) {
    return {
      status: "empty",
      isPreview,
      reason: "No available hotel offers matched these stay criteria.",
    };
  }

  const hasIncompleteProvider = res.provider_runs.some(
    (run) => run.outcome !== "Success",
  );
  if (res.status === "partial" || hasIncompleteProvider) {
    return {
      status: "partial",
      data: res,
      isPreview,
      warning: "Some authorised providers did not return complete results.",
    };
  }

  return { status: "success", data: res, isPreview };
}

export function useSearchResults(
  searchId: string | null,
  query?: SearchResultsQuery,
  fetchResults: (
    id: string,
    q?: SearchResultsQuery,
    signal?: AbortSignal,
  ) => Promise<SearchResultsResponse> = getSearchResults,
  fetchSearch: (id: string, signal?: AbortSignal) => Promise<Search> = getSearch,
): {
  state: ResourceState<SearchResultsResponse>;
  searchStatus: Search | null;
  lastUpdatedAt: string | null;
  isPolling: boolean;
  refresh: () => void;
} {
  const [state, setState] = useState<ResourceState<SearchResultsResponse>>({
    status: "idle",
    isPreview: false,
  });
  const [searchStatus, setSearchStatus] = useState<Search | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const queryKey = buildResultsApiQueryString(query);

  const refresh = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!searchId) {
      setState({ status: "idle", isPreview: false });
      setSearchStatus(null);
      setIsPolling(false);
      return;
    }

    const controller = new AbortController();
    let timerId: number | null = null;
    let cancelled = false;

    const runPoll = async (isInitial: boolean) => {
      if (cancelled || controller.signal.aborted) return;
      if (isInitial) {
        setState({ status: "loading", isPreview: false });
      }

      try {
        const [searchMeta, resultsData] = await Promise.all([
          fetchSearch(searchId, controller.signal).catch(() => null),
          fetchResults(searchId, query, controller.signal),
        ]);

        if (cancelled || controller.signal.aborted) return;
        if (searchMeta) {
          setSearchStatus(searchMeta);
        }

        const nextState = classifySearchResultsState(resultsData);
        setState(nextState);
        setLastUpdatedAt(
          resultsData.last_updated_at ?? new Date().toISOString(),
        );

        const effectiveStatus = searchMeta?.status ?? resultsData.status;
        const shouldContinue =
          effectiveStatus === "pending" || effectiveStatus === "partial";

        setIsPolling(shouldContinue);
        if (shouldContinue) {
          const delayMs = Math.max(
            500,
            searchMeta?.retry_after_ms ?? resultsData.retry_after_ms ?? 1500,
          );
          timerId = window.setTimeout(() => {
            void runPoll(false);
          }, delayMs);
        }
      } catch (err: unknown) {
        if (cancelled || controller.signal.aborted) return;
        setIsPolling(false);
        setState(mapErrorToResourceState<SearchResultsResponse>(err));
      }
    };

    void runPoll(true);

    return () => {
      cancelled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      controller.abort();
      setIsPolling(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchId, queryKey, reloadTick, fetchResults, fetchSearch]);

  return { state, searchStatus, lastUpdatedAt, isPolling, refresh };
}

export type SearchMachineStatus =
  | "Idle"
  | "Validating"
  | "Searching"
  | "PartialResults"
  | "Completed"
  | "NoInventory"
  | "ProviderUnavailable"
  | "RateLimited"
  | "Failed";

export interface SearchMachineState {
  status: SearchMachineStatus;
  search: Search | null;
  validationErrors: SearchValidationErrors;
  firstInvalidField: SearchFieldKey | null;
  errorMessage: string | null;
  isPreview: boolean;
}

export function deriveSearchMachineStatus(
  search: Search,
  resultCount?: number,
): SearchMachineStatus {
  if (search.status === "no_live_source" || search.no_live_source) {
    return "ProviderUnavailable";
  }
  const runs: ProviderRun[] = search.provider_runs;
  if (runs.length > 0) {
    const anySuccess = runs.some((r) => r.outcome === "Success");
    const anyPartial = runs.some((r) => r.outcome === "Partial");
    const allRateLimited = runs.every((r) => r.outcome === "RateLimited");
    const allUnavailable = runs.every(
      (r) => r.outcome === "Unavailable" || r.outcome === "Unsupported",
    );
    const allNoInventory = runs.every((r) => r.outcome === "NoInventory");
    const allFailed = runs.every((r) => r.outcome === "Failed");

    if (allRateLimited) return "RateLimited";
    if (allUnavailable) return "ProviderUnavailable";
    if (allNoInventory || (anySuccess && resultCount === 0)) return "NoInventory";
    if (allFailed) return "Failed";
    if (search.status === "partial" || anyPartial || (anySuccess && runs.some((r) => r.outcome !== "Success"))) {
      return "PartialResults";
    }
    if (anySuccess && search.status === "completed") return "Completed";
  }
  if (search.status === "failed") return "Failed";
  if (search.status === "completed") return "Completed";
  if (search.status === "partial") return "PartialResults";
  return "Searching";
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `srch-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useSearchStateMachine(
  submitFn: (
    criteria: SearchCriteria,
    idempotencyKey: string,
    signal?: AbortSignal,
  ) => Promise<Search> = createSearch,
) {
  const [machine, setMachine] = useState<SearchMachineState>({
    status: "Idle",
    search: null,
    validationErrors: {},
    firstInvalidField: null,
    errorMessage: null,
    isPreview: false,
  });

  const abortRef = useRef<AbortController | null>(null);
  const lastSubmissionRef = useRef<{
    draft: SearchDraftInput;
    idempotencyKey: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const executeSubmit = useCallback(
    async (
      draft: SearchDraftInput,
      idempotencyKey: string,
      todayLocalIso?: string,
    ): Promise<Search | null> => {
      setMachine((prev) => ({
        ...prev,
        status: "Validating",
        validationErrors: {},
        firstInvalidField: null,
        errorMessage: null,
      }));

      const validation = validateSearchDraft(draft, todayLocalIso);
      if (!validation.valid) {
        setMachine({
          status: "Idle",
          search: null,
          validationErrors: validation.errors,
          firstInvalidField: validation.firstInvalidField,
          errorMessage: "Please review the highlighted search fields.",
          isPreview: false,
        });
        return null;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setMachine({
        status: "Searching",
        search: null,
        validationErrors: {},
        firstInvalidField: null,
        errorMessage: null,
        isPreview: false,
      });

      try {
        const search = await submitFn(
          validation.criteria,
          idempotencyKey,
          controller.signal,
        );
        if (controller.signal.aborted) {
          return null;
        }
        const nextStatus = deriveSearchMachineStatus(search);
        setMachine({
          status: nextStatus === "Searching" ? "Completed" : nextStatus,
          search,
          validationErrors: {},
          firstInvalidField: null,
          errorMessage:
            nextStatus === "ProviderUnavailable"
              ? (search.no_live_source?.reason ??
                "Live search sources are currently unavailable.")
              : null,
          isPreview: Boolean(search.is_preview),
        });
        return search;
      } catch (err) {
        if (controller.signal.aborted) {
          return null;
        }
        const apiError = toApiError(err);
        const status: SearchMachineStatus =
          apiError.status === 429 || apiError.code === "RATE_LIMITED"
            ? "RateLimited"
            : apiError.isUnavailableStatus
              ? "ProviderUnavailable"
              : "Failed";

        setMachine({
          status,
          search: null,
          validationErrors: {},
          firstInvalidField: null,
          errorMessage: apiError.message,
          isPreview: false,
        });
        return null;
      }
    },
    [submitFn],
  );

  const submit = useCallback(
    async (draft: SearchDraftInput, todayLocalIso?: string) => {
      const idempotencyKey = generateIdempotencyKey();
      lastSubmissionRef.current = { draft, idempotencyKey };
      return executeSubmit(draft, idempotencyKey, todayLocalIso);
    },
    [executeSubmit],
  );

  const retry = useCallback(async () => {
    if (!lastSubmissionRef.current) return null;
    const { draft, idempotencyKey } = lastSubmissionRef.current;
    return executeSubmit(draft, idempotencyKey);
  }, [executeSubmit]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    lastSubmissionRef.current = null;
    setMachine({
      status: "Idle",
      search: null,
      validationErrors: {},
      firstInvalidField: null,
      errorMessage: null,
      isPreview: false,
    });
  }, []);

  return {
    ...machine,
    submit,
    retry,
    reset,
  };
}

export function useHotelComparison(
  searchId: string | null,
  hotelId: string | null,
  sort: SearchSortOption = "lowest_equivalent_total",
  fetcher: (
    sId: string,
    hId?: string,
    sortOrSignal?: SearchSortOption | AbortSignal,
    signal?: AbortSignal,
  ) => Promise<ComparisonResponse> = getSearchComparison,
): ResourceState<ComparisonResponse> & { refresh: () => void } {
  const [state, setState] = useState<ResourceState<ComparisonResponse>>({
    status: "idle",
    isPreview: false,
  });
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!searchId || !hotelId) {
      setState({ status: "idle", isPreview: false });
      return;
    }
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(searchId, hotelId, sort, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const isPreview = Boolean(data.is_preview);
        const hasEnabledProvider = data.provider_runs.some(
          (run) => run.outcome !== "Unsupported",
        );
        if (!hasEnabledProvider && data.provider_runs.length > 0 && data.offers.length === 0) {
          setState({
            status: "unavailable",
            isPreview: false,
            reason: "No authorised hotel rate source is enabled for comparison.",
            noLiveSource: {
              kind: "NO_LIVE_SOURCE",
              reason: "No authorised rate source enabled.",
            },
          });
          return;
        }
        if (data.offers.length === 0) {
          setState({ status: "empty", isPreview, reason: "No offers returned for this hotel." });
          return;
        }
        const hasIncompleteProvider = data.provider_runs.some((r) => r.outcome !== "Success");
        if (hasIncompleteProvider) {
          setState({
            status: "partial",
            data,
            isPreview,
            warning: "One or more queried providers did not return offers.",
          });
          return;
        }
        setState({ status: "success", data, isPreview });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<ComparisonResponse>(err));
        }
      });

    return () => controller.abort();
  }, [searchId, hotelId, sort, tick, fetcher]);

  return { ...state, refresh };
}
