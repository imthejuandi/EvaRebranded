# Candidate 2 rendered review — PASS within the stated scope

Reviewed compiled build 56189 through the existing local fixture at ordinary `/en#una-senal` and `/es#una-senal`. The rejected runner was bypassed and is neither reviewed nor approved here. No application, motion, layout, timing, build, commit or publication changes were made by this reviewer.

Exact reviewed copy SHA256:

- `lib/site-content/signal-story-copy.ts`: `a110d4675112481b67550d2d3a1f109b0e3137164d68011090f287124b308db3`
- `lib/site-content/health-story-copy.ts`: `fce68375260f1ba95c68d4bbf5d5014a33cc23514748fe2961292072dad0475c`

The section answers how an LDL reading can lead to a next measurement choice: first result in history; a question about other readings; repeat LDL or optionally choose an expanded panel with ApoB; reconsider the panel each quarter. That complete sequence is available in visible captions and in the static/accessibility transcripts. No ApoB starter-price promise appears in this wording. Medical/product truth is outside this rendered lens.

## Evidence and result

`REVIEW.json` contains **87/87 passing scoped checks**, the full limitations and an image index. `NORMAL.json` retains actual text bounds, line boxes, font settings, keyboard results and Chromium accessibility snapshots. `SUPPLEMENT.json` retains CDP font evidence, native frame 0 results and normally aligned 90-day section evidence. `BINDING-BEFORE.json` and `BINDING-AFTER.json` match; the supplement also verified that binding before/after. `SHA256.json` binds 58 screenshots and JSON artifacts.

Both locales were exercised at 1440×900, 320×568 and 393×844. All four actual paused chapters were inspected: settled first-chapter frames 53–60, 100, 260, 476, plus separate exact frame 0 captures. Captions, branch labels and controls fit without clipping or horizontal page overflow. Existing chapter buttons accept Tab/Enter/Space, update `aria-current="step"` and show a 2px amber keyboard outline. Accessible, reduced-motion and no-script versions retain exact chapter titles, bodies and both branch labels. The 90-day section visibly retains conditional wording and months 01/04/07/10.

Caption sizes remain 28px desktop/23px phone, with 16px body text at 24px leading. CDP confirms the custom Hanken Grotesk Regular face. Title CSS requests 500, but the registered family has 400/600 and `font-synthesis:none`; this is not a true 500 font file. Timeline Arial resolves to Liberation Sans on Linux. Both are unchanged styling.

At 320×568, the choice body is four lines; it ends 20px above the pause button. Its second branch label sits 5.34px above the caption title element box (2.94px between font line boxes). Painted text remains distinct, but this particular interval is tight; do not describe every interval as generous. Larger phone and desktop have more space. No blocking copy-fit revision is recommended within the exact-ES/copy-only scope.

Nominal solid-color contrast is 10.77:1 for caption body on ink, 10.04:1 for inactive timeline labels, 6.63:1 for timeline numbers, 7.24:1 for rhythm body on paper and 5.36:1 for rhythm month labels. No illegible text was observed in the captured states. These numbers do not certify every pixel of the moving dot background.

## Screenshots to use

- All paused beats: `{en,es}-{1440x900, 320x568,393x844}-beat{1,2,3,4}.png`
- Intro at exact frame 0: matching `*-frame0.png`
- Choice example: `es-320x568-beat3.png`, `en-1440x900-beat3.png`
- Keyboard: matching `*-keyboard-focus.png`
- Rhythm: matching `*-rhythm-top-viewport.png` and phone `*-rhythm-bottom-viewport.png`
- Static alternatives: `*-reduced.png` and `*-noscript.png`

Original `*-rhythm.png` element captures are superseded: the tall mobile capture began with the number above the viewport, before its reveal, and beyond-viewport capture could include an offscreen fixed skip link. Correctly aligned ordinary viewport captures show 90 fully revealed (`data-dot-step=8`) with no such artifact.

This is an independent repository-protocol fallback review. The named EVA preview-review and Impeccable skills are unavailable; no skill execution is claimed. Chromium/Linux only: physical devices, Safari/WebKit, screen-reader speech, forced-import failure, all-frame animation and published rendering are not verified. The import-failure branch shares the reviewed static source but was not forced in-browser. This verdict is not owner acceptance or runner approval.
