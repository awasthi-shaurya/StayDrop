# StayDrop Repository Rules


## 1. Locked File Structure (STRICT LOCK: 649 Repository Files)

The baseline 636-file StayDrop repository structure received a one-time user-approved structure amendment on 2026-12-21 to add `11` missing canonical documentation files (`docs/README.md`, `docs/acceptance-criteria.md`, `docs/accessibility-guidelines.md`, `docs/animation-system.md`, `docs/api-contracts.md`, `docs/design-system.md`, `docs/doc-sync-automation.md`, `docs/markdown-file-inventory.md`, `docs/route-and-page-inventory.md`, `docs/state-machines.md`, `supabase/policies/rls-policy-matrix.md`), `scripts/post-prompt-doc-sync.mjs`, and `.cursor/hooks.json` (**`649` locked repository files**; `650` on disk with build-generated gitignored `apps/web/next-env.d.ts`; `69` tracked `.md` files). **The file structure is strictly locked again as of 2026-12-21.** Existing monorepo paths (`apps/web`, `packages/ui`, `packages/contracts`, `packages/api-client`, `packages/config`, `packages/i18n`, `packages/server`, `packages/testkit`, `supabase`, `tests`, `ops`, `deploy`, `docs`, `scripts`, `.cursor`) always govern over illustrative `src/` layouts.

1. **No file may be created.** Do not add any source, test, config, documentation, fixture, script, or temporary/scratch file anywhere inside the repository.
2. **No existing file may be deleted, renamed, or moved.** Every file in the locked `649`-file tree must remain at its exact path (`scripts/post-prompt-doc-sync.mjs` enforces `LOCKED_REPO_FILE_COUNT = 649` fail-closed).
3. **Never create and delete temporary files in the workspace.** Keep any scratch data or one-off scripts strictly outside the repository.
4. **Implement within existing paths only.** All code, configuration, UI primitives, tests, and documentation must be written into existing files in this tree.

### Frozen Paths (Do Not Alter Unprompted)

- **Governance & CI/CD**: `.github/**`, `deploy/**`, `ops/**`, existing `scripts/check-environment.ts`, `scripts/migration-status.ts`, `scripts/restore-verification.ts`, `scripts/retention-dry-run.ts`, `scripts/seed-synthetic-data.ts`, `scripts/validate-provider-readiness.ts` (`AGENTS.md`, `scripts/post-prompt-doc-sync.mjs`, `.cursor/hooks.json` unlocked solely for approved documentation governance & sync maintenance)
- **Requirements & Architecture baselines**: `docs/requirements/**`, `docs/architecture/**` (keep untouched and record as frozen in documentation sync logs)
- **Root & workspace baseline**: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json`, `tsconfig.base.json`, `eslint.config.mjs`, `prettier.config.mjs`, `.editorconfig`, `.gitignore`, `.npmrc`, `.nvmrc`, `.env.example`
- **Web app shell & config**: `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/postcss.config.mjs`, `apps/web/tsconfig.json`, `apps/web/middleware.ts`, `apps/web/instrumentation.ts`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/error.tsx`, `apps/web/src/app/not-found.tsx`, `apps/web/src/app/robots.ts`, `apps/web/src/app/sitemap.ts`
- **Backend, worker, mobile, database (until their dedicated phases)**: `packages/server/**`, `apps/worker/**`, `apps/mobile/**`, `supabase/config.toml`, `supabase/seed.sql`, `supabase/fixtures/**`, `supabase/migrations/**`, `supabase/tests/**`, `tests/acceptance/**`, `tests/integration/**`, `tests/security/**`, `tests/performance/**`, `tests/contract/**` (`supabase/policies/rls-policy-matrix.md` is writable documentation)

---

## 2. Visual System: Palette, 60-30-10 & Typography

### Colour Palette & 60-30-10 Split

