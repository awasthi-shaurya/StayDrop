import type {
  Alert,
  AlertListQuery,
  AlertListResponse,
} from "@staydrop/contracts/alert.schema";
import type { AssistantMessageResponse } from "@staydrop/contracts/assistant.schema";
import type { NotificationPreferences } from "@staydrop/contracts/notification.schema";
import type {
  AccountDeletionResponse,
  ConsentHistoryEntry,
  DataExportRequestResponse,
  UserProfile,
} from "@staydrop/contracts/privacy-request.schema";
import type {
  Booking,
  BookingConfirmInput,
  BookingConfirmResponse,
  BookingListQuery,
  BookingListResponse,
  BookingMetricsSummary,
  BookingUrlResponse,
} from "@staydrop/contracts/booking.schema";
import type { ComparisonFieldOutcome } from "@staydrop/contracts/comparison.schema";
import type { ExtractionResult } from "@staydrop/contracts/document-extraction.schema";
import type {
  Observation,
  PriceHistoryQuery,
  PriceHistoryResponse,
} from "@staydrop/contracts/monitoring.schema";
import type { ProviderRun } from "@staydrop/contracts/provider-coverage.schema";
import { createFixtureOffer } from "./offer-factory";

export function createFixtureBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    booking_id: "bkg-preview-001",
    hotel_id: "00000000-0000-4000-8000-000000000101",
    hotel_name: "Sample Courtyard Jaipur",
    city: "Jaipur",
    country_code: "IN",
    source_provider: "provider_a",
    sanitised_url: "https://provider-a.example.com/bookings/redacted",
    check_in: "2027-01-15",
    check_out: "2027-01-18",
    timezone: "Asia/Kolkata",
    occupancy: { rooms: 1, adults: 2, children: 0, child_ages: [] },
    room_name: "Deluxe King Room",
    meal_plan: "Breakfast included",
    cancellation: {
      refundable: true,
      deadline: "2027-01-12T18:00:00+05:30",
      penalty_amount: "0.00",
      policy_text: "Free cancellation until 12 Jan 2027 18:00 IST.",
      timezone: "Asia/Kolkata",
    },
    payment: { type: "pay_now", description: "Paid online" },
    original_total: "14200.00",
    currency: "INR",
    status: "Monitoring",
    monitoring_state: "Active",
    confirmed_at: "2026-12-18T11:00:00Z",
    updated_at: "2026-12-20T09:30:00Z",
    is_preview: true,
    ...overrides,
  };
}

export function createFixturePriceHistory(): PriceHistoryResponse {
  const offer = createFixtureOffer();
  return {
    booking_id: "bkg-preview-001",
    is_preview: true,
    checks: [
      {
        check_id: "chk-001",
        booking_id: "bkg-preview-001",
        provider: "provider_a",
        checked_at: "2026-12-20T03:30:00Z",
        outcome: "Success",
        coverage_status: "checked",
        duration_ms: 820,
        error_code: null,
      },
      {
        check_id: "chk-002",
        booking_id: "bkg-preview-001",
        provider: "provider_b",
        checked_at: "2026-12-20T03:31:00Z",
        outcome: "Failed",
        coverage_status: "inconclusive",
        duration_ms: 5000,
        error_code: "PROVIDER_TIMEOUT",
      },
    ],
    observations: [
      {
        observation_id: "obs-001",
        price_check_id: "chk-001",
        booking_id: "bkg-preview-001",
        provider: "provider_a",
        hotel_id: offer.hotel_id,
        observed_at: "2026-12-20T03:30:00Z",
        expires_at: "2026-12-20T09:30:00Z",
        price: offer.price,
        room: offer.room,
        meal_plan: offer.meal_plan,
        cancellation: offer.cancellation,
        payment: offer.payment,
        availability: offer.availability,
        post_booking_class: "EXACT_MATCH",
        rule_version: "v4.0-preview",
      },
    ],
  };
}

export type FixtureExtractionScenarioKey =
  | "high_confidence"
  | "mixed_confidence"
  | "missing_child_ages"
  | "failed_extraction";

