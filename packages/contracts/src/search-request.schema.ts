import {
  isUnsupportedNonIndiaQuery,
  MVP_DEFAULT_CURRENCY,
  MVP_DEFAULT_TIMEZONE,
} from "@staydrop/config/region-policy";
import { SEARCH_OCCUPANCY_BOUNDS } from "@staydrop/config/search-quotas";

export type SearchQueryType = "destination" | "hotel";

export interface StayDates {
  check_in: string;
  check_out: string;
  timezone?: string;
}

export interface OccupancyCriteria {
  rooms: number;
  adults: number;
  children: number;
  child_ages: number[];
}

export interface SearchQueryInput {
  type: SearchQueryType;
  value: string;
  canonical_destination_id?: string;
  canonical_hotel_id?: string;
}

export interface SearchCriteria {
  query: SearchQueryInput;
  stay: StayDates;
  occupancy: OccupancyCriteria;
  currency: string;
}

export interface DestinationSuggestion {
  id: string;
  label: string;
  type: SearchQueryType;
  city: string;
  state: string;
  country_code: "IN";
}

export interface SearchDraftInput {
  queryType: SearchQueryType;
  queryValue: string;
  canonicalDestinationId?: string;
  canonicalHotelId?: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  adults: number;
  children: number;
  childAges: Array<number | null>;
}

export type SearchFieldKey =
  | "query"
  | "check_in"
  | "check_out"
  | "rooms"
  | "adults"
  | "children"
  | `child_ages.${number}`;

export type SearchValidationErrors = Partial<Record<SearchFieldKey, string>>;

