# Accessibility & Responsive Guidelines

Verified during Prompt 17 across `apps/web/src` and `packages/ui/src`.

## Verified Implementations

1. **Landmarks & Skip Link**: Root layout (`apps/web/src/app/layout.tsx`) provides `<a href="#main-content">Skip to main content</a>` (`lang="en"`). Every public, auth, and traveller route shell (`site-header.tsx`, `app-navigation.tsx`) exposes `<main id="main-content" tabIndex={-1} className="... focus:outline-none">`, `<header>`, and `<footer>`.
2. **Heading Hierarchy**: Pages enforce strict `<h1>` → `<h2>` → `<h3>` order without skipped levels (including `sr-only` `<h2>` section headings added on `DashboardOverview`, `BookingList`, and `ResultsList`).
3. **Touch Targets (`>= 44px` Mobile)**: Interactive controls use `min-h-11` (`44px`) and `min-w-11` below `sm:`/`md:` across nav triggers, password toggles, search form calendar days, clear/nav buttons, drawer close triggers, price breakdown toggles, and comparison inspector controls. Static scan confirmed `MOBILE_SMALL_TARGETS=0`.
4. **Non-Colour Signals**: Status badges (`PreBookingClassBadge`, `PostBookingClassBadge`, `CoverageStatusBadge`), unread alert rows, and form errors always pair icon + text label (`aria-describedby` linked to field errors).
5. **One-Window Navigation & Viewport Fit (`100dvh`)**: `/` is the default landing route; internal links stay in the same tab (`target="_blank"` reserved strictly for external provider handoff). Route shells (`layout.tsx`, `site-header.tsx`, `app-navigation.tsx`) use `min-h-dvh` with `overflow-x: clip` on `html, body` in `globals.css` and `flex-wrap` settings nav (`profile-form.tsx`) to prevent accidental page horizontal scroll while allowing natural vertical scrolling.
6. **Keyboard-Accessible Scrollable Regions & Focus**: Wide comparison tables (`offer-comparison-table.tsx`, `comparison-reasons.tsx`), `PriceHistoryPreviewChart` (`price-history-chart.tsx`), and `AccessibleTable` (`packages/ui/src/accessible-table.tsx`) wrap horizontal overflow containers in labelled `role="region"` elements with `tabIndex={0}` and visible focus rings. Drawers and dialogs restore focus to trigger elements (`drawerTriggerRef` in `app-navigation.tsx`).
7. **Autofill Tokens**: Profile fields include `autoComplete="name"`, `autoComplete="email"`, and `autoComplete="tel"`.

## Pending Live-Browser Checks

Because `@playwright/test`, `axe-core`, and `lighthouse` are not installed in the workspace `package.json`, full live-viewport (`360px`–`1536px` and `200%` zoom) visual walks, Lighthouse performance audits, and automated `axe-core` browser scans remain pending until end-to-end test dependencies are installed.
