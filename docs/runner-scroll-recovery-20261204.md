# Runner scroll-trap correction — 4 December 2026

This correction supersedes the earlier UI7 playback/navigation conclusions. The owner reported that scrolling stopped after the biomarker labels disappeared. The earlier smoke checks used motion buttons and Skip and missed the metadata-only decoder state and ordinary exit over the reading.

## Cause and repair

The pre-cut gate returned indefinitely when the native film was unbuffered without a media error, before its timeout could run. It now wakes a paused metadata-only decoder, uses existing moving frames after a bounded native wait, and exposes the existing static explanation if neither renderer becomes usable. A failure latch releases touch/wheel/keyboard ownership and disposes pending decode resources. Skip/step controls are exempt from touch capture so small finger movement cannot cancel their taps.

The forward evidence exit previously scrolled only to the end of the sticky runway. The contained report could still swallow scrolling there. It now leaves the entire opening and reaches the actual next chapter.

A parked native frame may take over when it exactly matches the current sampled pose. No earlier or future pose is promoted. The original source clock,1× speed,camera,reading gates,copy,CSS and all20 HD media files remain unchanged. Extended worker timeout terminates the abandoned decoder before starting the main-thread fallback.

If a device is still rendering an unfinished shot after6.5seconds, another forward gesture reaches the existing static explanation and releases scrolling. It does not interrupt normal five-second A or two-second B playback or automatically jump without input.

## Verification

43runner logic tests,TypeScript and production build pass. The original published metadata-only/error-null/empty-buffer trap is reproduced before the change. Corrected Chromium tests cover normal English/Spanish mobile/desktop,permanently unready native video,and all-media failure,then use actual gestures to scroll beyond the opening. Independent WebKit checks use final compiled files on an HTTPS origin with the real unchanged production media. They reach question,evidence and real normal-range/results chapters. The final slow-device test confirms that another forward gesture after7.4seconds focuses the static explanation and native wheel input continues through the next chapters.

Software WebKit can render the frame fallback slowly; this is not physical iPhone certification or a universal performance claim. The correction provides a tested route out of stalled/slow motion rather than holding the entire page. Exact source fingerprint,evidence and publication receipts are in [RELEASE.json](runner-scroll-recovery-20261204/RELEASE.json).

Published source is `376eac6c285669851995d435da9c0523af698743`, UI fingerprint `abf7940b4329500d413d24cd95f742b70c4aca17ae2e769dca42522cc4931dfe`. Vercel production `dpl_GCTggFyGixUiJ5caX6YGhekXnr8g` is READY; review Site98 deployment `appgdep_6b1344e714b88191b1a3e73edd23dbab` succeeded. Both live hosts pass natural-exit regression checks. Actual published Vercel WebKit slow-retry also passes without local overlays. A later receipt-only GitHEAD does not change this reviewed application/media. Customerdomain,DNS,real-account/upload/purchase cutover remain on hold.
