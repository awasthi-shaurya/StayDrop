# Supabase RLS Policy Matrix & Database Coverage Posture

## Current Repository Status

All database schema migrations, seed fixtures, and pgTAP/SQL RLS test suites reside under **frozen paths** (`supabase/migrations/**`, `supabase/tests/**`, `supabase/seed.sql`, `supabase/config.toml`) and are currently `0`-byte placeholders awaiting the backend database phase:

- `supabase/migrations/0001_extensions_and_enums.sql` through `0010_agency_and_future_product_extensions.sql` (`0` bytes each)
- `supabase/tests/profiles-rls.test.sql`, `searches-and-offers-rls.test.sql`, `bookings-and-documents-rls.test.sql`, `alerts-and-support-rls.test.sql`, `agency-membership-rls.test.sql` (`0` bytes each)

## Frontend Session & Auth Posture (Verified)

- **Browser & SSR Auth Client**: `apps/web/src/components/site-header.tsx` (`createBrowserClient`) and `apps/web/src/server/session.ts` (`createServerClient`) use only public `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Service Role Isolation**: Verified `0` references to `SUPABASE_SERVICE_ROLE_KEY` or server-only keys in `apps/web/src` and `.next/static`.
- **Planned Owner-Scoped RLS Matrix (To Be Enforced in `supabase/migrations/**` Once Unfrozen)**:
  - `profiles`, `consents`, `notification_preferences`, `bookings`, `booking_documents`, `alerts`, `privacy_requests`, `support_requests`, `assistant_sessions`: strictly owner-scoped (`auth.uid() = user_id`), verified against `supabase/tests/*.test.sql`.
  - `searches` & `offers`: anonymous session / search-token scoped for pre-booking comparison; never expose other users' booking rows.
