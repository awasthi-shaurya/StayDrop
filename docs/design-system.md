# Design System — Editorial Travel Intelligence

Defined in [`packages/ui/src/tokens.css`](../packages/ui/src/tokens.css), [`apps/web/src/app/globals.css`](../apps/web/src/app/globals.css), [`apps/web/src/app/layout.tsx`](../apps/web/src/app/layout.tsx), and [`packages/ui/src/typography.ts`](../packages/ui/src/typography.ts).

## Colour Palette & 60-30-10 Balance

- **Warm Paper** (`--sd-paper`): `#f5f2ea` — primary page background (`60%` warm neutrals share).
- **Surface / White** (`--sd-surface`): `#ffffff` — cards, tables, popovers (`30%` surface share).
- **Soft Sage** (`--sd-sage`): `#dae5df` — supporting panels and secondary badges.
- **Riso Teal** (`--sd-teal`): `#1d646c` (`--sd-teal-hover`: `#164f55`) — primary actions, links, focus ring (`--sd-focus-ring`).
- **Deep Ink** (`--sd-ink`): `#172c2d` — primary text and navigation.
- **Terracotta** (`--sd-terracotta`): `#ea8068` (`--sd-terracotta-ink`: `#9f3c26`) — selective savings highlight (`10%` accent share).
- **Accessible Muted Text**: `--sd-muted` (`#55625e`, `>= 4.5:1` WCAG AA on Warm Paper) alongside `--sd-secondary-text` (`#687571`) and `--sd-border` (`#dedcd3`, 1px hairlines).
- **Semantic Status Tokens**: `--sd-success-*` (`#145338` on `#e6f2ec`), `--sd-warning-*` (`#7a4b00` on `#fdf3df`), `--sd-error-*` (`#8f261a` on `#fcece9`), `--sd-info-*` (`#154e55` on `#e7f1f2`), `--sd-neutral-*` (`#4a5552` on `#eceae2`).

## Typography (`@fontsource` Local Packages)

1. **`Newsreader`** (`font-serif`): selective editorial display (`TYPE_SCALE.display`) and section headings (`TYPE_SCALE.heading`).
2. **`DM Sans`** (`font-sans`): interface copy, labels, navigation (`TYPE_SCALE.body`, `TYPE_SCALE.label`, `TYPE_SCALE.metadata`).
3. **`IBM Plex Mono`** (`font-mono tabular-nums`): monetary figures, dates, nights counts, timestamps (`TYPE_SCALE.numeric`).

## Modest Radii & Shared Primitives (`packages/ui/src`)

- Radii: `4px` (`--sd-radius-sm`), `6px` (`--sd-radius-md`), `8px` (`--sd-radius-lg`), `10px` (`--sd-radius-xl`) — avoids pill-everywhere styling and decorative gradients/glassmorphism.
- Primitives: `Button` (`button.tsx`), `FormField`/`Input`/`Select`/`Checkbox`/`RadioGroup`/`Switch` (`form-field.tsx`), `Dialog`/`Drawer`/`Tooltip`/`Toast` (`dialog.tsx`), `Tabs`/`Accordion`/`ResponsiveTable` (`accessible-table.tsx`), `Price` (`price-display.tsx`), `Badge`/`StatusDot`/`PreBookingClassBadge`/`PostBookingClassBadge`/`PreviewBadge` (`status-badge.tsx`), `EmptyState`/`ErrorState` (`empty-state.tsx`).
