# The full matrix

Eight screens (the seven from the spec plus the missing-data tab), two widths
(390 and 1440), two languages (Arabic and English), two themes (light and dark):
64 combinations, run against the live site while signed in as a volunteer.

Each combination was checked for two things, measured in the browser rather than
eyeballed:

- **Horizontal overflow**: the document's scroll width against the viewport, plus
  any element whose right edge crosses the viewport.
- **Unreadable text**: for every heading, paragraph, cell, link, label, list item,
  definition, button and span with text, the contrast between its colour and the
  nearest painted background. Anything under 2.2:1 was reported.

**Result: no failures.** Every one of the 64 combinations returned no overflow
and no text below the threshold. The English runs were confirmed to be English
(`dir="ltr"`, headings in English) rather than silently falling back to Arabic.

## What this does not prove

A contrast threshold catches text that disappears; it does not catch a layout
that is merely ugly, an icon that lost its meaning, or a chart whose bars are the
same colour as its grid. Those still need eyes, and the dark-theme screenshots
sent earlier were that check for the dashboard, reports, patients and outreach.
