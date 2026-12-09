# Stronger final runner taper; no stride removal

The owner approved Site130 and asked for a more noticeable final slowdown, plus a shorter sequence only if an earlier stride could match the exact approved pose and motion.

The lossless stream-copy timing derivative now tapers source100–112 over649.983ms:149.983ms longer than the original untapered half-second and94.401ms longer than130's555.582ms window. Active playback reaches the unchangedF112 at4.816650s instead of4.722249s. Frames0–99 retain exact original timing; all174 coded packet payloads and decoded frame hashes remain identical. No generated/interpolated/duplicated/missing pictures or re-encoding; native playbackRate stays1x. Terminal authored spacing grows smoothly to66.487ms. The stronger finish affects only this last moving beat.

The inverse clock now derives its source start from the13 actual timestamp knots. Camera guide64–112, question cue107, lockedF112 projection, original purpleB02 and separate second trigger, original reverseR38, blurred hero, recovery, reduced motion and all desktop/lower content remain unchanged. All39 protected source paths pass.

## Stride decision

[Independent expanded audit](mobile-stronger-stop-20261209/stride-audit/VERDICT.md) reviewed everyF0–112, neighboring windows, all earlier endpoints0–111 and4,389 uniform fits across offsets8–64. A normalized silhouette proxy measured early17-frame recurrence with alternate-leg aliases; the expanded scan tests both those and complete-cycle families. Earlier limited28–48 coverage was superseded, not presented as exhaustive.

No prior-cycle endpoint or repeated-stride seam passed. F73 is the best prior-cycle endpoint; F73→109 is the best candidate seam. After permitted uniform framing, face/hair/neck, shoulder/arm/torso contours and adjacent motion remain different. The near-stop111 is closest to112 but saves one frame, not a stride. Matching earlier73 to112 would change the actor pose and settling direction. Therefore all moving pictures are retained; the sequence is not shortened. No morph/fade/duplicate/reframing trick was used.

## Verification

40 scoped actual-video/navigation/recovery/reduced-motion assertions pass on Chromium393×844 EN/ES and WebKit320×568 ES. HeldQ and B02 pixels match130 exactly on both tested layouts. Independent reviewer inspected all77 baseline/candidate Chromium paints and native/clock traces; no spatial jump or after-stop drift observed. Chromium max observed callback gap83.4ms and WPE timestamp aliasing remain explicit limits. PhysicaliPhone and universal frame-perfect/perceptual smoothness are unverified. Desktop initial1440×900 smoke plus source guards pass; no broad movie rerun.

A brief separate bilingual check confirms homepage range/Alex/history widgets, working range control/history toggle, Cómo funciona journey/interpretation/report/quarterly repeat-or-switch sections and report reading selector. These previously approved pieces are preserved; nothing missing was identified within that bounded check. This does not duplicate the broader migration inventory or establish production feature/backend readiness.

See [QA summary](mobile-stronger-stop-20261209/QA-SUMMARY.json), [before/after timing](mobile-stronger-stop-20261209/BEFORE-AFTER.json), [source proof](mobile-stronger-stop-20261209/LOSSLESS-RETIME-PROOF.json) and [runner migration handoff](runner-migration-handoff-20261209.md). Native publication details are recorded separately after successful save/deploy. No production repository/domain/DNS/Vercel/data/checkout/backend changes or credit spend.

Published **Site131**: native deployment `appgdep_6b19496409408191ae0878809e9c6a98` succeeded, UI `e57e707b51b4d60500d4c3930c4fa244d5c9b27e`. Ordinary EN/ES and all36 homepage compiled files match checked build; both How-it-works routes and their compiled refs/approvedmarkers also match. Primary movies have exact MP4/206/hashes; local fallbacks and originalB02 match. [Native release](mobile-stronger-stop-release-20261209.json). Later docs-only HEAD does not change UI.