export function createFixtureExtractionScenario(
  scenario: FixtureExtractionScenarioKey = "mixed_confidence",
): ExtractionResult {
  if (scenario === "failed_extraction") {
    return {
      extraction_id: "ext-preview-failed",
      document_id: "doc-preview-failed",
      booking_id: "bkg-preview-failed",
      status: "failed",
      stage_label: "Could not read structured fields from PDF.",
      model_version: "extract-v4.0-preview",
      schema_version: "v4.0",
      fields: {
        hotel_name: { value: null, confidence: "low", evidence: null, page_number: null },
        property_location: { value: null, confidence: "low", evidence: null, page_number: null },
        check_in: { value: null, confidence: "low", evidence: null, page_number: null },
        check_out: { value: null, confidence: "low", evidence: null, page_number: null },
        occupancy: {
          value: { rooms: 1, adults: 2, children: 0, child_ages: [] },
          confidence: "low",
          evidence: null,
          page_number: null,
        },
        room_name: { value: null, confidence: "low", evidence: null, page_number: null },
        bed_configuration: { value: null, confidence: "low", evidence: null, page_number: null },
        meal_plan: { value: null, confidence: "low", evidence: null, page_number: null },
        cancellation_refundable: { value: null, confidence: "low", evidence: null, page_number: null },
        cancellation_summary: { value: null, confidence: "low", evidence: null, page_number: null },
        payment_type: { value: "unknown", confidence: "low", evidence: null, page_number: null },
        taxes_and_fees: { value: null, confidence: "low", evidence: null, page_number: null },
        price_basis: { value: "ambiguous", confidence: "low", evidence: null, page_number: null },
        total_amount: { value: null, confidence: "low", evidence: null, page_number: null },
        currency: { value: "INR", confidence: "low", evidence: null, page_number: null },
      },
      missing_fields: [
        "hotel_name",
        "check_in",
        "check_out",
        "room_name",
        "total_amount",
      ],
      missing_required_fields: [
        "hotel_name",
        "check_in",
        "check_out",
        "room_name",
        "total_amount",
      ],
      warnings: [
        "Scanned document text could not be parsed reliably. Enter your reservation details manually below.",
      ],
      is_preview: true,
    };
  }

  if (scenario === "high_confidence") {
    return {
      extraction_id: "ext-preview-high",
      document_id: "doc-preview-high",
      booking_id: "bkg-preview-high",
      status: "completed",
      stage_label: "Extraction complete",
      model_version: "extract-v4.0-preview",
      schema_version: "v4.0",
      fields: {
        hotel_name: {
          value: "Sample Courtyard Jaipur",
          confidence: "high",
          evidence: "Property: Sample Courtyard Jaipur",
          page_number: 1,
        },
        property_location: {
          value: "MI Road, Jaipur, Rajasthan, India",
          confidence: "high",
          evidence: "Address: MI Road, Jaipur, Rajasthan",
          page_number: 1,
        },
        check_in: {
          value: "2027-02-10",
          confidence: "high",
          evidence: "Check-in: 10 Feb 2027 (14:00 IST)",
          page_number: 1,
        },
        check_out: {
          value: "2027-02-13",
          confidence: "high",
          evidence: "Check-out: 13 Feb 2027 (11:00 IST)",
          page_number: 1,
        },
        occupancy: {
          value: { rooms: 1, adults: 2, children: 0, child_ages: [] },
          confidence: "high",
          evidence: "1 Room, 2 Adults",
          page_number: 1,
        },
        room_name: {
          value: "Deluxe King Room",
          confidence: "high",
          evidence: "Room Type: Deluxe King Room",
          page_number: 1,
        },
        bed_configuration: {
          value: "1 King Bed",
          confidence: "high",
          evidence: "Bedding: 1 King Bed",
          page_number: 1,
        },
        meal_plan: {
          value: "Breakfast included",
          confidence: "high",
          evidence: "Board: Daily Breakfast Included",
          page_number: 1,
        },
        cancellation_refundable: {
          value: true,
          confidence: "high",
          evidence: "Free cancellation until 07 Feb 2027 18:00 IST",
          page_number: 2,
        },
        cancellation_summary: {
          value: "Free cancellation until 07 Feb 2027 18:00 IST.",
          confidence: "high",
          evidence: "Free cancellation until 07 Feb 2027 18:00 IST",
          page_number: 2,
        },
        payment_type: {
          value: "pay_now",
          confidence: "high",
          evidence: "Payment status: Paid in full online",
          page_number: 1,
        },
        taxes_and_fees: {
          value: "2400.00",
          confidence: "high",
          evidence: "Taxes & GST: INR 2,400.00",
          page_number: 1,
        },
        price_basis: {
          value: "full_stay",
          confidence: "high",
          evidence: "Total Stay Charge (3 nights incl. GST): INR 22,400.00",
          page_number: 1,
        },
        total_amount: {
          value: "22400.00",
          confidence: "high",
          evidence: "Total Payable: INR 22,400.00",
          page_number: 1,
        },
        currency: {
          value: "INR",
          confidence: "high",
          evidence: "Currency: INR",
          page_number: 1,
        },
      },
      missing_fields: [],
      missing_required_fields: [],
      warnings: [],
      is_preview: true,
    };
  }

  if (scenario === "missing_child_ages") {
    return {
      extraction_id: "ext-preview-children",
      document_id: "doc-preview-children",
      booking_id: "bkg-preview-children",
      status: "completed",
      stage_label: "Review required: child ages missing",
      model_version: "extract-v4.0-preview",
      schema_version: "v4.0",
      fields: {
        hotel_name: {
          value: "Sample Backwater Resort Kumarakom",
          confidence: "high",
          evidence: "Hotel: Sample Backwater Resort Kumarakom",
          page_number: 1,
        },
        property_location: {
          value: "Kumarakom, Kerala, India",
          confidence: "high",
          evidence: "Kumarakom, Kerala",
          page_number: 1,
        },
        check_in: {
          value: "2027-03-04",
          confidence: "high",
          evidence: "Arrival: 04 Mar 2027",
          page_number: 1,
        },
        check_out: {
          value: "2027-03-07",
          confidence: "high",
          evidence: "Departure: 07 Mar 2027",
          page_number: 1,
        },
        occupancy: {
          value: { rooms: 1, adults: 2, children: 2, child_ages: [] },
          confidence: "low",
          evidence: "Guests: 2 Adults, 2 Children (ages not stated on voucher)",
          page_number: 1,
        },
        room_name: {
          value: "Lakefront Villa",
          confidence: "high",
          evidence: "Category: Lakefront Villa",
          page_number: 1,
        },
        bed_configuration: {
          value: null,
          confidence: "low",
          evidence: null,
          page_number: null,
        },
        meal_plan: {
          value: "Breakfast included",
          confidence: "medium",
          evidence: "Includes morning buffet",
          page_number: 1,
        },
        cancellation_refundable: {
          value: null,
          confidence: "low",
          evidence: "See supplier terms on voucher",
          page_number: 2,
        },
        cancellation_summary: {
          value: null,
          confidence: "low",
          evidence: "Cancellation terms unclear in voucher footnote.",
          page_number: 2,
        },
        payment_type: {
          value: "unknown",
          confidence: "low",
          evidence: null,
          page_number: null,
        },
        taxes_and_fees: {
          value: "3600.00",
          confidence: "high",
          evidence: "GST: INR 3,600.00",
          page_number: 1,
        },
        price_basis: {
          value: "full_stay",
          confidence: "high",
          evidence: "Total 3-night amount: INR 33,600.00",
          page_number: 1,
        },
        total_amount: {
          value: "33600.00",
          confidence: "high",
          evidence: "INR 33,600.00",
          page_number: 1,
        },
        currency: {
          value: "INR",
          confidence: "high",
          evidence: "INR",
          page_number: 1,
        },
      },
      missing_fields: ["child_ages", "cancellation_summary"],
      missing_required_fields: ["child_ages"],
      warnings: [
        "Child count is 2, but individual child ages were not found on the confirmation.",
      ],
      is_preview: true,
    };
  }

  return {
    extraction_id: "ext-preview-mixed",
    document_id: "doc-preview-mixed",
    booking_id: "bkg-preview-mixed",
    status: "completed",
    stage_label: "Review required",
    model_version: "extract-v4.0-preview",
    schema_version: "v4.0",
    fields: {
      hotel_name: {
        value: "Sample Heritage Haveli Udaipur",
        confidence: "high",
        evidence: "Sample Heritage Haveli Udaipur",
        page_number: 1,
      },
      property_location: {
        value: "Pichola, Udaipur, Rajasthan",
        confidence: "medium",
        evidence: "Near Lake Pichola, Udaipur",
        page_number: 1,
      },
      check_in: {
        value: "2027-02-18",
        confidence: "high",
        evidence: "Check-in: Thu 18 Feb 2027",
        page_number: 1,
      },
      check_out: {
        value: "2027-02-21",
        confidence: "high",
        evidence: "Check-out: Sun 21 Feb 2027",
        page_number: 1,
      },
      occupancy: {
        value: { rooms: 1, adults: 2, children: 0, child_ages: [] },
        confidence: "high",
        evidence: "2 Adults, 1 Room",
        page_number: 1,
      },
      room_name: {
        value: "Heritage Courtyard Room",
        confidence: "medium",
        evidence: "Courtyard Room (Heritage Wing)",
        page_number: 1,
      },
      bed_configuration: {
        value: null,
        confidence: "low",
        evidence: null,
        page_number: null,
      },
      meal_plan: {
        value: null,
        confidence: "low",
        evidence: "Meal plan not stated clearly in confirmation",
        page_number: 1,
      },
      cancellation_refundable: {
        value: null,
        confidence: "low",
        evidence: "Page 1 mentions refundable rate; Page 2 notes 1-night retention.",
        page_number: 2,
      },
      cancellation_summary: {
        value: "1-night retention if cancelled within 48 hours of arrival.",
        confidence: "low",
        evidence: "Contradictory cancellation clauses across page 1 and page 2.",
        page_number: 2,
      },
      payment_type: {
        value: "pay_later",
        confidence: "medium",
        evidence: "Pay at property upon check-in",
        page_number: 1,
      },
      taxes_and_fees: {
        value: null,
        confidence: "low",
        evidence: null,
        page_number: null,
      },
      price_basis: {
        value: "ambiguous",
        confidence: "low",
        evidence: "Amount INR 8,500.00 shown without per-night vs total label.",
        page_number: 1,
      },
      total_amount: {
        value: "8500.00",
        confidence: "medium",
        evidence: "INR 8,500.00",
        page_number: 1,
      },
      currency: {
        value: "INR",
        confidence: "high",
        evidence: "INR",
        page_number: 1,
      },
    },
    missing_fields: ["price_basis", "meal_plan", "taxes_and_fees"],
    missing_required_fields: ["price_basis"],
    contradictory_fields: ["cancellation_summary"],
    warnings: [
      "Price basis is ambiguous: clarify whether INR 8,500.00 is per night, full stay, or a deposit.",
      "Cancellation terms show conflicting notes and require manual verification.",
    ],
    is_preview: true,
  };
}

