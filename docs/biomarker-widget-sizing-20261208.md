# Uniform biomarker examples — 8 December 2026

The owner requested equal desktop sizes for the landing’s biomarker examples while the **Eva Rebranding FInal Revision** chat continues the top of the page separately.

The range comparison, Alex’s result and Trendlines now share a 600px width, 576px minimum height and 44px corners above 700px. Their desktop columns align within the same 1200px content width. Existing tablet stacking and mobile sizing remain. Disclosures and enlarged text can increase the height without internal scrolling or clipped explanations. The Trend reading-label row scales with enlarged text while retaining its default 42px height.

The only application change is `components/story/proof-system.css`. Wording, values, chart scales, media, hero and runner files are unchanged. The optional sample dashboard retains its existing layout.

## Validation

TypeScript and the production build passed. The final built page passed 18 Chromium viewport/locale profiles: 1920, 1440, 1280, 1051, 1050, 1024, 701, 393 and 320px in English and Spanish. All desktop cards measure 600 × 576px with matching horizontal alignment. Checks covered visible text bounds, page overflow, Alex language levels, Trend history, keyboard range input and expanding disclosures. Independent 200% text checks passed after reserving scalable space for Trend reading labels. These are browser viewport checks, not physical-device performance claims.

The three required specialist lenses reviewed design, unchanged copy/translation and independent typography/spacing against the project’s `.impeccable.md` criteria. No new health claims were introduced. The first candidate’s Trend alignment and enlarged-text label collision were corrected and rechecked. See `biomarker-widget-sizing-20261208.json` for the exact final CSS fingerprint and geometry.

## Integration

Branch: `fix/uniform-biomarker-widgets-20261208`, based on `744858a` from the existing original-runner review branch. Merge or cherry-pick this feature change after reconciling the concurrent top-of-page work. This chat has not updated main or published over the other chat’s public review Site. Its private Cloud preview serves the matching production build on port 3000.
