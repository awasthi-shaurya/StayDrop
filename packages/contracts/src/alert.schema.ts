import type { PostBookingClass } from "./comparison.schema";
import type { OfferAvailability } from "./offer.schema";
import type { SavingsEvent } from "./savings.schema";

export type NotificationDeliveryStatus =
  | "Sending"
  | "Sent"
  | "Delivered"
  | "Failed";

export interface NotificationDeliveryRecord {
  delivery_id: string;
  channel: "email" | "whatsapp" | "in_app" | string;
  status: NotificationDeliveryStatus;
  updated_at: string;
  failure_reason?: string | null;
}

export interface Alert {
  alert_id: string;
  booking_id: string;
  hotel_name: string;
  check_in: string;
  check_out: string;
  provider: string;
  post_booking_class: PostBookingClass;
  savings: SavingsEvent;
  observed_at: string;
  read_at: string | null;
  deep_link_available: boolean;
  alert_type?: string | null;
  offer_id?: string | null;
  expires_at?: string | null;
  availability?: OfferAvailability;
  dedup_key?: string | null;
  condition_differences?: string[];
  authorised_provider_url?: string | null;
  delivery_records?: NotificationDeliveryRecord[];
  is_preview?: boolean;
}

export interface AlertListQuery {
  unread_only?: boolean;
  booking_id?: string;
  post_booking_class?: PostBookingClass | "all";
  page?: number;
  page_size?: number;
}

export interface AlertListResponse {
  alerts: Alert[];
  unread_count: number;
  total?: number;
  page?: number;
  page_size?: number;
  is_preview?: boolean;
}