export function createFixtureUrlIntakeResponse(rawUrl: string): BookingUrlResponse {
  if (rawUrl.includes("localhost") || rawUrl.startsWith("http://")) {
    return {
      booking_id: "",
      state: "Error",
      resolution_state: "UNSAFE_URL",
      sanitised_source: null,
      extraction_state: "failed",
      missing_fields: [],
      message:
        "URL rejected by safety rules. Only public HTTPS booking links are supported, or upload your PDF confirmation instead.",
      is_preview: true,
    };
  }
  if (rawUrl.includes("unsupported")) {
    return {
      booking_id: "",
      state: "Error",
      resolution_state: "UNSUPPORTED_DOMAIN",
      sanitised_source: rawUrl,
      extraction_state: "failed",
      missing_fields: [],
      message:
        "This provider link cannot be parsed automatically. Upload your PDF confirmation or enter details manually.",
      is_preview: true,
    };
  }
  if (rawUrl.includes("pdf-needed")) {
    return {
      booking_id: "bkg-preview-url-pdf",
      state: "Draft",
      resolution_state: "NEEDS_PDF",
      sanitised_source: rawUrl,
      extraction_state: "failed",
      missing_fields: ["cancellation_summary", "total_amount"],
      message:
        "This link does not expose full booking terms publicly. Upload your confirmation PDF to complete extraction.",
      is_preview: true,
    };
  }
  return {
    booking_id: "bkg-preview-high",
    state: "NeedsConfirmation",
    resolution_state: "RESOLVED",
    sanitised_source: rawUrl,
    extraction_state: "completed",
    missing_fields: [],
    message: "Public booking link parsed for review. Confirm all fields before saving.",
    is_preview: true,
  };
}

export function createFixtureConfirmResponse(
  bookingId: string,
  input: BookingConfirmInput,
  eligible = true,
): BookingConfirmResponse {
  const booking = createFixtureBooking({
    booking_id: bookingId,
    hotel_name: input.hotel_name,
    property_location: input.property_location,
    city: input.city,
    check_in: input.check_in,
    check_out: input.check_out,
    occupancy: input.occupancy,
    room_name: input.room_category,
    room_category: input.room_category,
    bed_configuration: input.bed_configuration,
    meal_plan: input.meal_plan ?? "unknown",
    cancellation: input.cancellation,
    payment: input.payment,
    taxes_and_fees: input.taxes_and_fees,
    price_basis: input.price_basis,
    original_total: input.original_total,
    currency: input.currency,
    status: eligible ? "Monitoring" : "Ready",
    monitoring_state: eligible ? "Active" : "NoAuthorizedSource",
  });

  return {
    booking,
    monitoring_eligible: eligible,
    monitoring_eligibility_reason: eligible
      ? "Mandatory fields confirmed and one authorised India rate source matches this property (illustrative preview)."
      : "Reservation saved as Ready, but monitoring is paused because no authorised source currently matches this property.",
    is_preview: true,
  };
}

export const PREVIEW_MONITORING_RUNS: ProviderRun[] = [
  {
    id: "chk-run-a",
    provider: "provider_a",
    outcome: "Success",
    coverage_status: "checked",
    started_at: "2026-12-20T03:29:50Z",
    finished_at: "2026-12-20T03:30:00Z",
    error_code: null,
    message: null,
  },
  {
    id: "chk-run-b",
    provider: "provider_b",
    outcome: "Failed",
    coverage_status: "inconclusive",
    started_at: "2026-12-20T03:29:50Z",
    finished_at: "2026-12-20T03:31:00Z",
    error_code: "PROVIDER_TIMEOUT",
    message: "Source timed out during monitoring check.",
  },
  {
    id: "chk-run-c",
    provider: "provider_c",
    outcome: "RateLimited",
    coverage_status: "rate_limited",
    started_at: "2026-12-20T03:29:50Z",
    finished_at: "2026-12-20T03:29:55Z",
    error_code: "RATE_LIMIT_429",
    message: "Rate quota reached for this cycle.",
  },
];

export function createFixtureDashboardSummary(
  overrides: Partial<BookingMetricsSummary> = {},
): BookingMetricsSummary {
  return {
    active_bookings_count: 2,
    latest_monitoring_activity_at: "2026-12-20T03:30:00Z",
    savings: {
      potential: {
        currency: "INR",
        gross: "2600.00",
        estimated_net: null,
        unknown_cost_reason: "Comparable alternative terms require manual review.",
      },
      verified_opportunity: {
        currency: "INR",
        gross: "1800.00",
        estimated_net: null,
        unknown_cost_reason: "Cancellation or rebooking switch fee cannot be calculated yet.",
      },
      realised: {
        currency: "INR",
        amount: null,
        reported_by_user: false,
        reported_at: null,
      },
    },
    recent_provider_runs: PREVIEW_MONITORING_RUNS,
    ...overrides,
  };
}

