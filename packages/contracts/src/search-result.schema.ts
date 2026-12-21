import type { NoLiveSourceState } from "./api-errors.schema";
import type { DecimalString } from "./offer.schema";
import type { ProviderRun } from "./provider-coverage.schema";
import type { SearchCriteria } from "./search-request.schema";

export type SearchLifecycleStatus =
  | "pending"
  | "partial"
  | "completed"
  | "no_live_source"
  | "expired"
  | "failed";

export type SearchSortOption =
  | "lowest_equivalent_total"
  | "lowest_total_overall"
  | "best_cancellation_flexibility";

export interface SearchFilterParams {
  refundable_only?: boolean;
  meal_included?: boolean;
  equivalent_only?: boolean;
}

export interface SearchResultsQuery extends SearchFilterParams {
  sort?: SearchSortOption;
  page?: number;
  page_size?: number;
}

export interface SearchPaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface SearchFacetOption {
  key: keyof SearchFilterParams;
  label: string;
  count?: number;
}

export interface SearchFacets {
  refundable_available?: boolean;
  meal_included_available?: boolean;
  equivalent_available?: boolean;
  options?: SearchFacetOption[];
}

export interface Search {
  search_id: string;
  criteria: SearchCriteria;
  status: SearchLifecycleStatus;
  created_at: string;
  expires_at: string;
  provider_runs: ProviderRun[];
  retry_after_ms?: number | null;
  no_live_source?: NoLiveSourceState;
  is_preview?: boolean;
}

export interface HotelResult {
  canonical_hotel_id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  country_code: "IN";
  image_url?: string | null;
  image_alt?: string | null;
  best_total: DecimalString | null;
  best_total_complete?: boolean;
  best_total_basis_label?: string | null;
  currency: string;
  offer_count: number;
  has_equivalent_offers: boolean;
  refundable_available?: boolean;
  meal_included_available?: boolean;
  property_highlights?: string[];
  last_observed_at: string | null;
}

export interface SearchResultsResponse {
  search_id: string;
  status: SearchLifecycleStatus;
  results: HotelResult[];
  provider_runs: ProviderRun[];
  pagination?: SearchPaginationMeta;
  facets?: SearchFacets;
  last_updated_at?: string | null;
  retry_after_ms?: number | null;
  no_live_source?: NoLiveSourceState;
  is_preview?: boolean;
}
