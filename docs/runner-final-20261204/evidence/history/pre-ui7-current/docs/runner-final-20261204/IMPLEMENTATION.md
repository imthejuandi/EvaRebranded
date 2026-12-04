# Runner repair — 4 December 2026

Status: final V5 implementation and encoded delivery are frozen. Source,42logic
checks, TypeScript and the production build pass. Final rendered-motion,
desktop/accessibility and publication reviews are in progress. This file does
not assert a deployment or universal physical-device performance.

## Scope and baseline

The owner requested two repairs: remove the body cutoff/shade before words appear,
and restore the photographic HD backlit silhouette. Preserve the accepted v96
interaction and every lower-page change inherited from Alex review v9.

Baseline GitHub review source: `d8a93cc162c4d08a8c8f7ae58c267263a0c2fcd9`.
Baseline native review publication: version96. The customer `evahealth.es`
integration and domain cutover remain on hold.

The current frozen application/media fingerprint is
`ee20c64e2c3f27cbee1b51a1834689c60e2f1e3b19b237a1f15555eb41fb9072`.
Documentation is deliberately outside that fingerprint so final receipts can be
recorded without changing the reviewed application/media.

## Runtime implementation

- `components/story/RunnerScrollArc.tsx` selects the completed A footage and
  photographic B footage, owns safe buffered prefetch and keeps text/ink separate.
  Trigger A downloads once into a local Blob before the lens moves; the original
  hero keeps running while bytes load. Real gesture/readiness waits are reported.
- `runner-scroll-arc.css` extends only A-specific children. The reading boundary
  uses the actual first-word reveal opacity and is absent beforehand. Typography,
  copy positions and the B raster plane retain the baseline design. A's extended
  video/image children explicitly release the inherited max-width constraint so
  their actual rectangles match the canvas and mask.
- `runner-support-layout.json` declares A's2880×3072 source, with the original
  1920×1080 photograph at960,0. This preserves the original camera projection.
- `runner-focus-frames.ts` supports the extended fallback as an optional mode;
  legacy default behavior remains unchanged. Frame cells are960×1024; native
  gates remain640×360 and blit at320,0. The canvas fills the measured field before
  each alpha-backed photographic draw. The registration padding clears the exact
  original aperture before drawing its transparent mask. Filling beneath that
  transparency would briefly hide the runner.
- `runner-support-bounds.json` supplies exact occupied rectangles from the
  unchanged runtime WebP alpha. The optional worker path reads only those pixels;
  all300frames have zero RGBA, field-composite or placement differences from the
  previous worker. Default/legacy and missing-metadata behavior remain available.
- `runner-backlight.ts` and `runner-lighting-keyframes.ts` use the photographic B
  native tracks and the eight-anchor full-HD fitted fallback. Warming does not
  fetch; explicit safe prefetch and sequential decode/disposal remain bounded.
- `runner-registration-mask.ts`, camera and reading/source-clock modules are
  unchanged. The trigger player fixes one entry-only handoff deadlock: an actual
  native frame becomes eligible at its1× due time, with the original three-frame
  hidden seek lead, rather than waiting for an unnecessary next atlas.

Runtime assets live under `public/art/runner-scroll/final-20261204/`. There are
16 A assets and4 B assets. A's native movies are2880×3072 H.264 High5.2,60Hz,
CRF13, one reference and no B frames. B remains1920×1080. The actual Chrome field
for both is RGB9,14,15. Full forward/reverse native readbacks and the held frame
were captured; an offline decode is not substituted for browser colour identity.

## Motion constraints to preserve

- A keeps300 source frames at60Hz,1× playback, original gate indices3/111/207 and
  the original straight proportional camera with350ms pickup/arrival ramps.
- Actual presented F255 starts the words. The healthy native player holds its
  actual F299; do not replace it with an unrelated portrait or reset its pose.
- B keeps148 source frames at1.2×. Question/evidence share one silhouette and
  framing. Do not resize or reposition the portrait when the second text appears.
- Mobile copy stays at the bottom with14px/safe-area spacing. Desktop preserves
  its51.7% copy boundary and does not inherit mobile bottom shading.
