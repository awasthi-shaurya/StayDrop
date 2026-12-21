import type { HotelResult } from "@staydrop/contracts/search-result.schema";

export function createFixtureHotelResult(
  overrides: Partial<HotelResult> = {},
): HotelResult {
  return {
    canonical_hotel_id: "00000000-0000-4000-8000-000000000101",
    name: "Sample Courtyard Jaipur",
    address: "MI Road, Jaipur",
    city: "Jaipur",
    state: "Rajasthan",
    country_code: "IN",
    image_url: null,
    image_alt: "Sample Courtyard Jaipur property preview",
    best_total: "12400.00",
    best_total_complete: true,
    best_total_basis_label: "Lowest equivalent total",
    currency: "INR",
    offer_count: 3,
    has_equivalent_offers: true,
    refundable_available: true,
    meal_included_available: true,
    property_highlights: ["Breakfast option", "Free cancellation option"],
    last_observed_at: "2026-12-20T09:30:00Z",
    ...overrides,
  };
}

export function createFixtureHotelResultsList(): HotelResult[] {
  return [
    createFixtureHotelResult(),
    createFixtureHotelResult({
      canonical_hotel_id: "00000000-0000-4000-8000-000000000102",
      name: "Sample Heritage Haveli Jaipur",
      address: "Bani Park, Jaipur",
      best_total: "11564.00",
      best_total_complete: true,
      best_total_basis_label: null,
      offer_count: 2,
      has_equivalent_offers: false,
      refundable_available: false,
      meal_included_available: true,
      property_highlights: ["Non-refundable rate", "Breakfast included"],
      last_observed_at: "2026-12-20T09:28:00Z",
    }),
    createFixtureHotelResult({
      canonical_hotel_id: "00000000-0000-4000-8000-000000000103",
      name: "Sample Garden Suites Jaipur",
      address: "Civil Lines, Jaipur",
      best_total: null,
      best_total_complete: false,
      best_total_basis_label: null,
      offer_count: 1,
      has_equivalent_offers: false,
      refundable_available: true,
      meal_included_available: false,
      property_highlights: ["Taxes unconfirmed"],
      last_observed_at: "2026-12-20T09:25:00Z",
    }),
  ];
}