export function createFixtureDashboardBookingsList(): Booking[] {
  return [
    createFixtureBooking({
      booking_id: "bkg-preview-001",
      hotel_name: "Sample Courtyard Jaipur",
      property_location: "MI Road, Jaipur, Rajasthan",
      city: "Jaipur",
      check_in: "2027-01-15",
      check_out: "2027-01-18",
      original_total: "14200.00",
      status: "Monitoring",
      monitoring_state: "Active",
      masked_reference: "SD-••••4821",
      last_successful_check_at: "2026-12-20T03:30:00Z",
      next_scheduled_check_at: "2026-12-20T09:30:00Z",
      source_coverage: PREVIEW_MONITORING_RUNS,
      latest_exact_match: {
        provider: "provider_a",
        total: "12400.00",
        currency: "INR",
        observed_at: "2026-12-20T03:30:00Z",
        savings_gross: "1800.00",
        estimated_net: null,
      },
      alert_count: 1,
    }),
    createFixtureBooking({
      booking_id: "bkg-preview-002",
      hotel_name: "Sample Heritage Haveli Udaipur",
      property_location: "Lake Pichola, Udaipur, Rajasthan",
      city: "Udaipur",
      check_in: "2027-02-18",
      check_out: "2027-02-21",
      original_total: "25500.00",
      status: "Monitoring",
      monitoring_state: "Partial",
      masked_reference: "SD-••••1194",
      last_successful_check_at: "2026-12-20T03:15:00Z",
      next_scheduled_check_at: "2026-12-20T09:15:00Z",
      source_coverage: PREVIEW_MONITORING_RUNS.slice(0, 2),
      latest_exact_match: null,
      alert_count: 0,
    }),
    createFixtureBooking({
      booking_id: "bkg-preview-003",
      hotel_name: "Sample Backwater Resort Kumarakom",
      property_location: "Kumarakom, Kerala",
      city: "Kumarakom",
      check_in: "2027-03-04",
      check_out: "2027-03-07",
      original_total: "33600.00",
      status: "Paused",
      monitoring_state: "Paused",
      masked_reference: "SD-••••7709",
      last_successful_check_at: "2026-12-18T15:00:00Z",
      next_scheduled_check_at: null,
      source_coverage: [],
      latest_exact_match: null,
      alert_count: 0,
    }),
    createFixtureBooking({
      booking_id: "bkg-preview-004",
      hotel_name: "Sample Coastal Retreat Goa",
      property_location: "Benaulim, South Goa",
      city: "Goa",
      check_in: "2027-04-10",
      check_out: "2027-04-14",
      original_total: "41000.00",
      status: "Stopped",
      monitoring_state: "Stopped",
      masked_reference: "SD-••••9032",
      last_successful_check_at: "2026-12-15T12:00:00Z",
      next_scheduled_check_at: null,
      source_coverage: [],
      latest_exact_match: null,
      alert_count: 0,
    }),
  ];
}

export function createFixtureBookingsPageResponse(
  query: BookingListQuery = {},
  includeSummary = true,
): BookingListResponse {
  const all = createFixtureDashboardBookingsList();
  const filtered =
    query.status && query.status !== "all"
      ? all.filter((item) => item.status === query.status)
      : all;

  const sorted = [...filtered].sort((a, b) => {
    if (query.sort === "updated_desc") {
      return b.updated_at.localeCompare(a.updated_at);
    }
    if (query.sort === "last_checked_desc") {
      return (b.last_successful_check_at ?? "").localeCompare(
        a.last_successful_check_at ?? "",
      );
    }
    return a.check_in.localeCompare(b.check_in);
  });

  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, query.page_size ?? 10);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total: sorted.length,
    page,
    page_size: pageSize,
    summary: includeSummary ? createFixtureDashboardSummary() : null,
    is_preview: true,
  };
}

export type FixtureBookingDetailScenarioKey =
  | "verified_known_fee"
  | "verified_unknown_fee"
  | "non_refundable_alternative"
  | "failed_check"
  | "paused_booking";

function buildFullFieldOutcomes(
  overrides: Partial<Record<ComparisonFieldOutcome["field"], Partial<ComparisonFieldOutcome>>> = {},
): ComparisonFieldOutcome[] {
  const fields: Array<{
    field: ComparisonFieldOutcome["field"];
    summary: string;
  }> = [
    { field: "property", summary: "Matches confirmed India property." },
    { field: "dates", summary: "Same check-in and check-out dates." },
    { field: "occupancy", summary: "Same room count and guest occupancy." },
    { field: "room", summary: "Deluxe King Room matches confirmed booking." },
    { field: "meal_plan", summary: "Breakfast included." },
    { field: "cancellation", summary: "Free cancellation before confirmed deadline." },
    { field: "payment", summary: "Pay online terms match." },
    { field: "price", summary: "Full-stay total verified." },
    { field: "availability", summary: "Confirmed bookable inventory." },
  ];

  return fields.map(({ field, summary }) => ({
    field,
    equivalent: true,
    reason_code: "MATCH",
    summary,
    ...overrides[field],
  }));
}

