# Application State Machines & Classification Models

Every state enumerated below matches the TypeScript union definitions in `packages/contracts/src/` and `packages/api-client/src/`.

## 1. Generic Fetch / Resource State (`ResourceState<T>`)

Defined in `packages/contracts/src/api-errors.schema.ts`:
- `idle` | `loading` | `success` | `partial` | `empty` | `unavailable` (with optional `noLiveSource` or `contractPending`) | `error`.

## 2. Search State Machine

Defined in `packages/api-client/src/searches.ts`:
- UI lifecycle states: `Idle` → `Validating` → `Searching` → `Partial results` | `Completed` | `No inventory` | `Provider unavailable` | `Rate limited` | `Failed`.
- Provider run outcomes (`ProviderRunOutcome`): `Success` | `Partial` | `NoInventory` | `Unavailable` | `RateLimited` | `Failed` | `Unsupported`.
- Mapped UI coverage badges (`CoverageStatus`): `checked` | `inconclusive` | `no_inventory` | `unavailable` | `rate_limited` | `unsupported`.

## 3. Classification Separation (Pre-Booking vs Post-Booking)

These two taxonomies are strictly separated in code (`packages/contracts/src/comparison.schema.ts`, `@staydrop/ui/status-badge`):
- **Pre-booking (`PreBookingClass`)**:
  - `EQUIVALENT_RATE`: same canonical hotel, stay, occupancy, and material terms.
  - `DIFFERENT_COMPARABLE_RATE`: material conditions differ (e.g., non-refundable vs refundable).
  - `INSUFFICIENT_DATA`: missing total, unverified availability, or missing terms.
  - Plus `UNAVAILABLE_OR_STALE` freshness/availability state.
- **Post-booking (`PostBookingClass`)**:
  - `EXACT_MATCH`: eligible for Verified opportunity & verified drop alerts.
  - `COMPARABLE_ALTERNATIVE`: material terms differ; never triggers verified drop alerts.
  - `NOT_COMPARABLE`: excluded from savings opportunity.

## 4. Booking Import & Lifecycle States

- **Import states (`BookingImportStatus`)**: `Initial` → `Uploading` → `Uploaded` → `Extracting` → `Review required` → `Confirmed` | `Failed`.
- **URL resolution states (`UrlResolutionState`)**: `RESOLVED`, `NEEDS_PDF`, `NEEDS_USER_INPUT`, `UNSUPPORTED_DOMAIN`, `UNSAFE_URL`, `FAILED`.
- **Booking persistence status (`BookingStatus`)**: `Draft`, `NeedsConfirmation`, `Ready`, `Monitoring`, `Paused`, `Completed`, `Stopped`, `Error`.
- **Monitoring UI badge (`MonitoringDisplayState`)**: derived deterministically in `mapBookingToMonitoringDisplayState` (`apps/web/src/features/bookings/booking-status.tsx`) across `Active`, `Scheduled`, `Processing`, `Partial`, `Failed`, `Paused`, `Completed`, `Stopped`, `PendingConfirmation`, `NoAuthorizedSource`, `Error`.

## 5. Savings, Freshness, Alerts & Auth States

- **Savings States**: `Potential` | `Verified` | `Realised` (`Realised` only via user-reported outcome; unknown switching costs remain `null` / `"Cannot be calculated yet"`).
- **Offer Freshness**: `Fresh` | `Stale` | `Unavailable` (derived in `deriveFreshnessState` from `observed_at`, `expires_at`, and availability; stale offers never labeled `"live"`).
- **Alert Delivery**: `Unread` | `Read`, plus delivery tracking `Sending` | `Sent` | `Delivered` | `Failed`.
- **Auth States**: `loading` | `authenticated` | `unauthenticated` (with `expired: true` flag when a previously active browser session drops).
