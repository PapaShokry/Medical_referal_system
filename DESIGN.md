# Design system

The visual and interaction system for this application. Grounded in the UI/UX Pro Max design intelligence (App Shell pattern, Accessible & Ethical style) and audited against the Impeccable craft rules.

## Mode

**Operate.** A volunteer uses this all day to move referrals through queues. Scanability, density, keyboard use and consistency beat expression. Nothing here is a marketing surface; there is no hero, no illustration, no gradient headline.

## Pattern

App shell: sidebar navigation, then a filter and search bar, a status strip of queue counts, a primary data table, and a detail panel for one record. The table is the work; the detail panel is where a single referral's snapshot, services, bookings and contact history live.

## Colour

Every pair below is measured, not chosen by eye. AA requires 4.5:1 for body text and 3:1 for large text and interface borders.

| Token | Value | On | Ratio | Use |
| --- | --- | --- | --- | --- |
| `--color-primary` | `#0E7490` | `#FFFFFF` | 5.36:1 | Primary actions, active navigation, focus ring |
| `--color-primary-strong` | `#155E75` | `#ECFEFF` | 6.99:1 | Selected row, active tab background |
| `--color-ink` | `#0F172A` | `#F8FAFC` | 17.06:1 | Body text |
| `--color-muted` | `#475569` | `#F8FAFC` | 7.24:1 | Secondary text, table metadata |
| `--color-surface` | `#FFFFFF` | `#F8FAFC` | 1.06:1 | Cards and panels against the page |
| `--color-page` | `#F8FAFC` | — | — | Page background |
| `--color-border` | `#CBD5E1` | `#F8FAFC` | 1.4:1 | Dividers only, never a lone affordance |
| `--color-accent` | `#0F766E` | `#FFFFFF` | 5.47:1 | Confirmed and completed states |
| `--color-danger` | `#B91C1C` | `#FFFFFF` | 6.47:1 | Destructive actions, refusals, overdue |
| `--color-warning` | `#92400E` | `#FFFBEB` | 8.6:1 | Due today, waiting for a new date |

Emergency, urgent and routine severities are never distinguished by colour alone. Each carries its word, and the emergency row also carries a left rule in `--color-danger`.

## Typography

- Latin: **Atkinson Hyperlegible**, then `system-ui`. Chosen for legibility at small sizes in a task-dense table.
- Arabic: **IBM Plex Sans Arabic**, then `Noto Sans Arabic`. Arabic and English share the same size scale; the Arabic face sets its own line height.
- Base 16px, body line-height 1.5, table cells 14px with 1.4. Numeric columns use `font-variant-numeric: tabular-nums` so dates and counts align.
- Weights: 400 body, 600 for a row's primary identifier and for headings. No 300, no 800.

## Space and shape

- 4px scale: 4, 8, 12, 16, 24, 32, 48. Page gutters 24px, 16px under 768px.
- Radius 8px on cards and inputs, 6px on buttons. No pill-shaped buttons in a table toolbar.
- Row height 44px minimum, so a row is also a touch target.

## Focus, keyboard and motion

- Every interactive element has a `:focus-visible` ring: 2px `--color-primary` with a 2px offset. Never removed, never replaced by a colour change alone.
- The table is reachable by keyboard: `j`/`k` move between rows, `Enter` opens the detail panel, `Esc` closes it. Skip link to the table before the navigation.
- Transitions are 150ms on colour and transform only. `prefers-reduced-motion` removes the transform, keeps the colour change.

## Forms

- A visible label on every field, above it. A placeholder is never the label.
- Errors sit under the field they belong to, in `--color-danger`, with the field's border in the same colour and `aria-invalid` set.
- Required fields are marked in the label, not only by validation.
- The lifecycle action forms are short by design: one action, the fields it requires, and a submit that names the result ("Confirm dispatch", not "Submit").

## Empty, loading and error states

- An empty queue says which queue is empty and what would put a referral in it. It never says "No data".
- A table loading for more than 300ms shows skeleton rows, not a spinner over a blank panel.
- A refused action is stated in the words of the rule that refused it, next to the control that triggered it.

## RTL

- Layout uses logical properties throughout: `margin-inline`, `padding-inline`, `inset-inline`, `text-align: start`.
- The sidebar moves to the inline-start edge under `dir="rtl"`; icons that carry direction mirror, icons that do not (a stethoscope, a folder) do not.
- Dates, counts and patient IDs stay LTR inside RTL text via `dir="ltr"` spans.

## Anti-slop rules

- No emoji as an icon. Icons are inline SVG from one set, 20px, `stroke-width: 1.75`.
- No purple or pink gradient, no glassmorphism, no soft-neumorphic cards: the design-intelligence search offered neumorphism for this product and it is rejected here because its own accessibility risk is high and it hides affordances in a dense table.
- No generic marketing copy in an operations tool: no "Welcome back", no "Get started", no exclamation marks.
- No card grid where a table belongs. No fake data, no invented totals, no decorative charts.
- One accent colour per screen, and it means "this is the action".

## Verifying a change

Rendered screens are checked at 1440, 1024, 768 and 390 wide, in English and Arabic, signed in as a volunteer and as a System Lead. Screenshots go with the change. A design change with no screenshot is unverified.
