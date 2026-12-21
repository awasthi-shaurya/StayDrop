export interface UserProfile {
  user_id: string;
  display_name: string;
  email: string;
  phone_e164: string | null;
  locale: string;
  updated_at: string;
  is_preview?: boolean;
}

export interface UpdateUserProfileInput {
  display_name?: string;
  phone_e164?: string | null;
}

export interface AccountDeletionRequest {
  reason?: string;
  confirmation_text: string;
}

export interface AccountDeletionResponse {
  request_id: string;
  status: "requested" | "scheduled" | "completed";
  retention_summary: string;
  requested_at: string;
}

export type RetentionCategoryKey =
  | "pdfs"
  | "extracted_fields"
  | "price_observations"
  | "notification_records"
  | "security_logs"
  | "account_data";

export interface RetentionCategoryPolicy {
  category: RetentionCategoryKey;
  label: string;
  summary: string;
  retention_text: string | null;
  duration_published: boolean;
}

export interface DataExportRequestResponse {
  export_id: string;
  status: "requested" | "processing" | "ready" | "failed";
  requested_at: string;
  download_url?: string | null;
  expires_at?: string | null;
  is_preview?: boolean;
}

export interface ConsentHistoryEntry {
  consent_id: string;
  channel: "whatsapp" | "email" | "in_app" | "privacy_notice" | string;
  action: "opted_in" | "opted_out" | "acknowledged" | string;
  policy_version: string | null;
  recorded_at: string;
  is_preview?: boolean;
}

export interface SupportRequestInput {
  subject: string;
  category: "booking" | "alerts" | "privacy" | "technical" | "grievance";
  message: string;
  booking_id?: string | null;
}

export interface SupportRequestResponse {
  request_id: string;
  status: "received" | "pending";
  reference_code: string;
  created_at: string;
}
