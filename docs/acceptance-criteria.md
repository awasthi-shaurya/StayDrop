# Acceptance Criteria & Release Readiness Status

Snapshot aligned with Prompt 18 verification (`tsc --noEmit`, `eslint`, `vitest run` `79/79`, `next build` `32/32` static pages).

## Frontend Acceptance Gates (Verified)

| Area | Status | Evidence |
|---|---|---|
| Baseline Typecheck, Lint, & Build | **Pass** | `tsc --noEmit` (`0`), `eslint` (`0`), `next build` (`0`, shared JS `103 kB`) |
| Unit & Component Regression Suite | **Pass (jsdom)** | `7` test files, `79 / 79` passing in Vitest |
| Bundle Isolation & No Client Secrets | **Pass** | `0` `@staydrop/testkit` / fixture IDs or server secrets in `apps/web/.next/static` (`119` chunks) & `.next/server/app` when `NEXT_PUBLIC_PREVIEW_FIXTURES=false` |
| Decimal Money & Classification Separation | **Pass** | `formatINR` tested without float arithmetic; Pre-booking (`EQUIVALENT_RATE`) separated from Post-booking (`EXACT_MATCH`) |
| Safe Click-out & URL Validation | **Pass** | `assertSafeHttpsRedirectUrl` blocks non-HTTPS schemes; `UNSAFE_URL` & client HTTPS checks tested |
| Privacy & Consent Controls | **Pass (Client)** | WhatsApp consent unpreselected; OTP/OTA credential fields absent; refs masked (`SD-••••xxxx`) |
| Accessible Landmarks, Headings, Touch Targets | **Pass (Static & jsdom)** | `MOBILE_SMALL_TARGETS=0`; `#main-content` `tabIndex={-1}`; `h1->h2->h3` verified |

## Pilot Launch Gates (Blocked / Deferred to Backend & Browser E2E Phase)

| Gate | Status | Blocking Dependency |
|---|---|---|
| Pre-booking >= 2 authorised India rate sources | **Not Satisfied** | `0` live provider integrations; `/api/v1/searches` returns `501 NOT_IMPLEMENTED` |
| Post-booking >= 1 authorised repeat-check source | **Not Satisfied** | `/api/v1/bookings/**` and worker jobs return `501 NOT_IMPLEMENTED` / frozen |
| Edge `307` Redirect Middleware | **Deferred** | `apps/web/middleware.ts` is outside `apps/web/src/` and frozen by `AGENTS.md` |
| Live Supabase Auth / Google OAuth E2E | **Not Testable** | `.env.local` with real Supabase URL & anon key not present |
| Playwright / `axe-core` / Lighthouse Audits | **Not Testable** | Tools not installed in `package.json`; `tests/e2e`, `tests/accessibility`, `tests/acceptance` are `0`-byte files |
