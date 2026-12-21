# Privacy, Retention, & Data Handling

Mapped canonical path for `docs/privacy-and-data-handling.md` (alongside frozen `docs/architecture/privacy-data-inventory.md`).

## Retention Categories (`packages/config/src/retention-periods.ts`)

Exact retention durations remain an open pilot decision (`duration_published: false`, surfaced via `RETENTION_UNPUBLISHED_NOTICE`: *"Exact retention durations remain an open pilot policy decision and will be published before the public pilot launch."*):

1. Confirmation PDFs (`pdfs`) — stored privately for extraction and user verification.
2. Extracted reservation fields (`extracted_fields`).
3. Price observations & check logs (`price_observations`).
4. Notification & consent records (`notification_records`).
5. Security & audit logs (`security_logs`).
6. Account profile data (`account_data`).

## Verified Client Privacy Controls

- **Unpreselected Consent**: Sign-up privacy checkbox (`SignUpForm`) and WhatsApp notifications toggle (`WhatsappConsentControl`) default unchecked (`false`), requiring explicit confirmation dialog (`NotificationPreferencesWorkspace`) with recorded timestamps and immediate opt-out suppression.
- **No Credential Collection**: URL and PDF booking forms explicitly warn against entering OTA passwords, session cookies, or payment card numbers.
- **Reference Masking & Logging Hygiene**: `maskBookingReference` masks references in lists/headers (`SD-••••xxxx`). `0` `console.*` calls exist across `apps/web/src` and `packages/api-client/src`.
- **Privacy Export & Account Deletion**: UI supports data export request & typed-confirmation deletion request (`/privacy/export`, `/privacy/delete`), currently surfacing `"unavailable"` (`BACKEND CONTRACT PENDING`) when backend endpoints return `501`.
