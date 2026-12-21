import type { BookingPriceBasis } from "./booking.schema";
import type { DecimalString, OfferPaymentType } from "./offer.schema";
import type { OccupancyCriteria } from "./search-request.schema";

export type FieldConfidence = "high" | "medium" | "low";

export interface ExtractedField<T> {
  value: T | null;
  confidence: FieldConfidence;
  evidence: string | null;
  page_number: number | null;
}

export type ExtractedPriceBasisValue = BookingPriceBasis | "ambiguous";

export interface ExtractionResult {
  extraction_id: string;
  document_id: string;
  booking_id: string;
  status: "pending" | "completed" | "failed";
  stage_label?: string | null;
  model_version: string | null;
  schema_version: string;
  fields: {
    hotel_name: ExtractedField<string>;
    property_location?: ExtractedField<string>;
    check_in: ExtractedField<string>;
    check_out: ExtractedField<string>;
    occupancy: ExtractedField<OccupancyCriteria>;
    room_name: ExtractedField<string>;
    bed_configuration?: ExtractedField<string>;
    meal_plan: ExtractedField<string>;
    cancellation_refundable?: ExtractedField<boolean | null>;
    cancellation_summary: ExtractedField<string>;
    payment_type: ExtractedField<OfferPaymentType | string>;
    taxes_and_fees?: ExtractedField<DecimalString>;
    price_basis?: ExtractedField<ExtractedPriceBasisValue>;
    total_amount: ExtractedField<DecimalString>;
    currency: ExtractedField<string>;
  };
  missing_fields: string[];
  missing_required_fields?: string[];
  contradictory_fields?: string[];
  warnings: string[];
  is_preview?: boolean;
}

export interface UploadUrlResponse {
  document_id: string;
  booking_id?: string;
  signed_upload_url?: string;
  upload_url: string;
  expires_at: string;
}