export function createFixtureBookingDetailScenario(
  scenario: FixtureBookingDetailScenarioKey,
): { booking: Booking; history: PriceHistoryResponse } {
  const baseOffer = createFixtureOffer();

  if (scenario === "verified_known_fee") {
    const exactObs: Observation = {
      observation_id: "obs-known-fee-exact",
      price_check_id: "chk-known-01",
      booking_id: "bkg-detail-known-fee",
      provider: "provider_a",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-20T03:30:00Z",
      expires_at: "2099-01-01T00:00:00Z",
      price: {
        base: "11000.00",
        taxes: "1500.00",
        mandatory_fees: "0.00",
        total: "12500.00",
        total_complete: true,
        basis: "full_stay",
        currency: "INR",
      },
      room: { name: "Deluxe King Room", bed: "1 King Bed" },
      meal_plan: "Breakfast included",
      cancellation: {
        refundable: true,
        deadline: "2027-01-12T18:00:00+05:30",
        penalty_amount: "0.00",
        policy_text: "Free cancellation until 12 Jan 2027 18:00 IST.",
        timezone: "Asia/Kolkata",
      },
      payment: { type: "pay_now", description: "Paid online" },
      availability: "available",
      post_booking_class: "EXACT_MATCH",
      comparison_status_note: null,
      field_outcomes: buildFullFieldOutcomes(),
      differences_summary: [],
      savings: {
        savings_event_id: "sav-known-01",
        booking_id: "bkg-detail-known-fee",
        observation_id: "obs-known-fee-exact",
        currency: "INR",
        original_total: "16000.00",
        alternative_total: "12500.00",
        gross: "3500.00",
        known_switch_costs: "1200.00",
        cost_breakdown: {
          cancellation_fee: "1000.00",
          non_refundable_loss: "0.00",
          new_booking_fees: "200.00",
        },
        estimated_net: "2300.00",
        unknown_cost_reason: null,
        verified_threshold_met: true,
        status: "Verified",
        recorded_at: "2026-12-20T03:30:00Z",
      },
      rule_version: "v4.0-preview",
    };

    const nonRefComparable: Observation = {
      ...exactObs,
      observation_id: "obs-known-fee-alt",
      provider: "provider_b",
      price: {
        base: "10200.00",
        taxes: "1300.00",
        mandatory_fees: "0.00",
        total: "11500.00",
        total_complete: true,
        basis: "full_stay",
        currency: "INR",
      },
      cancellation: {
        refundable: false,
        deadline: null,
        penalty_amount: "11500.00",
        policy_text: "Strictly non-refundable upon booking.",
        timezone: "Asia/Kolkata",
      },
      post_booking_class: "COMPARABLE_ALTERNATIVE",
      comparison_status_note: null,
      field_outcomes: buildFullFieldOutcomes({
        cancellation: {
          equivalent: false,
          reason_code: "REFUNDABILITY_DIFFERENCE",
          summary: "Alternative is non-refundable; your booking is refundable.",
        },
      }),
      differences_summary: [
        "Non-refundable rate vs refundable original booking",
      ],
      savings: {
        savings_event_id: "sav-alt-01",
        booking_id: "bkg-detail-known-fee",
        observation_id: "obs-known-fee-alt",
        currency: "INR",
        original_total: "16000.00",
        alternative_total: "11500.00",
        gross: "4500.00",
        known_switch_costs: "1000.00",
        cost_breakdown: { cancellation_fee: "1000.00" },
        estimated_net: "3500.00",
        unknown_cost_reason: null,
        verified_threshold_met: false,
        status: "Potential",
        recorded_at: "2026-12-20T03:30:00Z",
      },
    };

    const booking = createFixtureBooking({
      booking_id: "bkg-detail-known-fee",
      original_total: "16000.00",
      status: "Monitoring",
      monitoring_state: "Active",
      masked_reference: "SD-••••4821",
      last_successful_check_at: "2026-12-20T03:30:00Z",
      next_scheduled_check_at: "2026-12-20T09:30:00Z",
      source_coverage: PREVIEW_MONITORING_RUNS,
      latest_exact_match: {
        provider: "provider_a",
        total: "12500.00",
        currency: "INR",
        observed_at: "2026-12-20T03:30:00Z",
        savings_gross: "3500.00",
        estimated_net: "2300.00",
      },
      alert_count: 1,
    });

    return {
      booking,
      history: {
        booking_id: booking.booking_id,
        is_preview: true,
        checks: [
          {
            check_id: "chk-known-01",
            booking_id: booking.booking_id,
            provider: "provider_a",
            checked_at: "2026-12-20T03:30:00Z",
            outcome: "Success",
            coverage_status: "checked",
            duration_ms: 680,
            error_code: null,
          },
          {
            check_id: "chk-known-02",
            booking_id: booking.booking_id,
            provider: "provider_c",
            checked_at: "2026-12-20T03:31:00Z",
            outcome: "Unavailable",
            coverage_status: "unavailable",
            duration_ms: 1900,
            error_code: "UPSTREAM_503",
          },
        ],
        observations: [exactObs, nonRefComparable],
      },
    };
  }

  if (scenario === "verified_unknown_fee") {
    const unknownFeeObs: Observation = {
      observation_id: "obs-unknown-fee-exact",
      price_check_id: "chk-unknown-01",
      booking_id: "bkg-detail-unknown-fee",
      provider: "provider_a",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-20T03:30:00Z",
      expires_at: "2099-01-01T00:00:00Z",
      price: {
        base: "11000.00",
        taxes: "1400.00",
        mandatory_fees: "0.00",
        total: "12400.00",
        total_complete: true,
        basis: "full_stay",
        currency: "INR",
      },
      room: { name: "Deluxe King Room", bed: "1 King Bed" },
      meal_plan: "Breakfast included",
      cancellation: {
        refundable: true,
        deadline: "2027-01-12T18:00:00+05:30",
        penalty_amount: null,
        policy_text: "Free cancellation until 12 Jan 2027 18:00 IST.",
        timezone: "Asia/Kolkata",
      },
      payment: { type: "pay_now", description: "Paid online" },
      availability: "available",
      post_booking_class: "EXACT_MATCH",
      comparison_status_note: null,
      field_outcomes: buildFullFieldOutcomes(),
      differences_summary: [],
      savings: {
        savings_event_id: "sav-unknown-01",
        booking_id: "bkg-detail-unknown-fee",
        observation_id: "obs-unknown-fee-exact",
        currency: "INR",
        original_total: "14200.00",
        alternative_total: "12400.00",
        gross: "1800.00",
        known_switch_costs: null,
        cost_breakdown: null,
        estimated_net: null,
        unknown_cost_reason:
          "Supplier cancellation penalty after midnight IST cannot be determined from your voucher.",
        verified_threshold_met: true,
        status: "Verified",
        recorded_at: "2026-12-20T03:30:00Z",
      },
      rule_version: "v4.0-preview",
    };

    const booking = createFixtureBooking({
      booking_id: "bkg-detail-unknown-fee",
      original_total: "14200.00",
      status: "Monitoring",
      monitoring_state: "Active",
      masked_reference: "SD-••••4822",
      last_successful_check_at: "2026-12-20T03:30:00Z",
      next_scheduled_check_at: "2026-12-20T09:30:00Z",
      source_coverage: PREVIEW_MONITORING_RUNS,
      latest_exact_match: {
        provider: "provider_a",
        total: "12400.00",
        currency: "INR",
        observed_at: "2026-12-20T03:30:00Z",
        savings_gross: "1800.00",
        estimated_net: null,
      },
    });

    return {
      booking,
      history: {
        booking_id: booking.booking_id,
        is_preview: true,
        checks: [
          {
            check_id: "chk-unknown-01",
            booking_id: booking.booking_id,
            provider: "provider_a",
            checked_at: "2026-12-20T03:30:00Z",
            outcome: "Success",
            coverage_status: "checked",
            duration_ms: 720,
            error_code: null,
          },
        ],
        observations: [unknownFeeObs],
      },
    };
  }

  if (scenario === "non_refundable_alternative") {
    const staleAlt: Observation = {
      observation_id: "obs-nonref-alt",
      price_check_id: "chk-nonref-01",
      booking_id: "bkg-detail-nonref",
      provider: "provider_b",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-19T12:00:00Z",
      expires_at: "2026-12-19T18:00:00Z",
      price: {
        base: "10000.00",
        taxes: "1200.00",
        mandatory_fees: "0.00",
        total: "11200.00",
        total_complete: true,
        basis: "full_stay",
        currency: "INR",
      },
      room: { name: "Deluxe King Room", bed: "1 King Bed" },
      meal_plan: "Room only",
      cancellation: {
        refundable: false,
        deadline: null,
        penalty_amount: "11200.00",
        policy_text: "Non-refundable; full stay forfeited on cancellation.",
        timezone: "Asia/Kolkata",
      },
      payment: { type: "pay_now", description: "Paid online" },
      availability: "limited",
      post_booking_class: "COMPARABLE_ALTERNATIVE",
      comparison_status_note: "Stale",
      field_outcomes: buildFullFieldOutcomes({
        meal_plan: {
          equivalent: false,
          reason_code: "MEAL_OMITTED",
          summary: "Room only vs Breakfast included on your confirmed booking.",
        },
        cancellation: {
          equivalent: false,
          reason_code: "NON_REFUNDABLE",
          summary: "Strictly non-refundable vs refundable original booking.",
        },
      }),
      differences_summary: [
        "Non-refundable vs refundable original",
        "Breakfast excluded vs included",
      ],
      savings: {
        savings_event_id: "sav-nonref-01",
        booking_id: "bkg-detail-nonref",
        observation_id: "obs-nonref-alt",
        currency: "INR",
        original_total: "14200.00",
        alternative_total: "11200.00",
        gross: "3000.00",
        known_switch_costs: null,
        estimated_net: null,
        unknown_cost_reason: "Alternative terms differ; not a verified Exact Match.",
        verified_threshold_met: false,
        status: "Potential",
        recorded_at: "2026-12-19T12:00:00Z",
      },
      rule_version: "v4.0-preview",
    };

    const notComp: Observation = {
      ...staleAlt,
      observation_id: "obs-not-comp",
      provider: "provider_c",
      room: { name: "Standard Twin Room", bed: "2 Twin Beds" },
      post_booking_class: "NOT_COMPARABLE",
      comparison_status_note: "Needs Evidence",
      field_outcomes: buildFullFieldOutcomes({
        room: {
          equivalent: false,
          reason_code: "DOWNGRADE",
          summary: "Standard Twin Room differs from Deluxe King Room.",
        },
      }),
      differences_summary: ["Lower room category (Standard Twin vs Deluxe King)"],
      savings: null,
    };

    const booking = createFixtureBooking({
      booking_id: "bkg-detail-nonref",
      original_total: "14200.00",
      status: "Monitoring",
      monitoring_state: "Active",
      masked_reference: "SD-••••4823",
      latest_exact_match: null,
      source_coverage: PREVIEW_MONITORING_RUNS,
    });

    return {
      booking,
      history: {
        booking_id: booking.booking_id,
        is_preview: true,
        checks: [
          {
            check_id: "chk-nonref-01",
            booking_id: booking.booking_id,
            provider: "provider_b",
            checked_at: "2026-12-19T12:00:00Z",
            outcome: "Success",
            coverage_status: "checked",
            duration_ms: 890,
            error_code: null,
          },
        ],
        observations: [staleAlt, notComp],
      },
    };
  }

  if (scenario === "failed_check") {
    const booking = createFixtureBooking({
      booking_id: "bkg-detail-failed",
      status: "Monitoring",
      monitoring_state: "Failed",
      masked_reference: "SD-••••4824",
      last_successful_check_at: null,
      next_scheduled_check_at: "2026-12-20T09:30:00Z",
      source_coverage: [PREVIEW_MONITORING_RUNS[1]!, PREVIEW_MONITORING_RUNS[2]!],
      latest_exact_match: null,
    });

    return {
      booking,
      history: {
        booking_id: booking.booking_id,
        is_preview: true,
        checks: [
          {
            check_id: "chk-fail-01",
            booking_id: booking.booking_id,
            provider: "provider_b",
            checked_at: "2026-12-20T03:31:00Z",
            outcome: "Failed",
            coverage_status: "inconclusive",
            duration_ms: 5000,
            error_code: "PROVIDER_TIMEOUT",
          },
          {
            check_id: "chk-fail-02",
            booking_id: booking.booking_id,
            provider: "provider_c",
            checked_at: "2026-12-20T03:31:15Z",
            outcome: "RateLimited",
            coverage_status: "rate_limited",
            duration_ms: 410,
            error_code: "RATE_LIMIT_429",
          },
        ],
        observations: [],
      },
    };
  }

  const pausedBooking = createFixtureBooking({
    booking_id: "bkg-detail-paused",
    status: "Paused",
    monitoring_state: "Paused",
    masked_reference: "SD-••••7709",
    last_successful_check_at: "2026-12-18T15:00:00Z",
    next_scheduled_check_at: null,
    source_coverage: PREVIEW_MONITORING_RUNS,
    latest_exact_match: null,
  });

  return {
    booking: pausedBooking,
    history: {
      booking_id: pausedBooking.booking_id,
      is_preview: true,
      checks: [],
      observations: [],
    },
  };
}

