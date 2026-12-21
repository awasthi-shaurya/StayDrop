# Environment Variables

Defined and documented in [`.env.example`](../../.env.example).

## Allowed Client (`NEXT_PUBLIC_`) Variables

| Variable | Default in `.env.example` | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `/api/v1` | Base URL/path used by `packages/api-client/src/client.ts` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://your-project-ref.supabase.co` | Public Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `your-supabase-anon-key` | Public Supabase anonymous/publishable key |
| `NEXT_PUBLIC_PREVIEW_FIXTURES` | `false` | Isolated local preview fixture toggle; must stay `false` in staging/production |

## Strict Secrets Boundary

Verified `0` occurrences in client bundles (`.next/static`) and client source (`apps/web/src`, `packages/api-client/src`) of `SUPABASE_SERVICE_ROLE_KEY`, provider API keys, AI/LLM keys, or webhook signing secrets. Never prefix server secrets with `NEXT_PUBLIC_`.
