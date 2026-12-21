import type { RetentionCategoryPolicy } from "@staydrop/contracts/privacy-request.schema";

export const RETENTION_UNPUBLISHED_NOTICE =
  "Exact retention durations remain an open pilot policy decision and will be published before the public pilot launch.";

export const RETENTION_CATEGORIES: readonly RetentionCategoryPolicy[] = [
  {
    category: "pdfs",
    label: "Confirmation PDFs",
    summary:
      "Uploaded hotel confirmation documents stored privately for extraction and user verification.",
    retention_text: null,
    duration_published: false,
  },
  {
    category: "extracted_fields",
    label: "Extracted reservation fields",
    summary:
      "Structured property, dates, occupancy, room, meal, cancellation, and confirmed total fields.",
    retention_text: null,
    duration_published: false,
  },
  {
    category: "price_observations",
    label: "Price observations & check logs",
    summary:
      "Timestamped provider rate observations and operational check outcome logs.",
    retention_text: null,
    duration_published: false,
  },
  {
    category: "notification_records",
    label: "Notification & consent records",
    summary:
      "Channel delivery statuses and opt-in / opt-out consent transition timestamps.",
    retention_text: null,
    duration_published: false,
  },
  {
    category: "security_logs",
    label: "Security & audit logs",
    summary:
      "Authentication, session security, and abuse-prevention records.",
    retention_text: null,
    duration_published: false,
  },
  {
    category: "account_data",
    label: "Account profile data",
    summary:
      "Display name, auth email, locale, and optional E.164 phone number for WhatsApp alerts.",
    retention_text: null,
    duration_published: false,
  },
] as const;
