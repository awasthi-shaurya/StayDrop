# Development & Release Process

Mapped canonical path for `docs/development-and-release.md`.

## Release Verification Gate (`Prompt 18 Baseline`)

Before staging or pilot deployment, all of the following must pass with `NEXT_PUBLIC_PREVIEW_FIXTURES=false`:

1. `npm run typecheck` (`tsc --noEmit` inside `apps/web`)
2. `npm run lint` (`eslint --config ../../eslint.config.mjs .`)
3. `npm test` (`vitest run`)
4. `npm run build` (`next build`)
5. Production bundle check confirming zero `@staydrop/testkit`, fixture payloads, or server secrets inside `apps/web/.next/static` and `.next/server/app`.
6. `node scripts/post-prompt-doc-sync.mjs --dry-run` confirming Markdown inventory sync and zero stale/empty maintained docs.

## Pre-Launch Blockers (Current Status)

- Wire server handlers (`apps/web/src/app/api/v1/**`, `packages/server/**`, `apps/worker/**`, `supabase/migrations/**`).
- Relocate/enable `apps/web/middleware.ts` inside `apps/web/src/middleware.ts` once frozen paths are lifted for edge `307` redirects.
- Satisfy authorised India rate-source gates (>= 2 pre-booking sources, >= 1 post-booking repeat source).
- Configure live Supabase URL/anon key and execute Playwright + `axe-core` + Lighthouse audits.
