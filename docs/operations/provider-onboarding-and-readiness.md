# Provider Onboarding & Readiness

- **Authorised Sources Only**: StayDrop queries authorised APIs/feeds only and never scrapes OTA sites or bypasses CAPTCHA/anti-bot gates.
- **Pre-Booking Launch Gate**: Requires at least two independent authorised India hotel rate sources (or one approved aggregator attributing at least two underlying sources) passing end-to-end verification.
- **Post-Booking Launch Gate**: Requires at least one authorised source cleared for repeat scheduled checks.
- **Current Readiness Status**: `0` live provider sources are wired (`apps/web/src/app/api/v1/**` returns `501 NOT_IMPLEMENTED`; `packages/server/**` and `scripts/validate-provider-readiness.ts` remain frozen `0`-byte files). Preview fixtures (`@staydrop/testkit`) never satisfy launch gates.
