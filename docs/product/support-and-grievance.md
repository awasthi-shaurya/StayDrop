# Support & Grievance Handling

- **Public Support Route (`/support`)**: Renders [`SupportRequestForm`](../../apps/web/src/features/support/support-request-form.tsx) and [`GrievanceContact`](../../apps/web/src/features/support/grievance-contact.tsx).
- **API Status**: `submitSupportRequest` in `packages/api-client/src/privacy.ts` calls `/api/v1/support/requests` (currently a `501 NOT_IMPLEMENTED` placeholder, cleanly surfaced as `"unavailable"` / `BACKEND CONTRACT PENDING` in UI).
- **Grounded Assistant (`/assistant`)**: Marked P1 via `createAssistantSession` / `sendAssistantMessage`; hidden or unavailable unless backend enables it, never performs booking changes, and discloses that live prices cannot be fabricated.