export function createFixtureMultiProviderHistoryScenario(
  bookingId = "bkg-preview-001",
  query: PriceHistoryQuery = {},
): PriceHistoryResponse {
  const baseOffer = createFixtureOffer();

  if (query.cursor === "cursor-page-2") {
    return {
      booking_id: bookingId,
      next_cursor: null,
      gap_threshold_hours: 12,
      is_preview: true,
      checks: [
        {
          check_id: "chk-hist-old-1",
          booking_id: bookingId,
          provider: "provider_a",
          checked_at: "2026-12-16T03:30:00Z",
          outcome: "Success",
          coverage_status: "checked",
          duration_ms: 710,
          error_code: null,
        },
      ],
      observations: [
        {
          observation_id: "obs-hist-old-1",
          price_check_id: "chk-hist-old-1",
          booking_id: bookingId,
          provider: "provider_a",
          hotel_id: baseOffer.hotel_id,
          observed_at: "2026-12-16T03:30:00Z",
          expires_at: "2026-12-16T09:30:00Z",
          price: {
            ...baseOffer.price,
            total: "14500.00",
            total_complete: true,
          },
          room: baseOffer.room,
          meal_plan: baseOffer.meal_plan,
          cancellation: baseOffer.cancellation,
          payment: baseOffer.payment,
          availability: "available",
          post_booking_class: "EXACT_MATCH",
          rule_version: "v4.0-preview",
        },
      ],
    };
  }

  const allObservations: Observation[] = [
    // Segment 1 for provider_a (before 26h gap)
    {
      observation_id: "obs-hist-a1",
      price_check_id: "chk-hist-1",
      booking_id: bookingId,
      provider: "provider_a",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-18T03:30:00Z",
      expires_at: "2099-01-01T00:00:00Z",
      price: { ...baseOffer.price, total: "14200.00", total_complete: true },
      room: baseOffer.room,
      meal_plan: baseOffer.meal_plan,
      cancellation: baseOffer.cancellation,
      payment: baseOffer.payment,
      availability: "available",
      post_booking_class: "EXACT_MATCH",
      rule_version: "v4.0-preview",
    },
    {
      observation_id: "obs-hist-a2",
      price_check_id: "chk-hist-2",
      booking_id: bookingId,
      provider: "provider_a",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-18T09:30:00Z",
      expires_at: "2099-01-01T00:00:00Z",
      price: { ...baseOffer.price, total: "13900.00", total_complete: true },
      room: baseOffer.room,
      meal_plan: baseOffer.meal_plan,
      cancellation: baseOffer.cancellation,
      payment: baseOffer.payment,
      availability: "available",
      post_booking_class: "EXACT_MATCH",
      rule_version: "v4.0-preview",
    },
    // Segment 2 for provider_a (after > 12h gap + failed check)
    {
      observation_id: "obs-hist-a3",
      price_check_id: "chk-hist-4",
      booking_id: bookingId,
      provider: "provider_a",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-19T12:00:00Z",
      expires_at: "2099-01-01T00:00:00Z",
      price: { ...baseOffer.price, total: "12800.00", total_complete: true },
      room: baseOffer.room,
      meal_plan: baseOffer.meal_plan,
      cancellation: baseOffer.cancellation,
      payment: baseOffer.payment,
      availability: "available",
      post_booking_class: "EXACT_MATCH",
      rule_version: "v4.0-preview",
    },
    {
      observation_id: "obs-hist-a4",
      price_check_id: "chk-hist-5",
      booking_id: bookingId,
      provider: "provider_a",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-20T03:30:00Z",
      expires_at: "2099-01-01T00:00:00Z",
      price: { ...baseOffer.price, total: "12400.00", total_complete: true },
      room: baseOffer.room,
      meal_plan: baseOffer.meal_plan,
      cancellation: baseOffer.cancellation,
      payment: baseOffer.payment,
      availability: "available",
      post_booking_class: "EXACT_MATCH",
      rule_version: "v4.0-preview",
    },
    // Multiple points for provider_b (Comparable Alternative)
    {
      observation_id: "obs-hist-b1",
      price_check_id: "chk-hist-b1",
      booking_id: bookingId,
      provider: "provider_b",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-18T09:45:00Z",
      expires_at: "2026-12-18T15:45:00Z",
      price: { ...baseOffer.price, total: "13100.00", total_complete: true },
      room: baseOffer.room,
      meal_plan: "Room only",
      cancellation: {
        refundable: false,
        deadline: null,
        penalty_amount: "13100.00",
        policy_text: "Non-refundable",
        timezone: "Asia/Kolkata",
      },
      payment: baseOffer.payment,
      availability: "limited",
      post_booking_class: "COMPARABLE_ALTERNATIVE",
      rule_version: "v4.0-preview",
    },
    {
      observation_id: "obs-hist-b2",
      price_check_id: "chk-hist-b2",
      booking_id: bookingId,
      provider: "provider_b",
      hotel_id: baseOffer.hotel_id,
      observed_at: "2026-12-20T03:45:00Z",
      expires_at: "2099-01-01T00:00:00Z",
      price: { ...baseOffer.price, total: "12100.00", total_complete: true },
      room: baseOffer.room,
      meal_plan: "Room only",
      cancellation: {
        refundable: false,
        deadline: null,
        penalty_amount: "12100.00",
        policy_text: "Non-refundable",
        timezone: "Asia/Kolkata",
      },
      payment: baseOffer.payment,
      availability: "limited",
      post_booking_class: "COMPARABLE_ALTERNATIVE",
      rule_version: "v4.0-preview",
    },
  ];

  const filteredObservations = allObservations.filter((obs) => {
    const day = obs.observed_at.slice(0, 10);
    if (query.from && day < query.from) return false;
    if (query.to && day > query.to) return false;
    return true;
  });

  return {
    booking_id: bookingId,
    next_cursor: "cursor-page-2",
    gap_threshold_hours: 12,
    is_preview: true,
    checks: [
      {
        check_id: "chk-hist-1",
        booking_id: bookingId,
        provider: "provider_a",
        checked_at: "2026-12-18T03:30:00Z",
        outcome: "Success",
        coverage_status: "checked",
        duration_ms: 690,
        error_code: null,
      },
      {
        check_id: "chk-hist-3-fail",
        booking_id: bookingId,
        provider: "provider_a",
        checked_at: "2026-12-18T21:00:00Z",
        outcome: "Failed",
        coverage_status: "inconclusive",
        duration_ms: 5000,
        error_code: "PROVIDER_TIMEOUT",
      },
      {
        check_id: "chk-hist-c-limit",
        booking_id: bookingId,
        provider: "provider_c",
        checked_at: "2026-12-19T12:15:00Z",
        outcome: "RateLimited",
        coverage_status: "rate_limited",
        duration_ms: 340,
        error_code: "RATE_LIMIT_429",
      },
    ],
    observations: filteredObservations,
  };
}

