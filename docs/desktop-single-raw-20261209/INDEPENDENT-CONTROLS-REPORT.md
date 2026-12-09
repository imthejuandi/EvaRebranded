# Controls regression — FIX / pending

Reviewed controller SHA256 `b228ddd8b5e4ce31cdb4285931aa0beb63d82328da39bc9e88eb7e46fb4a68b7` in the existing compiled fixture. Source, compiled assets and protected phone inputs remained identical throughout the run. No product edit, build, commit or publication was performed.

**Blocker:** WebKit ES 1440×900 reached the question and evidence, but the reverse decoder already reported error 4 / readyState 0 at the initial question hold. Keyboard Space on “Volver a la pregunta” then failed open with `reverse-loading` instead of returning to the question. Readable static fallback and focus recovery worked. See `BLOCKER.json`, the matching row in `RESULTS.json`, and `webkit-es-1440x900-normal-FAIL.jpg`. This review establishes the observed failure, not its codec/demuxer/physical-device cause.

One further observation remains unresolved: WebKit EN 1280×800’s first PageDown after animation Skip had unchanged scrollY 776 at the 200ms sample. Other completed profiles moved. This does not establish a persistent trap; no retest occurred after the parent stop instruction. The matrix had already completed when that instruction arrived.

Coverage:

- EN/ES, 1440×900 and 1280×800 in Chromium and WPE WebKit: all eight keyboard starts reached question and evidence; seven completed E→Q. Held resize in both directions, Home recovery and animation Skip passed in those seven completed journeys. The failed journey could not reach its later checks.
- Question/evidence `aria-hidden` and `inert` states switched correctly. Native Next was reachable with Tab and visible amber focus; Enter/Space activated the tested controls.
- All eight global discovery Skip cases reached readable evidence, focusing either the inner anchor or the destination section. Both are valid focus destinations.
- All 12 reduced/static cases and eight injected forward-transport failures selected the intended static picture. Desktop uses the raw112-lit padded asset; 393×844 phone uses the exact approved B02. Static headings, both unchanged facts, source links and existing navigation remained available.

Served static asset SHA256:

- Desktop `light-252-padded.png`: `e12251a3a3a5592326649079f0c679f1f8b2755d240b1fc73af9efcf138050c8`
- Phone `review-b02/hold-native.png`: `4ce20dce98f0c7c179631c640361f903eaa96cb386cf2ff915805b878da297af`

`REVIEW.json` is the assessed result. `RESULTS.json` preserves raw output, including three corrected harness expectations: the unchanged section has two statistics rather than three; global Skip may validly focus its destination section; transport-failure assessment uses the loaded static state rather than an earlier sample before React commits. After those corrections, 335/336 recorded assertions pass; the separate reverse-flow exception remains blocking, and the first-PageDown observation remains open. This is not an all-pass verdict. Forty-four bounded JPEGs and bindings are listed in `SHA256.json`.

Limits: Linux Chromium/WPE emulation only; no physical Safari/iPhone/Mac or screen-reader speech certification. Phone runtime coverage is reduced/static asset identity, not its complete animated flow. Error injection covers forward-request failure, not every active decoder condition. This review does not approve all-frame source anatomy, early source cuts, motion/tail quality or universal frame perfection; the parent separately reports an early leg-cut blocker outside this controls lens. Medical copy was unchanged and is outside this review.
