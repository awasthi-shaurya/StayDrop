"use client";

import { useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import type {
  SearchCriteria,
  SearchDraftInput,
  SearchQueryType,
} from "@staydrop/contracts/search-request.schema";
import type {
  HotelResult,
  SearchFacetOption,
  SearchFacets,
  SearchFilterParams,
  SearchPaginationMeta,
  SearchSortOption,
} from "@staydrop/contracts/search-result.schema";
import {
  formatDateRange,
  formatRelativeTime,
  getNightsCount,
} from "@staydrop/i18n/date-format";
import { Button, cn } from "@staydrop/ui/button";
import { Dialog, Drawer } from "@staydrop/ui/dialog";
import { Checkbox, Select, type SelectOption } from "@staydrop/ui/form-field";
import { formatOccupancySummary } from "./occupancy-editor";

export const SEARCH_SORT_OPTIONS: SelectOption[] = [
  { value: "lowest_equivalent_total", label: "Lowest equivalent total" },
  { value: "lowest_total_overall", label: "Lowest total overall" },
  { value: "best_cancellation_flexibility", label: "Best cancellation flexibility" },
];

export function serializeSearchCriteriaToParams(
  criteria: SearchCriteria,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("q", criteria.query.value);
  params.set("type", criteria.query.type);
  if (criteria.query.canonical_destination_id) {
    params.set("destinationId", criteria.query.canonical_destination_id);
  }
  if (criteria.query.canonical_hotel_id) {
    params.set("hotelId", criteria.query.canonical_hotel_id);
  }
  params.set("checkIn", criteria.stay.check_in);
  params.set("checkOut", criteria.stay.check_out);
  params.set("rooms", String(criteria.occupancy.rooms));
  params.set("adults", String(criteria.occupancy.adults));
  params.set("children", String(criteria.occupancy.children));
  if (criteria.occupancy.child_ages.length > 0) {
    params.set("childAges", criteria.occupancy.child_ages.join(","));
  }
  return params;
}

export function parseSearchDraftFromParams(
  params: Pick<URLSearchParams, "get">,
): SearchDraftInput {
  const rawType = params.get("type");
  const queryType: SearchQueryType = rawType === "hotel" ? "hotel" : "destination";
  const queryValue = params.get("q") ?? "";
  const canonicalDestinationId = params.get("destinationId") ?? undefined;
  const canonicalHotelId = params.get("hotelId") ?? undefined;
  const checkIn = params.get("checkIn") ?? "";
  const checkOut = params.get("checkOut") ?? "";

  const parsedRooms = Number(params.get("rooms"));
  const rooms = Number.isInteger(parsedRooms) && parsedRooms >= 1 ? parsedRooms : 1;

  const parsedAdults = Number(params.get("adults"));
  const adults = Number.isInteger(parsedAdults) && parsedAdults >= 1 ? parsedAdults : 2;

  const parsedChildren = Number(params.get("children"));
  const children =
    Number.isInteger(parsedChildren) && parsedChildren >= 0 ? parsedChildren : 0;

  const rawAges = (params.get("childAges") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const childAges: Array<number | null> = Array.from({ length: children }, (_, idx) => {
    const token = rawAges[idx];
    if (token === undefined) return null;
    const n = Number(token);
    return Number.isInteger(n) && n >= 0 && n <= 17 ? n : null;
  });

  return {
    queryType,
    queryValue,
    canonicalDestinationId,
    canonicalHotelId,
    checkIn,
    checkOut,
    rooms,
    adults,
    children,
    childAges,
  };
}

export function deriveAvailableFilterOptions(
  facets?: SearchFacets,
  results: HotelResult[] = [],
): SearchFacetOption[] {
  if (facets?.options && facets.options.length > 0) {
    return facets.options;
  }

  const options: SearchFacetOption[] = [];
  if (
    facets?.equivalent_available ||
    results.some((r) => r.has_equivalent_offers)
  ) {
    options.push({
      key: "equivalent_only",
      label: "Equivalent rate matches",
    });
  }
  if (
    facets?.refundable_available ||
    results.some((r) => r.refundable_available === true)
  ) {
    options.push({
      key: "refundable_only",
      label: "Free cancellation option",
    });
  }
  if (
    facets?.meal_included_available ||
    results.some((r) => r.meal_included_available === true)
  ) {
    options.push({
      key: "meal_included",
      label: "Meals included option",
    });
  }

  return options;
}

export function countActiveFilters(filters: SearchFilterParams): number {
  let count = 0;
  if (filters.equivalent_only) count++;
  if (filters.refundable_only) count++;
  if (filters.meal_included) count++;
  return count;
}

export function SearchCriteriaSummary({
  criteria,
  onEdit,
  stickyMobile = false,
  className,
}: {
  criteria: SearchCriteria;
  onEdit?: () => void;
  stickyMobile?: boolean;
  className?: string;
}) {
  const nights = getNightsCount(criteria.stay.check_in, criteria.stay.check_out);
  const dateLabel = formatDateRange(criteria.stay.check_in, criteria.stay.check_out);
  const occupancyLabel = formatOccupancySummary(criteria.occupancy);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 shadow-[var(--sd-shadow-xs)] sm:flex-row sm:items-center sm:justify-between",
        stickyMobile && "sticky top-14 z-30 md:static",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--sd-ink)]">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <MapPin className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
          <span>{criteria.query.value}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums sm:text-sm">
          <Calendar className="h-4 w-4 text-[var(--sd-muted)]" aria-hidden="true" />
          <span>
            {dateLabel}
            {nights !== null ? ` (${nights} ${nights === 1 ? "night" : "nights"})` : ""}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--sd-muted)] sm:text-sm">
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>{occupancyLabel}</span>
        </span>
      </div>

      {onEdit && (
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Edit search</span>
        </Button>
      )}
    </div>
  );
}

