import type { PreBookingComparisonItem } from "@staydrop/contracts/comparison.schema";
import type { Offer } from "@staydrop/contracts/offer.schema";

export function createFixtureOffer(overrides: Partial<Offer> = {}): Offer {
  return {
    offer_id: "offer-equiv-refundable",
    provider: "Provider A",
    provider_offer_id: "pa-101",
    hotel_id: "00000000-0000-4000-8000-000000000101",
    currency: "INR",
    price: {
      base: "10508.47",
      taxes: "1891.53",
      mandatory_fees: "0.00",
      optional_charges: "500.00",
      total: "12400.00",
      total_complete: true,
      basis: "full_stay",
      currency: "INR",
    },
    room: {
      name: "Deluxe King Room",
      category: "Deluxe",
      bed: "1 King Bed",
      max_occupancy: 2,
    },
    meal_plan: "Breakfast included",
    cancellation: {
      refundable: true,
      deadline: "2027-01-12T18:00:00+05:30",
      penalty_amount: "0.00",
      policy_text: "Free cancellation until 12 Jan 2027 18:00 IST.",
      timezone: "Asia/Kolkata",
    },
    payment: {
      type: "pay_now",
      description: "Pay online at booking",
    },
    availability: "available",
    observed_at: "2026-12-20T09:30:00Z",
    expires_at: "2027-12-20T10:00:00Z",
    ...overrides,
  };
}

export function createFixtureComparisonItems(): PreBookingComparisonItem[] {
  const refundableOfferA = createFixtureOffer();
  const refundableOfferD = createFixtureOffer({
    offer_id: "offer-equiv-refundable-2",
    provider: "Provider D",
    provider_offer_id: "pd-404",
    price: {
      base: "11101.69",
      taxes: "1998.31",
      mandatory_fees: "0.00",
      total: "13100.00",
      total_complete: true,
      basis: "full_stay",
      currency: "INR",
    },
  });
  const nonRefundableOffer = createFixtureOffer({
    offer_id: "offer-non-refundable",
    provider: "Provider B",
    provider_offer_id: "pb-202",
    price: {
      base: "9800.00",
      taxes: "1764.00",
      mandatory_fees: "0.00",
      total: "11564.00",
      total_complete: true,
      basis: "full_stay",
      currency: "INR",
    },
    cancellation: {
      refundable: false,
      deadline: null,
      penalty_amount: "11564.00",
      policy_text: "Non-refundable booking. Full stay charged at booking.",
      timezone: "Asia/Kolkata",
    },
  });
  const incompleteTotalOffer = createFixtureOffer({
    offer_id: "offer-incomplete-total",
    provider: "Provider C",
    provider_offer_id: "pc-303",
    price: {
      base: "9950.00",
      taxes: null,
      mandatory_fees: null,
      total: null,
      total_complete: false,
      basis: "full_stay",
      currency: "INR",
    },
    availability: "unconfirmed",
    is_stale: true,
  });

  return [
    {
      offer: refundableOfferA,
      classification: "EQUIVALENT_RATE",
      availability_state: "CURRENT",
      rule_version: "v4.0-preview",
      affiliate_disclosure: "Illustrative partner link disclosure.",
      field_outcomes: [
        {
          field: "cancellation",
          equivalent: true,
          reason_code: "REFUNDABLE_MATCH",
          summary: "Free cancellation matches reference terms.",
        },
      ],
    },
    {
      offer: refundableOfferD,
      classification: "EQUIVALENT_RATE",
      availability_state: "CURRENT",
      rule_version: "v4.0-preview",
      field_outcomes: [
        {
          field: "cancellation",
          equivalent: true,
          reason_code: "REFUNDABLE_MATCH",
          summary: "Equivalent room, meals, and refundable policy.",
        },
      ],
    },
    {
      offer: nonRefundableOffer,
      classification: "DIFFERENT_COMPARABLE_RATE",
      availability_state: "CURRENT",
      rule_version: "v4.0-preview",
      field_outcomes: [
        {
          field: "cancellation",
          equivalent: false,
          reason_code: "NON_REFUNDABLE_DIFFERENCE",
          summary: "Non-refundable rate cannot be grouped with refundable rates.",
        },
      ],
    },
    {
      offer: incompleteTotalOffer,
      classification: "INSUFFICIENT_DATA",
      availability_state: "UNAVAILABLE_OR_STALE",
      rule_version: "v4.0-preview",
      field_outcomes: [
        {
          field: "price",
          equivalent: null,
          reason_code: "INCOMPLETE_TAXES_OR_FEES",
          summary: "Taxes and mandatory fees are missing; excluded from equivalent ranking.",
        },
      ],
    },
  ];
}
