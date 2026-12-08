# Stronger widget emphasis and local history control — 8 December 2026

The owner found the semibold phrases too close to regular body text and read the history arrow as a navigation affordance. This correction supersedes the preceding 600-weight emphasis and separate history CTA styling.

Explanation titles and authored key phrases now use a real Hanken ExtraBold 800 face against the unchanged 400 body. Reading text no longer inherits the glass text shadow. Other marker, metadata and control roles retain existing weights. The 33,468-byte local WOFF was instantiated at 800 from the licensed Google Fonts Hanken Grotesk variable font; provenance and hashes are in `biomarker-widget-contrast-20261208.json`. The existing OFL license covers the asset. No synthetic bold or runtime font service is used.

History is now one shared chart-view selector: **One reading / Show all readings** and **Una lectura / Ver todas las lecturas**. A chart symbol replaces the arrow, and both native radio choices use the same selected fill/check treatment. Switching stays on the page and changes only the chart and its explanation. The helper explicitly places the comparison in the chart. Actual readings, manual/reversible selection and medical uncertainty are unchanged.

The three desktop widgets remain 600×576. TypeScript, the production build and 18 EN/ES browser profiles passed. Independent rendered checks verified the actual ExtraBold font, clear weight contrast, keyboard/focus, unchanged URL / four reading values, mobile default/history states and 200% text. One final Impeccable scan returned no findings. These are scoped browser checks, not a physical-device performance claim.

The bilingual copy, UX/design and independent review lenses pass. Detailed transient artifacts are in `/workspace/widget-qa/revision-v3/`; tracked fingerprints/provenance and verification are in the accompanying JSON.

Continue on `fix/uniform-biomarker-widgets-20261208`, after `9df94f2`. This remains separate from the concurrent top-of-page runner work; main and the shared public review Site are unchanged. The private Cloud preview on port 3000 serves the matching production build.
