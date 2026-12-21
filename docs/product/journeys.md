# StayDrop User Journeys

Mapped canonical path for `docs/user-journeys.md`. Distinguishes verified UI/client behavior from backend execution pending `501 NOT_IMPLEMENTED` endpoints.

## Journey A: Discover → Compare → Provider Click-Out

- **Flow**: Landing (`/`) or `/searches` (`SearchForm`) → `/searches/[searchId]` (`SearchResultsView`, `ProviderCoveragePanel`, `ResultsToolbar`) → `/searches/[searchId]/hotels/[hotelId]` (`HotelComparisonView`, `OfferComparisonTable`) → `POST /api/v1/offers/{offerId}/clickout`.
- **Verified Rules**: India-scope criteria (`currency: "INR"`, mandatory child ages `0–17`); provider outcomes (`Success`, `Partial`, `NoInventory`, `Unavailable`, `RateLimited`, `Failed`, `Unsupported`) rendered separately; `Equivalent Rate`, `Different / Comparable Rate`, and `Insufficient Data` grouped by server classification; incomplete totals excluded from winner highlight; server-returned HTTPS-only click-out URLs with post-click-out prompt to import booking.
- **Fixtures Mode vs Live**: With `NEXT_PUBLIC_PREVIEW_FIXTURES=true`, renders `@staydrop/testkit` preview payloads badged with `PreviewBadge`. With fixtures off, `/api/v1/searches` currently returns `501 NOT_IMPLEMENTED` (`NoLiveSource` / `unavailable` state).

## Journey B: Account Registration, Sign-In, & Session Recovery

- **Flow**: `/sign-up`, `/sign-in`, `/recover-access`, `/auth/callback`.
- **Verified UI Behavior**: Free-pilot notice (100-user cap context), mandatory unchecked privacy notice checkbox, optional password toggle (`44px` mobile touch target), non-enumerating Supabase error handling, sanitized `returnTo`, and session-expired prompt preserving current route. Live auth execution requires real Supabase env credentials.

## Journey C: Reservation Import (URL & Private PDF) → Review → Confirm

- **Flow**: `/bookings/new`, `/bookings/intake/url`, `/bookings/intake/pdf`.
- **Verified UI Behavior**: Two-tab intake without OTA credentials or card inputs; client HTTPS/host check + server resolution guidance (`RESOLVED`, `NEEDS_PDF`, `NEEDS_USER_INPUT`, `UNSUPPORTED_DOMAIN`, `UNSAFE_URL`, `FAILED`); `.pdf` type and size check (`<= 10 MiB`, `<= 20` pages); real XHR upload progress; confidence/evidence review retaining unknown/`null` cancellation, meal, and payment states; confirmation checkbox gate reporting honest monitoring eligibility.

## Journey D–H: Dashboard, Booking Detail, Price History, Alerts, Notifications, & Privacy

- **Dashboard (`/dashboard`) & Bookings (`/bookings`)**: Verified separated `Potential savings`, `Verified opportunity`, and `Realised savings` cards; per-region error isolation; masked booking refs (`SD-••••xxxx`).
- **Booking Detail (`/bookings/[bookingId]`)**: Post-booking classifications (`Exact Match`, `Comparable Alternative`, `Not Comparable`), itemized vs unknown switching costs, Pause/Resume/Edit/Remove controls, and `BACKEND CONTRACT PENDING` `stopBooking` stub.
- **Price History (`/bookings/[bookingId]/history`)**: SVG chart plotting completed observations only without interpolating across gaps; failed checks separated in collapsed operational table.
- **Alerts (`/alerts`, `/alerts/[alertId]`)**: Verified drop alerts vs Notification activity tab, mark-as-read cross-tab event sync, stale/failed delivery notices.
- **Settings & Privacy (`/settings/*`, `/privacy/*`)**: Unpreselected WhatsApp opt-in consent dialog, instant opt-out suppression, unpublished pilot retention notices, typed-confirmation deletion workflow (`BACKEND CONTRACT PENDING` endpoints degrade to `unavailable`).
