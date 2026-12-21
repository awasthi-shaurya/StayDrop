import type { DecimalString } from "./offer.schema";

export type SavingsStatus = "Potential" | "Verified" | "Realised";

export interface SwitchingCostBreakdown {
  cancellation_fee?: DecimalString | null;
  non_refundable_loss?: DecimalString | null;
  new_booking_fees?: DecimalString | null;
}

export interface SavingsEvent {
  savings_event_id: string;
  booking_id: string;
  observation_id: string;
  currency: string;
  original_total: DecimalString;
  alternative_total: DecimalString;
  gross: DecimalString;
  known_switch_costs: DecimalString | null;
  cost_breakdown?: SwitchingCostBreakdown | null;
  estimated_net: DecimalString | null;
  unknown_cost_reason: string | null;
  verified_threshold_met?: boolean | null;
  status: SavingsStatus;
  recorded_at: string;
}

export interface SavingsBucketMetric {
  currency: string;
  gross: DecimalString | null;
  estimated_net: DecimalString | null;
  unknown_cost_reason: string | null;
}

export interface RealisedSavingsMetric {
  currency: string;
  amount: DecimalString | null;
  reported_by_user: boolean;
  reported_at: string | null;
}

export interface DashboardSavingsSummary {
  potential: SavingsBucketMetric | null;
  verified_opportunity: SavingsBucketMetric | null;
  realised: RealisedSavingsMetric | null;
}
