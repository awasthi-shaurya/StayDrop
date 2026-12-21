# Route and Page Inventory

Verified against `apps/web/src/app/**` and [`next build`](../apps/web/package.json).

## Navigation & Viewport Posture

- Landing page `/` is the default entry route; internal routes never automatically redirect back to `/` or open popups/new tabs (`target="_blank"` applies exclusively to validated external provider click-out handoffs).
- Root layout (`apps/web/src/app/layout.tsx`), `RootShellRouter` (`site-header.tsx`), and `TravellerRouteShell` (`app-navigation.tsx`) enforce `min-h-dvh` (`100dvh`) with natural vertical scrolling and `overflow-x: clip` (`globals.css`) across `320px`–`1536px`.

## Public Routes (`apps/web/src/app/(public)`)

| Route | Source File | Auth Requirement | Implementation Status |
|---|---|---|---|
| `/` | `apps/web/src/app/(public)/page.tsx` | Anonymous & Signed-in | **Verified**: Editorial landing page, hero `SearchForm`, illustrative "Provider A / Provider B" preview (`PreviewBadge`), India destinations, trust disclosures. |
| `/how-it-works` | `apps/web/src/app/(public)/how-it-works/page.tsx` | Anonymous & Signed-in | **Verified**: Vertical sequence, up-to-4-checks explanation, "what StayDrop never does" boundaries. |
| `/coverage` | `apps/web/src/app/(public)/coverage/page.tsx` | Anonymous & Signed-in | **Verified**: Honest coverage scope page explaining India-only hotel focus and authorised source gates. |
| `/privacy` | `apps/web/src/app/(public)/privacy/page.tsx` | Anonymous & Signed-in | **Verified**: Privacy overview, consent principles, unpublished pilot retention posture. |
| `/terms` | `apps/web/src/app/(public)/terms/page.tsx` | Anonymous & Signed-in | **Verified**: Service terms and external provider checkout disclaimer. |
| `/support` | `apps/web/src/app/(public)/support/page.tsx` | Anonymous & Signed-in | **Verified**: Support submission form and grievance routing info. |

## Authentication Routes (`apps/web/src/app/(auth)`)

| Route | Source File | Implementation Status |
|---|---|---|
| `/sign-in` | `apps/web/src/app/(auth)/sign-in/page.tsx` | **Verified (UI/Supabase client)**: Email/password, Google OAuth, `returnTo` sanitization, non-enumerating errors. Requires live Supabase env vars end-to-end. |
| `/sign-up` | `apps/web/src/app/(auth)/sign-up/page.tsx` | **Verified (UI/Supabase client)**: Free-pilot context (100-user cap), mandatory unchecked privacy acknowledgment, Google OAuth. |
| `/recover-access` | `apps/web/src/app/(auth)/recover-access/page.tsx` | **Verified (UI/Supabase client)**: Password recovery request & `mode=reset` screens. |
| `/auth/callback` | `apps/web/src/app/(auth)/auth/callback/route.ts` | **Verified**: OAuth/magic-link code exchange handler with sanitized redirect path. |

## Search & Traveller Workspace Routes (`apps/web/src/app/(traveller)`)

`TravellerRouteShell` (`apps/web/src/components/app-navigation.tsx`) + `(traveller)/layout.tsx` protect paths matching `PROTECTED_APP_PREFIXES` (`/dashboard`, `/bookings`, `/alerts`, `/settings`, `/privacy/export`, `/privacy/delete`, `/assistant`, `/agency`). **Important Verified Note**: `apps/web/middleware.ts` is currently located outside `apps/web/src/` (frozen path per `AGENTS.md`), so unauthenticated requests return SSR HTML `"Redirecting to sign in..."` (`200`) followed by a client `router.replace("/sign-in?returnTo=...")` rather than an edge HTTP `307`.

| Route | Protection | Implementation Status |
|---|---|---|
| `/searches` | Public / Anonymous-accessible | **Verified**: Search form and criteria entry. |
| `/searches/[searchId]` | Public / Anonymous-accessible | **Verified (UI)**: Search results, provider coverage panel, sort/filter toolbar, partial/no-live-source/rate-limit states. Backend currently `501`. |
| `/searches/[searchId]/hotels/[hotelId]` | Public / Anonymous-accessible | **Verified (UI)**: Pre-booking comparison table (`Equivalent Rate`, `Different / Comparable Rate`, `Insufficient Data`), expandable fee breakdown, details drawer, server-only HTTPS click-out. |
| `/dashboard` | Protected | **Verified (UI)**: Metrics strip, separated savings panel (`Potential`, `Verified`, `Realised`), recent alerts, preview price history, bookings overview. |
| `/bookings` | Protected | **Verified (UI)**: Filterable, paginated booking list with masked references (`SD-••••xxxx`). |
| `/bookings/new`, `/bookings/intake/url`, `/bookings/intake/pdf` | Protected | **Verified (UI)**: URL + private PDF intake tabs, upload progress, confidence/evidence review, confirmation checkbox gate. |
| `/bookings/[bookingId]` | Protected | **Verified (UI)**: Post-booking comparison (`Exact Match`, `Comparable Alternative`, `Not Comparable`), itemized vs unknown switching costs, Pause/Resume/Stop/Edit/Remove controls. |
| `/bookings/[bookingId]/history` | Protected | **Verified (UI)**: SVG stepped/gapped price chart, provider filter chips, observation log, collapsed failed-check table. |
| `/alerts`, `/alerts/[alertId]` | Protected | **Verified (UI)**: Verified alerts list, Notification activity tab, mark-as-read sync, detail panel with stale/channel failure notices. |
| `/settings/profile` | Protected | **Verified (UI)**: Profile display name, auth email, WhatsApp phone, security actions. |
| `/settings/notifications` | Protected | **Verified (UI)**: Email, In-app, and unpreselected WhatsApp opt-in/opt-out modal + consent timestamp display. |
| `/settings/consent` | Protected | **Verified (UI)**: Consent history & notification consent controls. |
| `/privacy/export`, `/privacy/delete` | Protected | **Verified (UI)**: Data retention breakdown, export request, typed-confirmation account deletion workflow. |
| `/assistant` | Protected | **Verified (UI, Feature-Gated)**: Bounded P1 support assistant hidden/disabled unless backend enables it. |

## Deferred Placeholder Routes

- `apps/web/src/app/(agency)/agency/**` (`/agency`, `/agency/clients`, `/agency/clients/[clientId]`, `/agency/settings/members`): minimal deferred placeholders (`235 B` chunk size).
- `apps/web/src/app/api/v1/**` (`31` route files): `501 NOT_IMPLEMENTED` `{"error":{"code":"NOT_IMPLEMENTED","message":"Scaffold placeholder",...}}` awaiting backend implementation.
