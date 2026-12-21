import type {
  DecimalString,
  OfferCancellation,
  OfferPayment,
} from "./offer.schema";
import type { ProviderRun } from "./provider-coverage.schema";
import type { DashboardSavingsSummary } from "./savings.schema";
import type { OccupancyCriteria } from "./search-request.schema";

export type BookingStatus =
  | "Draft"
  | "NeedsConfirmation"
  | "Ready"
  | "Monitoring"
  | "Paused"
  | "Completed"
  | "Stopped"
  | "Error";

export type MonitoringDisplayState =
  | "Active"
  | "Scheduled"
  | "Processing"
  | "Partial"
  | "Failed"
  | "Paused"
  | "Completed"
  | "Stopped"
  | "PendingConfirmation"
  | "NoAuthorizedSource"
  | "Error";

export interface LatestExactMatchSummary {
  provider: string;
  total: DecimalString;
  currency: string;
  observed_at: string;
  savings_gross?: DecimalString | null;
  estimated_net?: DecimalString | null;
}

export type UrlResolutionState =
  | "RESOLVED"
  | "NEEDS_PDF"
  | "NEEDS_USER_INPUT"
  | "UNSUPPORTED_DOMAIN"
  | "UNSAFE_URL"
  | "FAILED";

export type BookingPriceBasis = "full_stay" | "per_night" | "deposit";

export interface Booking {
  booking_id: string;
  hotel_id: string | null;
  hotel_name: string;
  property_location?: string | null;
  city: string;
  country_code: "IN";
  source_provider: string;
  sanitised_url: string | null;
  check_in: string;
  check_out: string;
  timezone: string;
  occupancy: OccupancyCriteria;
  room_name: string | null;
  room_category?: string | null;
  bed_configuration?: string | null;
  meal_plan: string | null;
  cancellation: OfferCancellation;
  payment: OfferPayment;
  original_total: DecimalString | null;
  taxes_and_fees?: DecimalString | null;
  price_basis?: BookingPriceBasis;
  currency: string;
  status: BookingStatus;
  monitoring_state: MonitoringDisplayState;
  confirmed_at: string | null;
  updated_at: string;
  masked_reference?: string | null;
  last_successful_check_at?: string | null;
  next_scheduled_check_at?: string | null;
  source_coverage?: ProviderRun[];
  latest_exact_match?: LatestExactMatchSummary | null;
  alert_count?: number | null;
  resume_ineligible_reason?: string | null;
  is_preview?: boolean;
}

export type BookingSortOption =
  | "check_in_asc"
  | "updated_desc"
  | "last_checked_desc";

export interface BookingListQuery {
  status?: BookingStatus | "all";
  sort?: BookingSortOption;
  page?: number;
  page_size?: number;
}

export interface BookingMetricsSummary {
  active_bookings_count: number | null;
  latest_monitoring_activity_at: string | null;
  savings: DashboardSavingsSummary | null;
  recent_provider_runs?: ProviderRun[];
}

export interface BookingListResponse {
  items: Booking[];
  total: number;
  page: number;
  page_size: number;
  summary?: BookingMetricsSummary | null;
  is_preview?: boolean;
}

export interface BookingUrlSubmission {
  booking_url: string;
}

export interface BookingUrlResponse {
  booking_id: string;
  state: BookingStatus;
  resolution_state: UrlResolutionState;
  sanitised_source: string | null;
  extraction_state: "pending" | "completed" | "failed";
  missing_fields: string[];
  message?: string | null;
  is_preview?: boolean;
}

export interface BookingConfirmInput {
  hotel_name: string;
  property_location: string;
  city: string;
  check_in: string;
  check_out: string;
  occupancy: OccupancyCriteria;
  room_category: string;
  bed_configuration: string | null;
  meal_plan: string | null;
  cancellation: OfferCancellation;
  payment: OfferPayment;
  taxes_and_fees: DecimalString | null;
  original_total: DecimalString;
  price_basis: BookingPriceBasis;
  currency: string;
  edited_fields: string[];
  confirmed_accurate: boolean;
}

export interface BookingConfirmResponse {
  booking: Booking;
  monitoring_eligible: boolean;
  monitoring_eligibility_reason: string;
  is_preview?: boolean;
}

export interface BookingUpdateInput {
  hotel_name?: string;
  property_location?: string;
  city?: string;
  check_in?: string;
  check_out?: string;
  occupancy?: OccupancyCriteria;
  room_name?: string;
  room_category?: string;
  bed_configuration?: string | null;
  meal_plan?: string | null;
  cancellation?: OfferCancellation;
  payment?: OfferPayment;
  taxes_and_fees?: DecimalString | null;
  original_total?: DecimalString;
  price_basis?: BookingPriceBasis;
  currency?: string;
  edited_fields?: string[];
  confirmed_accurate?: boolean;
  material_change_acknowledged?: boolean;
}
