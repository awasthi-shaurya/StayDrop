# StayDrop Documentation Index

Central entry point for repository documentation. All claims in StayDrop docs strictly distinguish:

- **Verified**: directly observed in `apps/web`, `packages/*`, build output, server probes, or Vitest suites.
- **Planned / Contract Pending**: designed interfaces or scaffolded endpoints (`501 NOT_IMPLEMENTED` or `BACKEND CONTRACT PENDING` stubs) awaiting backend/provider implementation.
- **Illustrative Fixtures**: isolated `@staydrop/testkit` data enabled only when `NEXT_PUBLIC_PREVIEW_FIXTURES=true` and marked with `PreviewBadge`.

## Canonical Documentation Map

| Canonical Topic | Authoritative Repository Path | Status |
|---|---|---|
| Project overview | [README.md](../README.md) | Maintained |
| Persistent agent rules | [AGENTS.md](../AGENTS.md) | Maintained (amended 2026-12-21) |
| Documentation index | [docs/README.md](./README.md) | Maintained |
| Authoritative Markdown inventory & sync ledger | [docs/markdown-file-inventory.md](./markdown-file-inventory.md) | Maintained |
| Doc-sync automation guide | [docs/doc-sync-automation.md](./doc-sync-automation.md) | Maintained |
| Route & page inventory | [docs/route-and-page-inventory.md](./route-and-page-inventory.md) | Maintained |
| User journeys | [docs/product/journeys.md](./product/journeys.md) | Maintained |
| Frontend & module boundaries | [docs/development/workspace-commands.md](./development/workspace-commands.md) / [docs/development/code-review-checklist.md](./development/code-review-checklist.md) | Maintained (`docs/architecture/**` frozen) |
| API contracts & pending endpoints | [docs/api-contracts.md](./api-contracts.md) | Maintained |
| State machines & discriminated states | [docs/state-machines.md](./state-machines.md) | Maintained |
| Design system & palette | [docs/design-system.md](./design-system.md) | Maintained |
| Animation system & tokens | [docs/animation-system.md](./animation-system.md) | Maintained |
| Accessibility guidelines | [docs/accessibility-guidelines.md](./accessibility-guidelines.md) | Maintained |
| Privacy & data handling | [docs/operations/retention-and-deletion.md](./operations/retention-and-deletion.md) | Maintained |
| Frontend test plan | [docs/development/testing-guide.md](./development/testing-guide.md) | Maintained |
| Acceptance criteria & Prompt 18 checklist | [docs/acceptance-criteria.md](./acceptance-criteria.md) | Maintained |
| Development & release workflow | [docs/development/release-process.md](./development/release-process.md) | Maintained |
| Requirements & SRD baseline | `docs/requirements/*.md` | Frozen per `AGENTS.md` |
| RLS policy matrix & DB coverage | [supabase/policies/rls-policy-matrix.md](../supabase/policies/rls-policy-matrix.md) | Maintained (`supabase/migrations/*` & `supabase/tests/*` frozen) |
