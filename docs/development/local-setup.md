# Local Setup

## Prerequisites

- Node.js `>= 22.0.0` (`.nvmrc` / `package.json` `engines`)
- Workspace manager: `pnpm@10.6.5` (npm scripts also execute cleanly via `npm run ...`)

## Running Locally

1. Copy `.env.example` to `.env.local` if connecting a real Supabase project or enabling preview fixtures (`NEXT_PUBLIC_PREVIEW_FIXTURES=true` for local UI preview only).
2. Run development server: `npm run dev` (starts `next dev` in `apps/web`).
3. Run production server locally: `npm run build` followed by `npm --prefix apps/web run start` (http://localhost:3000).
4. Note for Windows sandboxed terminals: local servers started for browser access outside the sandbox must run unsandboxed (`BypassSandbox: true`).
