# Environments

- **Local Development**: Runs via `npm run dev` or `npm --prefix apps/web run start` with optional `NEXT_PUBLIC_PREVIEW_FIXTURES=true` for isolated UI preview. Currently no `.env` / `.env.local` or live Supabase project credentials are configured in this workspace.
- **Staging / Production**: Must set `NEXT_PUBLIC_PREVIEW_FIXTURES=false`, configure live `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, supply server-side provider & webhook secrets strictly outside `NEXT_PUBLIC_`, and replace the `501 NOT_IMPLEMENTED` API scaffolds (`deploy/` manifests remain frozen until infra deployment).
