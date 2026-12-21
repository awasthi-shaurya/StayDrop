import type {
  ComparisonFieldOutcome,
  PostBookingClass,
} from "./comparison.schema";
import type {
  OfferAvailability,
  OfferCancellation,
  OfferPayment,
  OfferPrice,
  OfferRoom,
} from "./offer.schema";
import type { CoverageStatus, ProviderRunOutcome } from "./provider-coverage.schema";
import type { SavingsEvent } from "./savings.schema";

/**
 * A provider check attempt (success, timeout, rate-limit, error).
 * Stored separately from valid price observations so failed checks never fabricate price points.
 */
export interface PriceCheck {
  check_id: string;
  booking_id: string;
  provider: string;
  checked_at: string;
  outcome: ProviderRunOutcome;
  coverage_status: CoverageStatus;
  duration_ms: number | null;
  error_code: string | null;
}

/**
 * An immutable, valid provider offer observation recorded for a monitoring cycle.
 */
export interface Observation {
  observation_id: string;
  price_check_id: string;
  booking_id: string;
  provider: string;
  hotel_id: string;
  observed_at: string;
  expires_at: string | null;
  price: OfferPrice;
  room: OfferRoom;
  meal_plan: string | null;
  cancellation: OfferCancellation;
  payment: OfferPayment;
  availability: OfferAvailability;
  post_booking_class: PostBookingClass;
  comparison_status_note?: "Needs Evidence" | "Inconclusive" | "Stale" | string | null;
  field_outcomes?: ComparisonFieldOutcome[];
  differences_summary?: string[];
  savings?: SavingsEvent | null;
  rule_version: string;
}

export interface PriceHistoryQuery {
  from?: string;
  to?: string;
  cursor?: string | null;
}

export interface PriceHistoryResponse {
  booking_id: string;
  checks: PriceCheck[];
  observations: Observation[];
  next_cursor?: string | null;
  gap_threshold_hours?: number | null;
  is_preview?: boolean;
}
