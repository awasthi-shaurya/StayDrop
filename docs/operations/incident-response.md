# Incident Response (Frontend Operational Boundary)

- **Provider Outages & Rate Limits**: UI cleanly isolates `Unavailable`, `RateLimited` (`429`), `Failed`, `NoInventory`, and `Unsupported` outcomes in `ProviderCoveragePanel` and `ObservationTable` (`Checks that did not produce a price` collapsed table), ensuring failed checks are never rendered as zero prices or chart drop points.
- **Per-Region Dashboard Fault Isolation**: Verified via `BAD_GATEWAY (502)` test in `tests/unit/consent-and-lifecycle.test.ts` — failure in the alerts feed leaves savings summary and booking lists operational.
- **API 5xx & Offline States**: `parseErrorEnvelope` and `toApiError` surface retryable structured errors with `correlation_id` or `"Service is currently unreachable."` without crashing route shells (`apps/web/src/app/error.tsx` root boundary).
- **Runbooks**: Detailed backend incident runbooks remain in frozen `ops/runbooks/*.md`.
