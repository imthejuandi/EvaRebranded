# Widget hierarchy and reading rhythm — 8 December 2026

The owner still found titles and prose too similar after the weight-only change, and reported that the third introduction touched its widget. The rendered diagnosis confirmed both: inset titles and body were 16px/24px; mobile Trend used block layout, so its grid gap was ignored and measured 0px.

Applied official Impeccable typeset/layout/polish guidance to both complete sections, preserving the established EVA identity.

| Role or spacing | Before | Current |
| --- | --- | --- |
| Inset question title |16px/24px,800 |20px/28px,800 |
| Explanation body |16px/24px,400 |16px/26px,400 |
| Question→body |8px |12px |
| Introductory lead | Trend16px/24px | Both18px/28px,400 |
| Mobile Trend lead→glass |0px |32px |
| Mobile Alex intro/control→glass |16px |24px |
| Common desktop card |600×576px |600×624px |

Keep the existing 800 emphasis phrases. Editorial headings retain 44px desktop/34px mobile sizing and Georgia italic. The existing approved Alex intro (“The same result. You choose the detail.” / “El mismo resultado. Tú eliges el detalle.”) now sits outside the glass above the language selector. Both sections share the same lead role. Case/trend paragraphs, values, limitations and native manual controls are unchanged.

Larger titles and more leading require a little more card height. The actual longest collapsed Trend content measures 620px, so all three desktop cards now share a 624px minimum; neither chart nor body text is squeezed. Chart data and the interpretation have their own 24px separation. Mobile layouts grow naturally.

TypeScript, the production build and 18 EN/ES profiles pass. Actual measures verify 20px titles over 16px prose, 12px title gaps, 32px stacked Trend gaps and 24px Alex gaps. Independent whole-section before/after review checks reading order and visual grouping beyond font weights, plus 320/393px at 200%-text Advanced/history states. No page overflow or outer-glass text clipping remains. One final Impeccable scan is clean. Browser checks do not establish physical-device performance.

Bilingual copy, UX/design and independent Impeccable lenses pass. Exact final fingerprints and measured scope are in `biomarker-widget-hierarchy-20261208.json`; transient renders remain in `/workspace/widget-qa/hierarchy-v4/`.

Continue on `fix/uniform-biomarker-widgets-20261208`, after `53941ff`. This remains separate from the concurrent top-of-page work; no hero/runner file, main branch or shared public Site was changed.