export function createFixtureAlertsScenarioList(): Alert[] {
  return [
    {
      alert_id: "alert-preview-unread",
      booking_id: "bkg-preview-001",
      hotel_name: "Sample Courtyard Jaipur",
      check_in: "2027-01-15",
      check_out: "2027-01-18",
      provider: "provider_a",
      post_booking_class: "EXACT_MATCH",
      alert_type: "verified_drop",
      offer_id: "offer-equiv-refundable",
      expires_at: "2099-01-01T00:00:00Z",
      availability: "available",
      dedup_key: "bkg-preview-001:provider_a:12400.00",
      condition_differences: [],
      authorised_provider_url:
        "https://provider-a.example.com/checkout/offer-equiv-refundable",
      savings: {
        savings_event_id: "sav-preview-001",
        booking_id: "bkg-preview-001",
        observation_id: "obs-001",
        currency: "INR",
        original_total: "14200.00",
        alternative_total: "12400.00",
        gross: "1800.00",
        known_switch_costs: null,
        estimated_net: null,
        unknown_cost_reason:
          "Cancellation penalty cannot be calculated yet from your voucher terms.",
        verified_threshold_met: true,
        status: "Verified",
        recorded_at: "2026-12-20T03:30:00Z",
      },
      observed_at: "2026-12-20T03:30:00Z",
      read_at: null,
      deep_link_available: true,
      delivery_records: [
        {
          delivery_id: "del-001-email",
          channel: "email",
          status: "Delivered",
          updated_at: "2026-12-20T03:30:08Z",
          failure_reason: null,
        },
        {
          delivery_id: "del-001-wa",
          channel: "whatsapp",
          status: "Sending",
          updated_at: "2026-12-20T03:30:09Z",
          failure_reason: null,
        },
      ],
      is_preview: true,
    },
    {
      alert_id: "alert-preview-read",
      booking_id: "bkg-preview-002",
      hotel_name: "Sample Heritage Haveli Udaipur",
      check_in: "2027-02-18",
      check_out: "2027-02-21",
      provider: "provider_a",
      post_booking_class: "EXACT_MATCH",
      alert_type: "verified_drop",
      offer_id: "offer-equiv-udaipur",
      expires_at: "2099-01-01T00:00:00Z",
      availability: "available",
      dedup_key: "bkg-preview-002:provider_a:22000.00",
      condition_differences: [],
      authorised_provider_url:
        "https://provider-a.example.com/checkout/offer-equiv-udaipur",
      savings: {
        savings_event_id: "sav-preview-002",
        booking_id: "bkg-preview-002",
        observation_id: "obs-002",
        currency: "INR",
        original_total: "25500.00",
        alternative_total: "22000.00",
        gross: "3500.00",
        known_switch_costs: "1000.00",
        cost_breakdown: { cancellation_fee: "1000.00" },
        estimated_net: "2500.00",
        unknown_cost_reason: null,
        verified_threshold_met: true,
        status: "Verified",
        recorded_at: "2026-12-19T09:00:00Z",
      },
      observed_at: "2026-12-19T09:00:00Z",
      read_at: "2026-12-19T12:00:00Z",
      deep_link_available: true,
      delivery_records: [
        {
          delivery_id: "del-002-email",
          channel: "email",
          status: "Delivered",
          updated_at: "2026-12-19T09:00:12Z",
          failure_reason: null,
        },
      ],
      is_preview: true,
    },
    {
      alert_id: "alert-preview-stale-fail",
      booking_id: "bkg-preview-001",
      hotel_name: "Sample Courtyard Jaipur",
      check_in: "2027-01-15",
      check_out: "2027-01-18",
      provider: "provider_b",
      post_booking_class: "EXACT_MATCH",
      alert_type: "verified_drop",
      offer_id: null,
      expires_at: "2026-12-18T00:00:00Z",
      availability: "unavailable",
      dedup_key: "bkg-preview-001:provider_b:12100.00",
      condition_differences: [
        "Recorded quote has expired; live availability requires a fresh provider check.",
      ],
      authorised_provider_url: null,
      savings: {
        savings_event_id: "sav-preview-003",
        booking_id: "bkg-preview-001",
        observation_id: "obs-003",
        currency: "INR",
        original_total: "14200.00",
        alternative_total: "12100.00",
        gross: "2100.00",
        known_switch_costs: null,
        estimated_net: null,
        unknown_cost_reason: "Supplier switching terms unavailable for expired offer.",
        verified_threshold_met: true,
        status: "Verified",
        recorded_at: "2026-12-17T18:00:00Z",
      },
      observed_at: "2026-12-17T18:00:00Z",
      read_at: null,
      deep_link_available: false,
      delivery_records: [
        {
          delivery_id: "del-003-email",
          channel: "email",
          status: "Failed",
          updated_at: "2026-12-17T18:00:25Z",
          failure_reason: "Mailbox temporarily unreachable (SMTP 451).",
        },
        {
          delivery_id: "del-003-wa",
          channel: "whatsapp",
          status: "Sent",
          updated_at: "2026-12-17T18:00:30Z",
          failure_reason: null,
        },
      ],
      is_preview: true,
    },
  ];
}