- **Warm Paper** `#F5F2EA` — primary page background
- **Riso Teal** `#1D646C` — primary interactive / brand colour
- **Deep Ink** `#172C2D` — primary text and navigation
- **Terracotta** `#EA8068` — accent and savings highlights (used selectively)
- **White** `#FFFFFF` — card and elevated surfaces
- **Soft Sage** `#DAE5DF` — secondary supporting background
- **Secondary Text** `#687571` — muted metadata and secondary labels
- **Border** `#DEDCD3` — fine 1px hairline borders
- **60-30-10 balance**: 60% warm neutrals, 30% teal / white / supporting surfaces, 10% accents.
- **Semantic roles**: green = verified / success; amber = warning / condition differences / incomplete; red = error / unavailable; teal = primary actions; grey = neutral metadata. Never convey status by colour alone (pair icon + label).

### Three Fonts & Roles

1. **`Newsreader`** — editorial headlines (used selectively on key titles).
2. **`DM Sans`** — primary interface, controls, and body copy.
3. **`IBM Plex Mono`** — prices, dates, and numbers (with tabular numerals `tabular-nums`).

---

## 3. Motion Tokens & Reduced-Motion Rule

- **Library**: Use **Motion for React** (`motion`) only. Do **not** add GSAP (unless a later prompt proves a complex timeline requires it) or any other animation library.
- **Duration tokens**:
  - `micro`: `100–140ms`
  - `fast`: `150–180ms`
  - `normal`: `180–250ms`
  - `medium`: `300–450ms`
  - `slow`: `500–750ms`
- **Easing**: `ease-out` for entering elements, `ease-in-out` for layout transitions, `linear` for determinate progress.
- **Reduced motion (`useReducedMotion` / `prefers-reduced-motion`)**: Collapse transitions to near-instant and disable travel, slide, and layout indicator movement. Route transitions must never block navigation on exit animations.

---

## 4. Anti-Slop Bans

- No glassmorphism navbars, no gradient fills or gradient backgrounds as a design language, and no pill-everywhere border radii (use modest radii with fine `#DEDCD3` borders and restrained shadows).
- No oversized bold headlines everywhere, no excessive uppercase labels, and no wrapping every section inside rounded cards.
- No decorative illustrations.
- No fabricated statistics, ratings, reviews, user counts, provider counts, or placeholder notification badges.
- **Banned marketing copy**: `"Unlock your next adventure"`, `"Experience the future of travel"`, `"AI-powered travel revolution"`, `"Save more. Travel more."`, `"Discover endless possibilities."`.

---

## 5. Product-Integrity Rules (PRD v4.0 & SRD v4.0)

1. **Data Honesty & Provider Scope**:
   - Market scope is **hotels located in India only** (English MVP, 100-user pilot cap).
   - Use **authorised APIs/feeds only**; never scrape, bypass anti-bot/CAPTCHA gates, or request/store OTA passwords, session cookies, or payment-card data.
   - Provider outcomes (`Success`, `Partial`, `NoInventory`, `Unavailable`, `RateLimited`, `Failed`, `Unsupported`) are explicit coverage states; a failed/timed-out source is never a zero-price offer or proof of unavailability.
   - Stale quotes, unconfirmed availability, or incomplete totals (`total_complete: false`) must be marked incomplete and excluded from lowest-equivalent ranking and verified alerts.
   - AI assists (OCR, extraction, property/room/policy interpretation) with confidence and evidence; **deterministic rules remain authoritative**.
   - **Launch gate**: Pre-booking cross-platform comparison requires at least two independent authorised India rate sources (or one approved aggregator attributing at least two underlying sources); post-booking monitoring requires at least one authorised repeat-check source. Dev/preview fixtures never satisfy the launch gate.
