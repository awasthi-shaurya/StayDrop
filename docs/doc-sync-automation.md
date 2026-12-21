# Documentation Synchronization Automation

Automatic Markdown verification and sync runs after completed prompts without using Git, GitHub, commits, pushes, branches, or pull requests.

## Components

1. **Hook Configuration**: [`.cursor/hooks.json`](../.cursor/hooks.json)
   - Uses Codex project hook event `"stop"` (`loop_limit: 1`) executing `node scripts/post-prompt-doc-sync.mjs --from-hook`.
2. **Standalone Wrapper / Script**: [`scripts/post-prompt-doc-sync.mjs`](../scripts/post-prompt-doc-sync.mjs)
   - Accepts Codex hook JSON over `stdin` (`--from-hook`) or explicit CLI flags:
     - `--prompt "<Prompt Title>"`
     - `--files "<comma-separated changed paths>"`
     - `--verify "<verification summary>"`
     - `--dry-run` (validate inventory & staleness without modifying files)
     - `--refresh-inventory` (regenerate the Markdown inventory table from disk when authorised structure changes occur)

## Behavior & Guardrails

- **Locked Structure & Inventory Check (Fail-Closed)**: Enforces the strict locked repository count (`LOCKED_REPO_FILE_COUNT = 649`, excluding `.git`, `node_modules`, `.next`, `.turbo`, and build-generated `apps/web/next-env.d.ts`) and `LOCKED_MARKDOWN_COUNT = 69`, and compares `.md` files found on disk against [`docs/markdown-file-inventory.md`](./markdown-file-inventory.md). Exits non-zero if any file is added/deleted, any required canonical file is missing, or any undocumented `.md` file exists.
- **Empty / Stale Writable Doc Detection**: Exits non-zero if any non-frozen writable `.md` file is `0` bytes (`README.md`, writable files under `docs/`, `supabase/policies/rls-policy-matrix.md`), or if code changes affect mapped areas (`apps/web/src/app`, `packages/api-client`, `packages/ui`, `tests/`, etc.) while `--prompt` is given without recording the review.
- **Recursion Prevention**:
  - Ignores nested execution when `STAYDROP_DOC_SYNC_ACTIVE=1` is set in environment.
  - Under `--from-hook`, parses `stdin` JSON and exits early (`{}`) if `stop_hook_active === true`, `loop_count >= 1`, or an active in-process lock file is present; uses `loop_limit: 1` in `.cursor/hooks.json`.
- **Sync Record Update**: Appends a timestamped entry to the `<!-- SYNC_RECORD_START -->` section of `docs/markdown-file-inventory.md`, listing updated files and recording `"reviewed — no update required"` for untouched Markdown files (noting frozen status for `docs/architecture/**`, `docs/requirements/**`, `ops/**`, `.github/**`).
- **No Git / GitHub Access**: Pure filesystem checks via Node `node:fs` and `node:path`.