export function createFixtureAlertsListResponse(
  query: AlertListQuery = {},
  readOverrides: ReadonlyMap<string, string> = new Map(),
): AlertListResponse {
  const base = createFixtureAlertsScenarioList().map((a) => ({
    ...a,
    read_at: readOverrides.get(a.alert_id) ?? a.read_at,
  }));

  const unreadCount = base.filter((a) => a.read_at === null).length;

  const filtered = base.filter((a) => {
    if (query.unread_only && a.read_at !== null) return false;
    if (query.booking_id && query.booking_id !== "all" && a.booking_id !== query.booking_id) {
      return false;
    }
    if (
      query.post_booking_class &&
      query.post_booking_class !== "all" &&
      a.post_booking_class !== query.post_booking_class
    ) {
      return false;
    }
    return true;
  });

  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, query.page_size ?? 20);
  const start = (page - 1) * pageSize;

  return {
    alerts: filtered.slice(start, start + pageSize),
    unread_count: unreadCount,
    total: filtered.length,
    page,
    page_size: pageSize,
    is_preview: true,
  };
}

export function createFixtureUserProfile(
  overrides: Partial<UserProfile> = {},
): UserProfile {
  return {
    user_id: "usr-preview-001",
    display_name: "Ananya Verma",
    email: "ananya.verma@example.in",
    phone_e164: "+919876543210",
    locale: "en-IN",
    updated_at: "2026-12-20T05:00:00Z",
    is_preview: true,
    ...overrides,
  };
}

export function createFixtureNotificationPreferences(
  overrides: Partial<NotificationPreferences> = {},
): NotificationPreferences {
  return {
    email_enabled: true,
    in_app_enabled: true,
    whatsapp_enabled: false,
    email_updated_at: "2026-12-18T10:00:00Z",
    in_app_updated_at: "2026-12-18T10:00:00Z",
    whatsapp_opt_in_at: null,
    whatsapp_opt_out_at: null,
    whatsapp_route_configured: true,
    whatsapp_unavailable_reason: null,
    phone_e164: "+919876543210",
    consent_policy_version: "pilot-wa-v1.0",
    consent_text:
      "I explicitly consent to receive verified Exact Match price-drop alerts from StayDrop via WhatsApp at the verified E.164 phone number on my profile. I can opt out at any time in notification settings.",
    updated_at: "2026-12-20T05:00:00Z",
    is_preview: true,
    ...overrides,
  };
}

export function createFixtureConsentHistory(): ConsentHistoryEntry[] {
  return [
    {
      consent_id: "cns-preview-01",
      channel: "privacy_notice",
      action: "acknowledged",
      policy_version: "pilot-privacy-v4.0",
      recorded_at: "2026-12-18T10:00:00Z",
      is_preview: true,
    },
    {
      consent_id: "cns-preview-02",
      channel: "email",
      action: "opted_in",
      policy_version: "pilot-privacy-v4.0",
      recorded_at: "2026-12-18T10:00:00Z",
      is_preview: true,
    },
  ];
}

export function createFixtureDataExportResponse(): DataExportRequestResponse {
  return {
    export_id: "exp-preview-001",
    status: "requested",
    requested_at: "2026-12-20T10:00:00Z",
    download_url: null,
    expires_at: null,
    is_preview: true,
  };
}

export function createFixtureDeletionResponse(): AccountDeletionResponse {
  return {
    request_id: "del-preview-001",
    status: "requested",
    retention_summary:
      "Active monitoring stopped immediately; account deletion workflow queued pending published retention rules.",
    requested_at: "2026-12-20T10:05:00Z",
  };
}

export function createFixtureAssistantResponse(
  messageId = "msg-preview-001",
): AssistantMessageResponse {
  return {
    message_id: messageId,
    session_id: "sess-preview-001",
    answer:
      "Your Sample Courtyard Jaipur reservation (15–18 Jan 2027) had an Exact Match observation from provider_a at ₹12,400 on 20 Dec 2026 09:00 IST. StayDrop cannot invent live prices or execute rebookings.",
    grounded_sources: [
      {
        record_type: "booking",
        record_id: "bkg-preview-001",
        observed_at: "2026-12-20T03:30:00Z",
        provider: "provider_a",
      },
    ],
    created_at: "2026-12-20T10:06:00Z",
    is_preview: true,
  };
}
