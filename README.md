# StayDrop

Hotel price comparison before booking and post-booking rate drop monitoring for properties in India.

## Current Project State

- **Verified Frontend (`apps/web`, `packages/ui`, `packages/api-client`, `packages/contracts`, `packages/i18n`, `packages/config`)**: Full Editorial Travel Intelligence UI built on Next.js 15 App Router, React 19, Tailwind CSS v4, Radix UI (`radix-ui`), Motion for React, Lucide icons, and Supabase Auth SSR clients.
- **Planned / Scaffolded Backend**: All `31` route handlers in `apps/web/src/app/api/v1/**` currently return `501 NOT_IMPLEMENTED` scaffold JSON envelopes; `packages/server/**`, `apps/worker/**`, and `supabase/**` remain frozen placeholders until the backend phase. No live hotel rate sources are connected yet.
- **Illustrative Fixtures**: Isolated in `packages/testkit` and `packages/api-client/src/preview-fixtures.ts`. Active only when `NEXT_PUBLIC_PREVIEW_FIXTURES=true`; excluded from production static/server bundles when `false`.

## Quick Commands

```bash
npm run dev        # Start local Next.js development server (apps/web)
npm run typecheck  # TypeScript check (tsc --noEmit)
npm run lint       # ESLint check across apps/web
npm test           # Run Vitest unit & jsdom verification suite
npm run build      # Build production Next.js bundle
node scripts/post-prompt-doc-sync.mjs --dry-run  # Verify documentation sync & inventory
```

See [docs/README.md](./docs/README.md) for full documentation and [AGENTS.md](./AGENTS.md) for repository governance rules.
