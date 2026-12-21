# Frontend API Contracts & Pending Endpoints

All typed HTTP requests flow through `apiRequest` and `parseErrorEnvelope` in [`packages/api-client/src/client.ts`](../packages/api-client/src/client.ts) and [`packages/api-client/src/errors.ts`](../packages/api-client/src/errors.ts) using schema types in `packages/contracts/src/*.ts`.

## Verified Client Guarantees

- **Base URL**: `NEXT_PUBLIC_API_BASE_URL` (defaults to `/api/v1`).
- **Fixtures Isolation**: `isPreviewFixturesEnabled()` returns `true` strictly when `NEXT_PUBLIC_PREVIEW_FIXTURES === "true"`. Verified clean exclusion of `@staydrop/testkit` and fixture data from `apps/web/.next/static` and `.next/server/app` when disabled.
- **Error Envelope**: `{ error: { code, message, retryable, correlation_id } }` parsed into `StayDropApiError`. HTTP `404`, `501`, `503`, `0` (`NETWORK_UNAVAILABLE`), `NOT_IMPLEMENTED`, `SERVICE_UNAVAILABLE` set `isUnavailableStatus = true` -> mapped to discriminated `ResourceState` `"unavailable"`.
- **Idempotency**: `Idempotency-Key` header verified on `createSearch` (`POST /searches`) and `createOfferClickout` (`POST /offers/{id}/clickout`).
- **Click-out Safety**: `assertSafeHttpsRedirectUrl` rejects non-`https:` schemes (`http:`, `javascript:`) and allows opening only server-validated targets.
- **Money Type**: Decimal strings (`DecimalString`), never JS floats in API contracts or formatting (`formatINR`).

## SRD v4.0 `/api/v1` Endpoints (Frontend Implemented; Backend Currently `501`)

| Module | Endpoint(s) | Client File |
|---|---|---|
| Searches & Results | `POST /searches`, `GET /searches/{id}`, `GET /searches/{id}/results`, `GET /searches/{id}/hotels/{hotelId}/offers`, `GET /searches/{id}/comparison` | `packages/api-client/src/searches.ts` |
| Offers Click-out | `POST /offers/{offerId}/clickout` | `packages/api-client/src/offers.ts` |
| Bookings & Extraction | `POST /bookings/url`, `POST /bookings/documents/upload-url`, `POST /bookings/documents/{documentId}/process`, `GET /bookings/{id}/extraction`, `POST /bookings/{id}/confirm`, `GET/PATCH/DELETE /bookings/{id}`, `GET /bookings`, `POST /bookings/{id}/pause`, `POST /bookings/{id}/resume`, `GET /bookings/{id}/price-history` | `packages/api-client/src/bookings.ts` |
| Alerts & Preferences | `GET /alerts`, `POST /alerts/{id}/read`, `PATCH /notification-preferences` | `packages/api-client/src/alerts.ts` |
| P1 Assistant | `POST /assistant/sessions/{sessionId}/messages` | `packages/api-client/src/alerts.ts` |
| Health | `GET /health/live`, `GET /health/ready` | `apps/web/src/app/api/v1/health/**` (returns `501` placeholder) |

## `BACKEND CONTRACT PENDING` Endpoints

These client methods surface `unavailable` (`contractPending: true`) when the API returns `404` or `501`:

1. `suggestDestinations` — Destination/hotel autocomplete (`packages/api-client/src/searches.ts`).
2. `stopBooking` (`POST /bookings/{id}/stop`) — Dedicated permanent stop lifecycle action (`packages/api-client/src/bookings.ts`).
3. `getAlertDetail` / `markAllAlertsRead` / notification delivery activity — Alert detail & bulk read (`packages/api-client/src/alerts.ts`).
4. `getNotificationPreferences` (`GET /notification-preferences`) — Initial preferences read (`packages/api-client/src/alerts.ts`).
5. `createAssistantSession` (`POST /assistant/sessions`) — P1 assistant session initialization (`packages/api-client/src/alerts.ts`).
6. `getProfile`, `updateProfile`, `requestAccountDeletion`, `requestDataExport`, `getConsentHistory`, `submitSupportRequest` (`packages/api-client/src/privacy.ts`).