- Hero copy, controls and navigation leave with the biomarker outro before the
  close-up. Genuine reverse scrolling reverses; the native/system top jump returns
  immediately. Preserve replay, skip and stalled-decoder recovery.

## Media reconstruction and review

The original source photograph stays authoritative. Missing support uses aligned
video-derived material with explicit source/fault/photographic ownership masks.
The corrected local families are9–60,113–126,143–147,165–170,206–214 and261–299.
All unaffected frames remain exact. Source/calves/collars are protected where
applicable; a mask label alone does not establish that a pixel is faulty.

Important findings retained in the working acceptance prompt:

- A shoe can match exposure yet flash in sharpness; evaluate both across8→9.
- Do not classify recorded ankle skin as replacement shoe fabric.
- A complete shoe ends above the photographic crop in some frames; adding a
  second template foot beneath it creates a false reflection/double toe.
- A horizontal floor cutoff can retain floor beneath an upturned heel. Preserve
  the real curved outsole and its fringe.
- Late source hand fading can mislead optical registration into a wrist kink.
  V3 uses the last good photographic field and exact camera, preserving source.
- A mathematically smooth phase is insufficient: learned interpolation saturated
  near its endpoint. The accepted leg tail scales the measured optical field to
  the exact endpoint and was checked on actual projected RGB frames.
- Ownership propagates from photographic inputs through the true pyramid;
  pointwise output-field tests can incorrectly discard real photographic fringes.
- Count coverage literally:300 frames need299 adjacent pairs. Include both
  60→61 and239→240 when combining interval reviews.
- Source photography approval does not certify the web compositor. Check actual
  video/canvas/mask rectangles: inherited max-width can clamp only the video and
  expose a duplicate underlying runner.
- Source-over drawing cannot clear an opaque padded canvas. Preserve the original
  aperture's transparency explicitly, and inspect every early gate frame in both
  directions for a dark dip.
- Native callback delay and missing screencast frames do not alone prove a visible
  movie freeze. Keep strict timing results, source clocks, actual pixels and
  capture-coverage limits separate; never erase or reset a cold readiness wait.

## Review history and current limits

Three complete nine-context timing matrices were run. They exposed cold media
starvation, late return-track preparation, an entry handoff deadlock and redundant
fallback work. The original three-round stop was reached. The owner's later
instruction to keep trying until completion today authorised continued targeted
repairs; neither the failures nor the additional iterations are hidden.

Actual seven-profile phone review then caught the inherited width clamp and the
transparent-aperture compositing error, which raw-source reviews could not detect.
The final V5 optical collection contains3024delivered frames across native phone,
native desktop and forced-A fallback. Final independent reviews and affected
timing checks remain separate. Emulated Chromium evidence is not a physical
iPhone/Safari certification. An unchanged tiny-screen hero-label overlap remains
outside the owner's two-change scope.

The final raw master is candidate v4, audited under manifest
`727aa9ab87530045e9c9b63962c3bfaafa54f23683762d939820443039712306`.
Its selection is
`20afbd5d94c72c506212b43411e60087e610f4b11383290a05b18b2ae43362d7`.
Encoding-only release is
`94e90d488e2672c0cbc2d81676e83d0eb4210c165eaee12b201b72a0b2960a72`.
Raw source/anatomy, independent semantics and all300/299 temporal binding passed
separate reviewers. Encoding approval is separate from website/public approval.

## Continuation and publication

Read `acceptance-prompt.md`, `AGENTS.md` and the session handoff before editing.
Keep the actual current Alex copy/data and dashboard design; do not restore an
older generic proposal or the superseded three-option landing card.

Run the relevant checks against one immutable UI/media receipt. Perform timing
with capture, encode, other browsers and CPU audits stopped. Capture optical
evidence separately at at least10fps for moving phases; retain all source frames.
Ten independent reviewers cover complementary scopes, and producers cannot approve
their own output. A source-only pass is not an app or physical-device pass.

Publish only the checked source/build to the existing public review Site and the
`eva-rebranded` Vercel redesign project. Preserve both source histories, the GitHub
Node24 configuration, the Site's current audience and all lower-page work. Record
the deployed UI commit and native receipts separately from later docs-only commits.
Do not change customer domains, real account/upload/purchase integrations or DNS.
