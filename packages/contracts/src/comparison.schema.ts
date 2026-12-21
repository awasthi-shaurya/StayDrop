import type { Offer } from "./offer.schema";
import type { ProviderRun } from "./provider-coverage.schema";
import type { SearchCriteria } from "./search-request.schema";
import type { SearchSortOption } from "./search-result.schema";

export type PreBookingClass =
  | "EQUIVALENT_RATE"
  | "DIFFERENT_COMPARABLE_RATE"
  | "INSUFFICIENT_DATA";

export type PreBookingOfferState = "CURRENT" | "UNAVAILABLE_OR_STALE";

export type PostBookingClass =
  | "EXACT_MATCH"
  | "COMPARABLE_ALTERNATIVE"
  | "NOT_COMPARABLE";

export interface ComparisonFieldOutcome {
  field:
    | "property"
    | "dates"
    | "occupancy"
    | "room"
    | "meal_plan"
    | "cancellation"
    | "payment"
    | "price"
    | "availability";
  equivalent: boolean | null;
  reason_code: string;
  summary: string;
}

export interface HotelDetailHeader {
  canonical_hotel_id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  country_code: "IN";
  images?: Array<{ url: string; alt: string }>;
  room_summary?: string | null;
  identity_evidence_note?: string | null;
}

export interface PreBookingComparisonItem {
  offer: Offer;
  classification: PreBookingClass;
  availability_state: PreBookingOfferState;
  rule_version: string;
  field_outcomes: ComparisonFieldOutcome[];
  disclosure_text?: string | null;
  affiliate_disclosure?: string | null;
}

export interface ComparisonResponse {
  search_id: string;
  hotel_id: string;
  hotel?: HotelDetailHeader;
  criteria?: SearchCriteria;
  sort?: SearchSortOption;
  lowest_equivalent_offer_id?: string | null;
  offers: PreBookingComparisonItem[];
  provider_runs: ProviderRun[];
  is_preview?: boolean;
}
