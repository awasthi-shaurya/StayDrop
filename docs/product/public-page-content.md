# Public Page Copy & Content Guardrails

Verified across `apps/web/src/app/(public)/**`:

- **Headline & Value Proposition (`/`)**: `"A better stay. A smarter price."` — clearly states StayDrop compares pre-booking offers and checks post-booking drops without selling hotels or handling checkout payments.
- **Illustrative Comparison Card (`/`)**: Explicitly badged `"Illustrative Preview: not live data"` using neutral placeholders (`Provider A`, `Provider B`) rather than live brand claims.
- **Featured Destinations (`/`)**: Links generate default future India check-in/out search criteria dynamically at click time.
- **How It Works (`/how-it-works`)**: Five-step sequence (`Discover`, `Compare`, `Book externally`, `Monitor`, `Decide`), up-to-4-checks-per-day monitoring explanation, and "What StayDrop never does" boundaries.
- **Coverage & Trust (`/coverage`, `/privacy`, `/terms`, `/support`)**: Plain disclosures that coverage depends on authorised sources, no OTA passwords or card numbers are ever requested, and exact retention durations are pending pilot publication.
- **Anti-Slop Check**: Zero matches in `apps/web/src` for banned slogans (`"Unlock your next adventure"`, etc.) or fabricated review/rating/provider counts.
