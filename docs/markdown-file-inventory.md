# Authoritative Markdown Inventory & Documentation Sync Ledger

This file is the authoritative inventory of every `.md` file in the StayDrop repository (excluding `node_modules` and `.next`), established during the repository audit and updated automatically via `scripts/post-prompt-doc-sync.mjs`.

- **Total Tracked Markdown Files**: `69` (`58` baseline files + `11` canonical documentation files added under the 2026-12-21 one-time structure amendment)
- **Writable Maintained Markdown Files**: `30` (`AGENTS.md` governance + `29` writable repo/docs/policy files)
- **Frozen Unaltered Markdown Files (`AGENTS.md` freeze)**: `39` (`docs/requirements/**`, `docs/architecture/**`, `ops/**`, `.github/pull_request_template.md`)

## Authoritative Inventory

<!-- INVENTORY_START -->
| Exact Repository-Relative Path | Canonical Mapping / Subject | Lock Policy | Last Reviewed |
|---|---|---|---|
| `.github/pull_request_template.md` | PR template | Frozen (`0` bytes) | 2026-12-21 |
| `AGENTS.md` | Persistent agent rules & documentation mandate | Governance (amended) | 2026-12-21 |
| `docs/acceptance-criteria.md` | Prompt & release acceptance criteria | Writable | 2026-12-21 |
| `docs/accessibility-guidelines.md` | Responsive, WCAG, ARIA, focus, contrast rules | Writable | 2026-12-21 |
| `docs/animation-system.md` | Motion for React tokens & reduced-motion policy | Writable | 2026-12-21 |
| `docs/api-contracts.md` | SRD `/api/v1` client contracts & pending stubs | Writable | 2026-12-21 |
| `docs/architecture/ai-safety-boundaries.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/data-flow-and-trust-boundaries.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/data-model.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0001-authenticated-search-default.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0002-modular-monolith-and-worker-boundary.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0003-fail-closed-provider-readiness.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0004-INR-only-until-FX-source-approved.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0005-four-Asia-Kolkata-monitoring-windows.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0006-versioned-deterministic-comparison-rules.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0007-conservative-alert-threshold-and-cooldown.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0008-provider-specific-snapshot-retention.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0009-India-region-required-before-production.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0010-pilot-capacity-and-cost-circuit-breakers.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0011-vendor-neutral-AI-and-disabled-until-approved.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0012-explicit-channel-consent-and-notification-outbox.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/decisions/ADR-0013-mobile-agency-and-travel-product-extension-points.md` | Architecture decision | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/modular-monolith-boundaries.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/privacy-data-inventory.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/provider-capability-model.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/system-context.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/architecture/threat-model.md` | Architecture doc | Frozen (`0` bytes) | 2026-12-21 |
| `docs/design-system.md` | Visual palette, 60-30-10, typography, primitives | Writable | 2026-12-21 |
| `docs/development/code-review-checklist.md` | Code quality & product-integrity checklist | Writable | 2026-12-21 |
| `docs/development/environment-variables.md` | Public vs server env var policy | Writable | 2026-12-21 |
| `docs/development/local-setup.md` | Local install, dev, and preview fixture setup | Writable | 2026-12-21 |
| `docs/development/release-process.md` | Launch gates, bundle inspection, release flow | Writable | 2026-12-21 |
| `docs/development/testing-guide.md` | Mapped `docs/frontend-test-plan.md` | Writable | 2026-12-21 |
| `docs/development/workspace-commands.md` | Workspace package architecture & npm scripts | Writable | 2026-12-21 |
| `docs/doc-sync-automation.md` | Hook & wrapper sync automation specification | Writable | 2026-12-21 |
| `docs/markdown-file-inventory.md` | Authoritative `.md` inventory & sync ledger | Writable | 2026-12-21 |
| `docs/operations/backup-and-recovery.md` | Operational recovery & snapshot posture | Writable | 2026-12-21 |
| `docs/operations/cost-and-capacity-controls.md` | Pilot caps, active booking & upload limits | Writable | 2026-12-21 |
| `docs/operations/environments.md` | Environment topology & Supabase/API posture | Writable | 2026-12-21 |
| `docs/operations/incident-response.md` | Operational outage & webhook failure handling | Writable | 2026-12-21 |
| `docs/operations/provider-onboarding-and-readiness.md` | Provider launch gates & authorised-feed policy | Writable | 2026-12-21 |
| `docs/operations/retention-and-deletion.md` | Mapped `docs/privacy-and-data-handling.md` | Writable | 2026-12-21 |
| `docs/operations/service-level-objectives.md` | Cadence & error-isolation targets | Writable | 2026-12-21 |
| `docs/product/future-scope.md` | P1 assistant & `/agency/*` placeholders | Writable | 2026-12-21 |
| `docs/product/journeys.md` | Mapped `docs/user-journeys.md` | Writable | 2026-12-21 |
| `docs/product/public-page-content.md` | Editorial landing, How It Works, coverage copy rules | Writable | 2026-12-21 |
| `docs/product/support-and-grievance.md` | Support surface & bounded P1 assistant guardrails | Writable | 2026-12-21 |
| `docs/README.md` | Documentation index (`docs/README.md`) | Writable | 2026-12-21 |
| `docs/requirements/compatible-v3-requirements.md` | Requirements compatibility baseline | Frozen (`0` bytes) | 2026-12-21 |
| `docs/requirements/historical/retired-v1-v2-conflicts.md` | Retired requirements record | Frozen (`0` bytes) | 2026-12-21 |
| `docs/requirements/PRD-v4-scope.md` | Requirements baseline | Frozen (`0` bytes) | 2026-12-21 |
| `docs/requirements/SRD-v4-technical-baseline.md` | Technical requirements baseline | Frozen (`0` bytes) | 2026-12-21 |
| `docs/route-and-page-inventory.md` | Next.js App Router pages, guards, and API stubs | Writable | 2026-12-21 |
| `docs/state-machines.md` | Search, import, monitoring, alert & auth states | Writable | 2026-12-21 |
| `ops/recovery/restore-validation.md` | Ops recovery doc | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/account-deletion.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/ai-extraction-outage.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/backup-restore.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/consent-withdrawal.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/data-exposure.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/monitoring-job-failure.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/notification-channel-outage.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/production-rollback.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/provider-credential-or-contract-revocation.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/provider-outage.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/provider-readiness-review.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `ops/runbooks/search-queue-backlog.md` | Ops runbook | Frozen (`0` bytes) | 2026-12-21 |
| `README.md` | Project overview & entry guide | Writable | 2026-12-21 |
| `supabase/policies/rls-policy-matrix.md` | RLS posture & frozen migration/test index | Writable | 2026-12-21 |
<!-- INVENTORY_END -->

## Documentation Sync Record

<!-- SYNC_RECORD_START -->
### 2026-12-21 — Baseline Retroactive Sync (Prompts 00–18 + Documentation Addendum)

- **Scope**: Initialized all 11 canonical documentation files approved in the 2026-12-21 one-time amendment, populated all writable baseline `docs/` + `README.md` files from observed codebase state, created `scripts/post-prompt-doc-sync.mjs` and `.cursor/hooks.json`.
- **Updated (`30` writable Markdown files)**: `AGENTS.md`, `README.md`, `docs/README.md`, `docs/markdown-file-inventory.md`, `docs/doc-sync-automation.md`, `docs/route-and-page-inventory.md`, `docs/api-contracts.md`, `docs/state-machines.md`, `docs/design-system.md`, `docs/animation-system.md`, `docs/accessibility-guidelines.md`, `docs/acceptance-criteria.md`, `docs/product/journeys.md`, `docs/product/public-page-content.md`, `docs/product/support-and-grievance.md`, `docs/product/future-scope.md`, `docs/development/testing-guide.md`, `docs/development/release-process.md`, `docs/development/local-setup.md`, `docs/development/workspace-commands.md`, `docs/development/environment-variables.md`, `docs/development/code-review-checklist.md`, `docs/operations/retention-and-deletion.md`, `docs/operations/provider-onboarding-and-readiness.md`, `docs/operations/environments.md`, `docs/operations/cost-and-capacity-controls.md`, `docs/operations/incident-response.md`, `docs/operations/backup-and-recovery.md`, `docs/operations/service-level-objectives.md`, `supabase/policies/rls-policy-matrix.md`.
- **Reviewed — No Update Required (`39` frozen files)**: `docs/requirements/**` (`4` files), `docs/architecture/**` (`21` files), `ops/**` (`13` files), `.github/pull_request_template.md` (`1` file) — kept unaltered per approved freeze boundary.
- **Verification**: Initial baseline anchored to Prompt 18 verification (`tsc --noEmit`, `eslint`, `vitest run` 79/79, `next build` 32/32 static pages); post-sync script verification recorded after hook smoke test below.

### 2026-12-21T13:55:02.188Z — Addendum verification and sample doc-sync run

- **Changed Files Passed**: `README.md`, `scripts/post-prompt-doc-sync.mjs`, `.cursor/hooks.json`
- **Updated Docs (4)**: `AGENTS.md`, `docs/doc-sync-automation.md`, `docs/markdown-file-inventory.md`, `README.md`
- **Reviewed — No Update Required (Writable: 26)**: `docs/acceptance-criteria.md`, `docs/accessibility-guidelines.md`, `docs/animation-system.md`, `docs/api-contracts.md`, `docs/design-system.md`, `docs/development/code-review-checklist.md`, `docs/development/environment-variables.md`, `docs/development/local-setup.md`, `docs/development/release-process.md`, `docs/development/testing-guide.md`, `docs/development/workspace-commands.md`, `docs/operations/backup-and-recovery.md`, `docs/operations/cost-and-capacity-controls.md`, `docs/operations/environments.md`, `docs/operations/incident-response.md`, `docs/operations/provider-onboarding-and-readiness.md`, `docs/operations/retention-and-deletion.md`, `docs/operations/service-level-objectives.md`, `docs/product/future-scope.md`, `docs/product/journeys.md`, `docs/product/public-page-content.md`, `docs/product/support-and-grievance.md`, `docs/README.md`, `docs/route-and-page-inventory.md`, `docs/state-machines.md`, `supabase/policies/rls-policy-matrix.md`
- **Reviewed — No Update Required (Frozen in AGENTS.md: 39)**: `docs/requirements/**`, `docs/architecture/**`, `ops/**`, `.github/pull_request_template.md`
- **Verification**: Stale guard exit 1, recursion guard exit 0, hook pass exit 0

### 2026-12-21T14:28:27.452Z — Lock repository file structure (649 files)

- **Changed Files Passed**: `AGENTS.md`, `scripts/post-prompt-doc-sync.mjs`, `docs/doc-sync-automation.md`
- **Updated Docs (3)**: `AGENTS.md`, `docs/doc-sync-automation.md`, `docs/markdown-file-inventory.md`
- **Reviewed — No Update Required (Writable: 27)**: `docs/acceptance-criteria.md`, `docs/accessibility-guidelines.md`, `docs/animation-system.md`, `docs/api-contracts.md`, `docs/design-system.md`, `docs/development/code-review-checklist.md`, `docs/development/environment-variables.md`, `docs/development/local-setup.md`, `docs/development/release-process.md`, `docs/development/testing-guide.md`, `docs/development/workspace-commands.md`, `docs/operations/backup-and-recovery.md`, `docs/operations/cost-and-capacity-controls.md`, `docs/operations/environments.md`, `docs/operations/incident-response.md`, `docs/operations/provider-onboarding-and-readiness.md`, `docs/operations/retention-and-deletion.md`, `docs/operations/service-level-objectives.md`, `docs/product/future-scope.md`, `docs/product/journeys.md`, `docs/product/public-page-content.md`, `docs/product/support-and-grievance.md`, `docs/README.md`, `docs/route-and-page-inventory.md`, `docs/state-machines.md`, `README.md`, `supabase/policies/rls-policy-matrix.md`
- **Reviewed — No Update Required (Frozen in AGENTS.md: 39)**: `docs/requirements/**`, `docs/architecture/**`, `ops/**`, `.github/pull_request_template.md`
- **Verification**: Verified 649 locked repository files and 69 Markdown files

### 2026-12-21T14:32:23.347Z — Apply responsive-layout and one-window navigation procedure

- **Changed Files Passed**: `apps/web/src/app/layout.tsx`, `apps/web/src/app/globals.css`, `apps/web/src/components/app-navigation.tsx`, `apps/web/src/components/site-header.tsx`, `apps/web/src/features/comparison/offer-comparison-table.tsx`, `apps/web/src/features/savings/comparison-reasons.tsx`, `apps/web/src/features/price-history/price-history-chart.tsx`, `packages/ui/src/accessible-table.tsx`, `apps/web/src/features/account/profile-form.tsx`, `apps/web/src/features/privacy/data-export-request.tsx`, `tests/unit/consent-and-lifecycle.test.ts`, `tests/unit/comparison-rule-matrix.test.ts`
- **Updated Docs (8)**: `AGENTS.md`, `docs/accessibility-guidelines.md`, `docs/api-contracts.md`, `docs/design-system.md`, `docs/development/testing-guide.md`, `docs/markdown-file-inventory.md`, `docs/operations/retention-and-deletion.md`, `docs/route-and-page-inventory.md`
- **Reviewed — No Update Required (Writable: 22)**: `docs/acceptance-criteria.md`, `docs/animation-system.md`, `docs/development/code-review-checklist.md`, `docs/development/environment-variables.md`, `docs/development/local-setup.md`, `docs/development/release-process.md`, `docs/development/workspace-commands.md`, `docs/doc-sync-automation.md`, `docs/operations/backup-and-recovery.md`, `docs/operations/cost-and-capacity-controls.md`, `docs/operations/environments.md`, `docs/operations/incident-response.md`, `docs/operations/provider-onboarding-and-readiness.md`, `docs/operations/service-level-objectives.md`, `docs/product/future-scope.md`, `docs/product/journeys.md`, `docs/product/public-page-content.md`, `docs/product/support-and-grievance.md`, `docs/README.md`, `docs/state-machines.md`, `README.md`, `supabase/policies/rls-policy-matrix.md`
- **Reviewed — No Update Required (Frozen in AGENTS.md: 39)**: `docs/requirements/**`, `docs/architecture/**`, `ops/**`, `.github/pull_request_template.md`
- **Verification**: Verified 100dvh, overflow-x clip, keyboard scroll regions, and one-window navigation
<!-- SYNC_RECORD_END -->