2. **Classification Separation**:
   - Pre-booking labels (`EQUIVALENT_RATE`, `DIFFERENT_COMPARABLE_RATE`, `INSUFFICIENT_DATA`, `UNAVAILABLE_OR_STALE`) and post-booking labels (`EXACT_MATCH`, `COMPARABLE_ALTERNATIVE`, `NOT_COMPARABLE`) are strictly separate models and must never be mixed.
   - Never group refundable and non-refundable rates as equivalent.
3. **Savings Rules**:
   - **Money is decimal only** (decimal strings in API/UI types, `NUMERIC/DECIMAL` in DB) — never use floating-point arithmetic for prices or savings.
   - Prioritise full-stay total payable over headline/per-night prices.
   - Keep **gross potential savings** and **estimated net savings** separate; unknown cancellation/switching costs remain unknown/null (never treated as zero).
   - Keep `Potential`, `Verified`, and `Realised` savings states separate; never infer realised savings from a click-out or alert view.
4. **Click-Out Rule**:
   - Resolve authorised HTTPS deep links server-side from validated provider offers only; reject arbitrary client-supplied redirect URLs.
   - StayDrop does not collect payment, create/cancel/modify bookings, or guarantee provider checkout price or inventory; disclose affiliate/attribution parameters where permitted without biasing neutral ranking.
5. **Secrets Boundary**:
   - Provider keys, AI/LLM keys, webhook secrets, and Supabase service-role keys stay strictly server-side; **never** expose them via `NEXT_PUBLIC_` variables or browser bundles.

---

## 6. Verify-Before-Claiming Rule

Never state as fact any file path, symbol, implemented behaviour, or `typecheck` / `lint` / `build` / `test` result unless directly observed in tool output after the final edit.

---

## 7. Documentation Inventory, Update Rule & Post-Prompt Sync Automation

1. **Authoritative Inventory**: Treat `docs/markdown-file-inventory.md` as the authoritative list of every existing `.md` file (`69` tracked files; `30` writable, `39` frozen under `docs/requirements/**`, `docs/architecture/**`, `ops/**`, `.github/pull_request_template.md`). Never guess paths or silently create missing files; stop and request approval if a required documentation or automation path is absent from the locked structure.
2. **Mandatory End-of-Prompt Documentation Update**: At the end of every prompt's execution:
   - Review the authoritative Markdown inventory.
   - Update all writable documentation affected by that prompt (route, design, API, state, privacy, test, or release details).
   - Preserve the strict distinction between **verified behavior**, **planned / contract-pending behavior**, and **illustrative fixtures**.
   - Record `"reviewed — no update required"` (noting frozen posture where applicable) in `docs/markdown-file-inventory.md` for unchanged Markdown files and report updated vs unchanged files in the handoff.
3. **Post-Prompt Doc-Sync Automation**:
   - Local completion hook: `.cursor/hooks.json` (`stop` event, `loop_limit: 1`) invokes `node scripts/post-prompt-doc-sync.mjs --from-hook`.
   - Local CLI wrapper: `node scripts/post-prompt-doc-sync.mjs --prompt "<Prompt>" --files "<paths>" --updated-docs "<docs>" --verify "<summary>"`.
   - Must prevent recursive hook execution (`STAYDROP_DOC_SYNC_ACTIVE=1`, `stop_hook_active`, `loop_limit: 1`, tmp lock), fail closed if a required file is missing, an undocumented `.md` file exists, a writable doc is empty, or documentation is stale, and **never** perform Git or GitHub operations.

---

## 8. Responsive Layout & One-Window Navigation Rule

1. **One-Window Navigation**: Keep `/` as the default landing page and keep all internal navigation in the same tab/window (`target="_blank"` is restricted strictly to external authorised provider click-out handoffs).
2. **Fit Viewport Without Clipping**: Use `min-h-dvh` (`100dvh`) for route shells, allow natural vertical scrolling for longer flows, prevent page horizontal overflow (`overflow-x: clip`), and ensure horizontal scroll areas for comparison tables/charts carry `role="region"`, `aria-label`, and `tabIndex={0}` for keyboard access.