export type SearchValidationResult =
  | { valid: true; criteria: SearchCriteria }
  | {
      valid: false;
      errors: SearchValidationErrors;
      firstInvalidField: SearchFieldKey;
    };

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseCalendarDateUtc(iso: string): number | null {
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

export function getTodayLocalIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function validateSearchDraft(
  draft: SearchDraftInput,
  todayLocalIso: string = getTodayLocalIsoDate(),
): SearchValidationResult {
  const errors: SearchValidationErrors = {};
  let firstInvalidField: SearchFieldKey | null = null;

  const setError = (field: SearchFieldKey, message: string) => {
    if (!errors[field]) {
      errors[field] = message;
    }
    if (!firstInvalidField) {
      firstInvalidField = field;
    }
  };

  const trimmedQuery = draft.queryValue.trim();
  if (trimmedQuery.length < SEARCH_OCCUPANCY_BOUNDS.MIN_QUERY_LENGTH) {
    setError(
      "query",
      `Enter at least ${SEARCH_OCCUPANCY_BOUNDS.MIN_QUERY_LENGTH} characters for an Indian destination or hotel.`,
    );
  } else if (trimmedQuery.length > SEARCH_OCCUPANCY_BOUNDS.MAX_QUERY_LENGTH) {
    setError(
      "query",
      `Keep search text under ${SEARCH_OCCUPANCY_BOUNDS.MAX_QUERY_LENGTH} characters.`,
    );
  } else if (isUnsupportedNonIndiaQuery(trimmedQuery)) {
    setError(
      "query",
      "StayDrop currently covers hotels located in India only.",
    );
  }

  const todayMs = parseCalendarDateUtc(todayLocalIso) ?? Date.now();
  const checkInMs = parseCalendarDateUtc(draft.checkIn);
  const checkOutMs = parseCalendarDateUtc(draft.checkOut);

  if (checkInMs === null) {
    setError("check_in", "Select a valid check-in date.");
  } else if (checkInMs < todayMs) {
    setError("check_in", "Check-in date cannot be in the past.");
  } else {
    const advanceDays = Math.round((checkInMs - todayMs) / 86_400_000);
    if (advanceDays > SEARCH_OCCUPANCY_BOUNDS.MAX_ADVANCE_DAYS) {
      setError(
        "check_in",
        `Check-in must be within ${SEARCH_OCCUPANCY_BOUNDS.MAX_ADVANCE_DAYS} days from today.`,
      );
    }
  }

  if (checkOutMs === null) {
    setError("check_out", "Select a valid check-out date.");
  } else if (checkInMs !== null) {
    const nights = Math.round((checkOutMs - checkInMs) / 86_400_000);
    if (nights <= 0) {
      setError("check_out", "Check-out must be after check-in.");
    } else if (nights > SEARCH_OCCUPANCY_BOUNDS.MAX_STAY_NIGHTS) {
      setError(
        "check_out",
        `Stay length cannot exceed ${SEARCH_OCCUPANCY_BOUNDS.MAX_STAY_NIGHTS} nights.`,
      );
    }
  }

  if (
    !Number.isInteger(draft.rooms) ||
    draft.rooms < SEARCH_OCCUPANCY_BOUNDS.MIN_ROOMS ||
    draft.rooms > SEARCH_OCCUPANCY_BOUNDS.MAX_ROOMS
  ) {
    setError(
      "rooms",
      `Rooms must be between ${SEARCH_OCCUPANCY_BOUNDS.MIN_ROOMS} and ${SEARCH_OCCUPANCY_BOUNDS.MAX_ROOMS}.`,
    );
  }

  if (
    !Number.isInteger(draft.adults) ||
    draft.adults < SEARCH_OCCUPANCY_BOUNDS.MIN_ADULTS ||
    draft.adults > SEARCH_OCCUPANCY_BOUNDS.MAX_ADULTS
  ) {
    setError(
      "adults",
      `Adults must be between ${SEARCH_OCCUPANCY_BOUNDS.MIN_ADULTS} and ${SEARCH_OCCUPANCY_BOUNDS.MAX_ADULTS}.`,
    );
  } else if (draft.adults < draft.rooms) {
    setError("adults", "Include at least one adult per room.");
  }

  if (
    !Number.isInteger(draft.children) ||
    draft.children < SEARCH_OCCUPANCY_BOUNDS.MIN_CHILDREN ||
    draft.children > SEARCH_OCCUPANCY_BOUNDS.MAX_CHILDREN
  ) {
    setError(
      "children",
      `Children must be between ${SEARCH_OCCUPANCY_BOUNDS.MIN_CHILDREN} and ${SEARCH_OCCUPANCY_BOUNDS.MAX_CHILDREN}.`,
    );
  }

  const normalizedAges: number[] = [];
  for (let i = 0; i < draft.children; i++) {
    const age = draft.childAges[i];
    if (
      age === null ||
      age === undefined ||
      !Number.isInteger(age) ||
      age < SEARCH_OCCUPANCY_BOUNDS.MIN_CHILD_AGE ||
      age > SEARCH_OCCUPANCY_BOUNDS.MAX_CHILD_AGE
    ) {
      setError(
        `child_ages.${i}`,
        `Select age (${SEARCH_OCCUPANCY_BOUNDS.MIN_CHILD_AGE}–${SEARCH_OCCUPANCY_BOUNDS.MAX_CHILD_AGE}) for child ${i + 1}.`,
      );
    } else {
      normalizedAges.push(age);
    }
  }

  if (firstInvalidField !== null) {
    return {
      valid: false,
      errors,
      firstInvalidField,
    };
  }

  return {
    valid: true,
    criteria: {
      query: {
        type: draft.queryType,
        value: trimmedQuery,
        canonical_destination_id: draft.canonicalDestinationId,
        canonical_hotel_id: draft.canonicalHotelId,
      },
      stay: {
        check_in: draft.checkIn,
        check_out: draft.checkOut,
        timezone: MVP_DEFAULT_TIMEZONE,
      },
      occupancy: {
        rooms: draft.rooms,
        adults: draft.adults,
        children: draft.children,
        child_ages: normalizedAges,
      },
      currency: MVP_DEFAULT_CURRENCY,
    },
  };
}
