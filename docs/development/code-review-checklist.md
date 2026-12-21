# Code Review Checklist

Derived from [`AGENTS.md`](../../AGENTS.md) and verified across Prompts 00–18:

1. **Scope & Data Honesty**: India-only hotels (`country_code: "IN"`, currency `INR`); zero scraped or fabricated rates, ratings, or counts.
2. **Classification Separation**: Pre-booking (`EQUIVALENT_RATE`, `DIFFERENT_COMPARABLE_RATE`, `INSUFFICIENT_DATA`) never mixed with post-booking (`EXACT_MATCH`, `COMPARABLE_ALTERNATIVE`, `NOT_COMPARABLE`).
3. **Money & Savings Integrity**: Decimal strings (`DecimalString`) and BigInt grouping (`formatINR`) only; keep `Potential`, `Verified`, and `Realised` savings separate; unknown switching costs remain `null` / `"Cannot be calculated yet"`.
4. **Click-Out Safety**: Resolve provider targets server-side and validate `https:` scheme (`assertSafeHttpsRedirectUrl`); no arbitrary client-supplied URLs.
5. **Visual & Motion Discipline**: Tokens in `packages/ui/src/tokens.css` only; `motion` (`motion/react`) only (`<= 750ms`); reduced motion collapses movement; mobile touch targets `>= 44px`.
6. **Privacy & Consent**: Zero OTA passwords/session cookies/cards requested; refs masked (`maskBookingReference`); WhatsApp consent unchecked by default.
7. **Documentation Sync**: Review `docs/markdown-file-inventory.md`, update affected `.md` files, and verify `node scripts/post-prompt-doc-sync.mjs`.