export function SearchFilterPanel({
  options,
  filters,
  onChange,
  onClear,
}: {
  options: SearchFacetOption[];
  filters: SearchFilterParams;
  onChange: (next: SearchFilterParams) => void;
  onClear: () => void;
}) {
  const activeCount = countActiveFilters(filters);

  if (options.length === 0) {
    return (
      <p className="text-xs text-[var(--sd-muted)]">
        Additional offer filters appear when returned sources provide matching attributes.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--sd-ink)]">
          Filter results{activeCount > 0 ? ` (${activeCount})` : ""}
        </h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-[var(--sd-teal)] hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        {options.map((opt) => (
          <Checkbox
            key={opt.key}
            checked={Boolean(filters[opt.key])}
            onCheckedChange={(checked) =>
              onChange({
                ...filters,
                [opt.key]: checked,
              })
            }
            label={
              opt.count !== undefined ? `${opt.label} (${opt.count})` : opt.label
            }
          />
        ))}
      </div>
    </div>
  );
}

export function MobileFiltersSheet({
  open,
  onOpenChange,
  options,
  filters,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: SearchFacetOption[];
  filters: SearchFilterParams;
  onApply: (next: SearchFilterParams) => void;
}) {
  const [pendingFilters, setPendingFilters] = useState<SearchFilterParams>(filters);

  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setPendingFilters(filters);
        onOpenChange(nextOpen);
      }}
      title="Filter hotel results"
      side="bottom"
    >
      <div className="space-y-5 pb-4">
        <SearchFilterPanel
          options={options}
          filters={pendingFilters}
          onChange={setPendingFilters}
          onClear={() => setPendingFilters({})}
        />
        <div className="flex gap-3 border-t border-[var(--sd-border)] pt-4">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => {
              setPendingFilters({});
              onApply({});
              onOpenChange(false);
            }}
          >
            Reset
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => {
              onApply(pendingFilters);
              onOpenChange(false);
            }}
          >
            Apply filters
          </Button>
        </div>
      </div>
    </Drawer>
  );
}

export function ResultsToolbar({
  sort,
  onSortChange,
  activeFilterCount,
  onOpenMobileFilters,
  lastUpdatedAt,
  isPolling,
  consumesQuotaOnRefresh = true,
  onConfirmRefresh,
}: {
  sort: SearchSortOption;
  onSortChange: (sort: SearchSortOption) => void;
  activeFilterCount: number;
  onOpenMobileFilters: () => void;
  lastUpdatedAt: string | null;
  isPolling: boolean;
  consumesQuotaOnRefresh?: boolean;
  onConfirmRefresh: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  function handleRefreshClick() {
    if (consumesQuotaOnRefresh) {
      setConfirmOpen(true);
    } else {
      onConfirmRefresh();
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenMobileFilters}
          className="lg:hidden"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </span>
        </Button>

        <div className="flex items-center gap-2">
          <label
            htmlFor="results-sort-select"
            className="text-xs font-medium text-[var(--sd-muted)]"
          >
            Sort
          </label>
          <div className="w-56">
            <Select
              id="results-sort-select"
              value={sort}
              onValueChange={(v) => onSortChange(v as SearchSortOption)}
              options={SEARCH_SORT_OPTIONS}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {lastUpdatedAt && (
          <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            Updated {formatRelativeTime(lastUpdatedAt)}
          </span>
        )}
        <Button
          variant="outline"
          size="sm"
          loading={isPolling}
          onClick={handleRefreshClick}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Re-run live provider search?"
        description="Refreshing re-queries authorised providers and counts toward your daily search quota."
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setConfirmOpen(false);
              onConfirmRefresh();
            }}
          >
            Confirm refresh
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

export function SearchPagination({
  pagination,
  onPageChange,
}: {
  pagination?: SearchPaginationMeta;
  onPageChange: (nextPage: number) => void;
}) {
  if (!pagination || pagination.total_pages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Search results pagination"
      className="flex items-center justify-between gap-4 border-t border-[var(--sd-border)] pt-4"
    >
      <p className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
        Page {pagination.page} of {pagination.total_pages} ({pagination.total_items} properties)
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!pagination.has_prev}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Previous</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!pagination.has_next}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
