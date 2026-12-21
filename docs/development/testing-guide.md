# Frontend Test Plan & Observed Verification

Mapped canonical path for `docs/frontend-test-plan.md`.

## Automated Unit & Component Suite (`npm test` -> `vitest run`)

Configured in [`vitest.config.ts`](../../vitest.config.ts) under `jsdom`:

1. [`tests/unit/provider-retry-and-idempotency.test.ts`](../../tests/unit/provider-retry-and-idempotency.test.ts) (`7` tests): SRD error envelope parsing, `Idempotency-Key` headers on `POST /searches` and `POST /offers/{id}/clickout`, `BACKEND CONTRACT PENDING` `501` -> `unavailable` degradation, `NoLiveSource`, preview fixture flag gating.
2. [`tests/unit/freshness-and-availability.test.ts`](../../tests/unit/freshness-and-availability.test.ts) (`8` tests): `ProviderRunOutcome` -> `CoverageStatus` mapping and `Fresh` / `Stale` / `Unavailable` derivation.
3. [`tests/unit/money-and-savings.test.ts`](../../tests/unit/money-and-savings.test.ts) (`4` tests): decimal `formatINR` Indian grouping without floats, `Price` incomplete-total UI, separated pre-booking vs post-booking badges.
4. [`tests/unit/date-occupancy-and-timezone.test.ts`](../../tests/unit/date-occupancy-and-timezone.test.ts) (`9` tests): hotel-local dates, Asia/Kolkata formatting, search validation, child age controls (`0–17`).
5. [`tests/unit/alert-threshold-and-deduplication.test.ts`](../../tests/unit/alert-threshold-and-deduplication.test.ts) (`5` tests): alerts unread/read state, Notification activity tab, cross-tab unread sync, retryable read failure, empty Comparable Alternative copy.
6. [`tests/unit/comparison-rule-matrix.test.ts`](../../tests/unit/comparison-rule-matrix.test.ts) (`6` tests): `SearchResultsView` partial/rate-limited/`NoLiveSource` states, comparison grouping + keyboard-scrollable `role="region"` (`tabIndex={0}`), incomplete-total winner exclusion, HTTPS-only click-out URL guard.
7. [`tests/unit/consent-and-lifecycle.test.ts`](../../tests/unit/consent-and-lifecycle.test.ts) (`42` tests): auth/nav shells, one-window navigation (`min-h-dvh`, zero internal `target="_blank"`), `AccessibleTable` keyboard scroll region, landing copy, PDF/URL import validation, dashboard savings isolation, booking detail lifecycle, SVG price history chart gap handling, WhatsApp modal consent, account deletion, motion tokens, Prompt 17 landmarks/headings/autofill, Prompt 18 `502`/offline/`UNSAFE_URL`/rejected PDF checks.

## Latest Observed Execution (`7` files, `81 / 81` passed)

Also verified on live Next.js server (`next start`, fixtures off): public/auth HTTP `200`, unauthenticated `/dashboard` client redirect shell (`HAS_DASHBOARD_DATA=False`), `/api/v1/*` `501 NOT_IMPLEMENTED`, plus `.next/static` (`119` chunks) & `.next/server/app` inspection confirming zero fixtures or secrets.

## Pending Non-Installed Suites

Files in `tests/acceptance/*`, `tests/accessibility/*`, `tests/contract/*`, `tests/e2e/*`, `tests/integration/*`, `tests/performance/*`, and `tests/security/*` remain `0`-byte placeholders; `@playwright/test`, `axe-core`, and `lighthouse` are not installed in `package.json`.
