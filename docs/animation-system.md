# Animation System

All UI motion uses **Motion for React** (`motion`) with centralized tokens exported from [`packages/ui/src/typography.ts`](../packages/ui/src/typography.ts) and CSS variables in [`packages/ui/src/tokens.css`](../packages/ui/src/tokens.css). Zero GSAP or additional animation libraries are installed.

## Duration & Easing Tokens

| Token | Value (Seconds / ms) | Intended Surface |
|---|---|---|
| `micro` | `0.12s` (`120ms`, range `100–140ms`) | Buttons, focus rings, compact state cues |
| `fast` | `0.165s` (`165ms`, range `150–180ms`) | Navigation underline, dropdowns, tooltips |
| `normal` | `0.22s` (`220ms`, range `180–250ms`) | Cards, route content entrance, dialogs |
| `medium` | `0.36s` (`360ms`, range `300–450ms`) | Data/chart line drawing, metric updates |
| `slow` | `0.62s` (`620ms`, range `500–750ms`) | Hero reveal & `STATUS_PULSE_TRANSITION` |

- **Easings**: `MOTION_EASINGS.enter` (`[0.16, 1, 0.3, 1]` ease-out), `MOTION_EASINGS.layout` (`[0.4, 0, 0.2, 1]` ease-in-out), `MOTION_EASINGS.progress` (`"linear"`).
- **Reduced Motion**: `getMotionTransition(..., prefersReducedMotion)` collapses durations to `0.001s` (`delay: 0`). Verified in `tests/unit/consent-and-lifecycle.test.ts`.
- **Real-Activity Constraint**: `StatusDot` renders an active pulsing indicator strictly when `active={true}` (verified in unit tests). Static/idle indicators omit pulsing nodes. Route transitions (`RouteTransition` in `site-header.tsx`) do not block navigation on exit animations.
