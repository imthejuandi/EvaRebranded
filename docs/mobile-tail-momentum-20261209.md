# A short mobile slowdown before the approved stop

The owner approved v129 and requested only a small momentum slowdown of the final moving beat. The reviewed baseline is UI d5b0e86596dea334d04c6fa02a4b153d933e7126, documentation HEAD db4ecae1671bc9205b80fc4785fd9dcb3ff459f5.

Actual decoded frames100–112 confirm meaningful motion through111 and settling112. A first playbackRate ramp worked in Chromium but caused repeated decoder stalls in WPE WebKit. It was rejected and never published. See [failure record](mobile-tail-momentum-20261209/REJECTED-PLAYBACK-RATE.json).

The final change adjusts only MP4 presentation/decode timestamps with FFmpeg stream copy. All174 encoded packet payloads and all174 decoded frame hashes match the exact approved black-field source. No re-encoding, generated/invented/interpolated/duplicated/missing pictures, quality change or credits. The original movie remains in Git and its immutable CDN URL. Frames0–103 keep their exact timing; moving104–112 ease from41.83ms to55.42ms frame spacing, adding55.582ms total. Player playbackRate remains1x across browsers, restart, reverse and recovery.

| Original source frame | Movie presentation time (s) | Interval since prior frame (ms) |
| --- | --- | --- |
| 104 | 4.333333 | — |
| 105 | 4.375163 | 41.830 |
| 106 | 4.418213 | 43.050 |
| 107 | 4.463053 | 44.840 |
| 108 | 4.510417 | 47.364 |
| 109 | 4.560303 | 49.886 |
| 110 | 4.612630 | 52.327 |
| 111 | 4.666829 | 54.199 |
| 112 | 4.722249 | 55.420 |

A nine-knot inverse clock maps those changed movie times to the same original source frame labels. Stage guide64–112, title cue107, native stop112, approved locked position, original reverseR38 and separate B02 trigger are preserved. No transform moves after stop. Only the phone controller/source map and one lossless timing derivative are product changes; exact original purpleB02/canonicalPNG/reverse, hero/entry, black field, desktop, copy and all lower sections remain unchanged. All39 protected source paths match.

40 focused assertions pass across Chromium393×844 EN/ES and WebKit320×568 ES, covering actual moving video, both scroll directions, stop/title/B02/resize lock, native1x, restart, trusted Play failure recovery, reduced motion, onward release and system Top. Desktop initial1440×900 smoke passes. Independent reviewer inspected all32 final Chromium tail paints and relevant held/trace/source artifacts. [QA summary](mobile-tail-momentum-20261209/QA-SUMMARY.json), [before/after](mobile-tail-momentum-20261209/FINAL-BEFORE-AFTER.json) and [all-frame source proof](mobile-tail-momentum-20261209/LOSSLESS-RETIME-PROOF.json) retain exact scope.

Chromium missed one retained tail callback; WPE callback timestamps differ from literal authored PTS. Neither is a claim of every browser picture or physical iPhone smoothness. Chromium heldQ has tiny stationary-tail codec differences versus baseline (MAE.113DN/max7), with identical locked geometry; originalB02 is unchanged. Physical iPhone Safari remains unverified.

Publication belongs only to the existing public EVA Content Review Site. No GitHub production-main/Vercel/customer-domain promotion. Native release details are recorded separately after save/deploy.

Published **Site130**: native deployment `appgdep_6b1941368058819193eeba56b1f80294` succeeded, UI `0558d490de6513320088633713f318f8987925d3`. Ordinary EN/ES and all36 compiled files match the checked build. Active movies have exact hashes, real video/mp4 and primary206; local fallbacks/canonicalPNG/originalB02 also match. [Native release](mobile-tail-momentum-release-20261209.json). Later documentation-only commits do not alter this UI.
