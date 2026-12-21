export type DecimalString = string;

export type PriceBasis = "full_stay" | "per_night" | "per_room";

export interface OfferPrice {
  base: DecimalString | null;
  taxes: DecimalString | null;
  mandatory_fees: DecimalString | null;
  optional_charges?: DecimalString | null;
  total: DecimalString | null;
  total_complete: boolean;
  basis: PriceBasis;
  currency: string;
}

export interface OfferRoom {
  name: string;
  category?: string | null;
  bed?: string | null;
  max_occupancy?: number | null;
}

export interface OfferCancellation {
  refundable: boolean | null;
  deadline: string | null;
  penalty_amount: DecimalString | null;
  policy_text: string | null;
  timezone: string | null;
}

export type OfferPaymentType = "pay_now" | "pay_later" | "deposit" | "unknown";

export interface OfferPayment {
  type: OfferPaymentType;
  description?: string | null;
}

export type OfferAvailability = "available" | "limited" | "unavailable" | "unconfirmed";

export interface Offer {
  offer_id: string;
  provider: string;
  provider_offer_id: string;
  hotel_id: string;
  currency: string;
  price: OfferPrice;
  room: OfferRoom;
  meal_plan: string | null;
  cancellation: OfferCancellation;
  payment: OfferPayment;
  availability: OfferAvailability;
  observed_at: string;
  expires_at: string | null;
  is_stale?: boolean;
}
