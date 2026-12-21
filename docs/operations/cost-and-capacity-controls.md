# Cost & Capacity Controls

Verified client configuration bounds in `packages/config/src/`:

- **Active Booking Limit**: `ACTIVE_BOOKING_LIMITS.DEFAULT_PER_USER_CAP = 10` (`packages/config/src/active-booking-limits.ts`).
- **PDF Upload Limits**: `MAX_FILE_SIZE_BYTES = 10 MiB`, `MAX_PAGE_COUNT = 20`, MIME `application/pdf` (`.pdf`).
- **Search & Occupancy Bounds (`SEARCH_OCCUPANCY_BOUNDS`)**: query length `2–120`, rooms `1–8`, adults `1–16`, children `0–8`, child age `0–17`, max stay `30` nights, max advance window `365` days, suggest debounce `250ms`.
- **Pilot Registration Cap**: UI communicates the up-to-100 registered users free-pilot context (`/sign-up`). Server-side enforcement & quota alerts (`429 RATE_LIMITED`) await backend handler implementation; frontend handles `429` retryability and refresh-quota confirmation prompts.
