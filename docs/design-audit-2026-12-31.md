# Design audit, 31 December 2026

Run with the Impeccable audit reference (five dimensions, scored 0-4) against the live deployment, with the design decisions from the UI/UX Pro Max search recorded in `DESIGN.md`. Every screen was inspected rendered, at 1440, 1280 and 390 wide, in English and in the Arabic toggle's RTL state. Nothing here is inferred from source alone.

## Scores

| Dimension | Score | Evidence |
| --- | --- | --- |
| Accessibility | 2 / 4 | AA contrast now holds for text, but there is no skip link, the referral table has no keyboard row navigation, refusals are not announced in a live region, and the language toggle sets `lang="ar"` on a page whose text is still English, which makes a screen reader read English with an Arabic voice. |
| Performance | 3 / 4 | Server-rendered, no images, one small CSS file, the chart is a CSS conic gradient rather than a charting library. No measured CLS or LCP budget yet, so it cannot score higher. |
| Theming | 2 / 4 | Tokens exist and are used for the main palette, but about a dozen literals remain in `globals.css` (`#f1f1f2`, `#e4c985`, `#72511d`, `#bd6a74` and others) and there is no dark theme. |
| Responsive | 3 / 4 | 1440, 1280 and 390 all render without horizontal scroll; the table is inside an `overflow-x: auto` wrapper. 768 and 1024 are unverified. |
| RTL | 1 / 4 | Direction flips correctly, including the sidebar to the inline-start edge. Content does not translate, and a text label's "+" reorders to the end of the string. |

## Found and fixed in this pass

1. **Three text colours failed AA.** `--muted` measured 4.08:1, `--green` 4.24:1 and `--amber` 3.63:1. Darkened to 6.18:1, 6.38:1 and 5.92:1.
2. **No focus indicator.** Only two controls had one. A global `:focus-visible` ring now applies and nothing removes it.
3. **Letter badges posing as icons.** The four KPI cards showed "U", "R", "T" and "!" — the first letter of each label. Replaced with inline SVG from one set at 20px, `stroke-width: 1.75`.
4. **A zero total drew a full ring.** The referral chart rendered a complete red donut at 0 referrals, which reads as a full chart. It now draws a neutral track when the total is zero.
5. **Three identical primary actions.** "+ New Referral" appeared in the page header, the recent-referrals panel and the table toolbar. The panel now links to the referral view instead.
6. **The mobile header crushed the search field** to roughly 40px at 390 wide. The greeting is hidden under 768px and the field takes the space.
7. **A generic empty state.** "No recent referrals are available" became "No referrals yet. A referral appears here once a patient's report is entered."
8. **Labels below the readable minimum.** Two 10px labels and one 11px label were raised to 12px.
9. **Touch targets.** Navigation rows were 43px and header controls 40px; both are 44px now.

## Found and not fixed

1. **The language toggle is half-built.** It flips `dir` and `lang` but no string is translated, so an Arabic reader gets mirrored English, and a screen reader gets the wrong voice for the text. This is a product decision: either the strings are translated (a real piece of work, and the specs require Arabic), or the toggle is removed until they are. It is not something to patch in CSS.
2. **Two search fields on one screen.** A global search in the header and a table search with the same placeholder and the same behaviour. They should differ (one finds a patient anywhere, the other filters the table) or one should go.
3. **No skip link, and the table is mouse-first.** The design doc asks for `j`/`k` row movement, `Enter` to open, `Esc` to close, and a skip link before the navigation. None exist.
4. **Hard-coded colours remain** in `globals.css` beside the tokens.
5. **No dark theme**, and no statement of whether one is wanted.
6. **768 and 1024 are unverified.** Only 1440, 1280 and 390 were rendered.
7. **The table and detail panel cannot be judged populated.** With no database connected, every list is an empty state; density, truncation and column behaviour at real data volume are unproven.

## Note on the design direction

The design-intelligence search recommended neumorphism for this product and a cyan palette. Both were declined with reasons in `DESIGN.md`: neumorphism because its own data rates its accessibility risk high and it hides affordances in a dense table, the cyan because the product carries the Egyptian Red Crescent's identity. The search's structural pattern (app shell with a data table) and its accessibility rules were adopted in full.
