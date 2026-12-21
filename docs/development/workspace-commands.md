# Workspace Commands & Package Boundaries

Mapped summary of frontend/module boundaries alongside [`AGENTS.md`](../../AGENTS.md) (`docs/architecture/**` remains frozen).

## Monorepo Packages

- `apps/web`: Next.js 15 App Router UI (`src/app`, `src/components`, `src/features`, `src/server`) + `/api/v1/*` (`501` placeholders).
- `packages/ui`: Reusable editorial primitives, `tokens.css`, typography, and centralized Motion for React tokens (`typography.ts`).
- `packages/api-client`: Typed HTTP wrapper (`client.ts`, `errors.ts`), hooks/resource state machines, `BACKEND CONTRACT PENDING` stubs, and `preview-fixtures.ts`.
- `packages/contracts`: TypeScript API & domain schemas (`packages/contracts/src/*.schema.ts`).
- `packages/i18n`: Decimal-safe `formatINR`, hotel-local & Asia/Kolkata date utilities (`currency-format.ts`, `date-format.ts`).
- `packages/config`: Bounded runtime constants (`active-booking-limits.ts`, `search-quotas.ts`, `retention-periods.ts`, `feature-flags.ts`).
- `packages/testkit`: Isolated preview fixture generators (`never` imported in production bundles).
- `packages/server` & `apps/worker`: Frozen backend/worker placeholders.

## Root Package Scripts (`package.json`)

- `npm run dev` -> `npm --prefix apps/web run dev`
- `npm run build` -> `npm --prefix apps/web run build`
- `npm run lint` -> `npm --prefix apps/web run lint`
- `npm run typecheck` -> `npm --prefix apps/web run typecheck`
- `npm test` -> `vitest run`
- Doc sync verification: `node scripts/post-prompt-doc-sync.mjs --dry-run`
