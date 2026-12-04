# EVA runner repair: continuation handoff

**Work in progress; no release approval or publication is claimed here.** This
handoff was updated on 4 December 2026 after the bounded raw shoe-edge packet
passed both independent judges, while the merged/native rebuild was pending.
Update it with the final source, review and deployment receipts before
calling the work complete. [REVIEW_INDEX.json](REVIEW_INDEX.json) records the
actual evidence files and their hashes.

## Current state and precedence

The owner asked for two changes: remove the runner's early body cutoff/shade and
restore a photographic HD backlit silhouette. Everything else must retain the
accepted version 96 interaction and unified lower landing page. The latest owner
instruction is to keep trying until this is finished today; routine implementation,
verification, commit, source push and publication to the existing redesign previews
are already authorised. Do not repeatedly ask for those permissions. Active
platform approvals still apply; a handoff cannot change runtime permissions or
transfer credentials.

The working checkout is `/workspace/eva-runner-final/site`, branch
`review/runner-final-20261204`, still based on
`d8a93cc162c4d08a8c8f7ae58c267263a0c2fcd9`. In another environment, use the actual
repository root. Read the current source, this handoff, the review index and
[acceptance-prompt.md](acceptance-prompt.md) together. Historical Native 70,
old checkout paths and earlier isolated-proposal directives in other documents
do not describe this current runner task or override the owner's later approvals.

The latest built candidate is **UI V6**, fingerprint
`9e6118ed6f3dd9b04fd021a397c1eb563bcb9a6ec6895619aa556b8c485f2c57`.
Its receipt is `QA/frozen-ui-v6.json` in `/workspace/eva-runner-final`, SHA-256
`491815b0c473ae88c7bb368924767c41f622adcb05bf2be1ce714d1ad0f1a64c`.
All 42 runner logic tests, TypeScript and the production build pass. This is a
source/build result, **not** final animation acceptance: the media gate has been
reopened and the V6 return fix still needs its rendered recheck.

## The remaining release gates

1. **Recorded shoe ridge, F37–47: sparse raw packet approved; delivery pending.**
   J01 and J08 compared the actual original,
   reconstructed source, raw master and both native encodes. The reconstruction
   introduces a hard diagonal photo/matte/texture seam at the rear shoe's rounded
   edge. It is a dark/blue fringe continuity problem, not evidence that bright
   shoe anatomy was removed. F36/F48 are clean controls. The isolated producer
   `repair_shoe_ridge` restored the recorded edge under qualified weights and
   unchanged source guards. Both judges now approve the exact 13-frame F36–48
   packet and all 12 adjacent pairs: J01 `caeca466...`, J08 `38f5306f...`.
   The frozen packet is `14cf060b...`; ownership addendum is `8f4b4c38...`.
   Full hashes and byte-identical copies are in the review index's preserved
   evidence. The packet's original pending-status label is immutable historical
   metadata; the later independent verdicts supply its scoped approval. The mapper
   must still bind the other 289 raw frames by exact identity, close the normalized
   master and verify the actual encodes. Prior raw/native V4 passes cannot waive
   this new exception or certify the new delivery.
2. **Atomic return-layer release.** V5 optical evidence showed the native hero
   already running while `--arc-show:1` left the held animation layer over it for
   about 1.3 seconds. Native playback looked frozen; forced fallback looked blank.
   V6 changes only `RunnerScrollArc.tsx`: `setCut(false)` now clears `--arc-show`
   and `paintedCut` before the return-lead early exit. It is built and logic-checked,
   but fresh native and forced-fallback return images must confirm the fix.

The mapper `approach_mapping` now has root's full conditional grant and is
assembling the immutable raw V5/native delivery, with an estimated 8–12 minutes
after raw closure. No completed merged-master or new encoded-delivery pass is
claimed here. Do not overwrite old masters, reports or caches.
Re-encode with the established settings; use actual Chrome readbacks to decide
whether old holds, gates, banks and bounds are exactly reusable. Do not infer native
RGB equality from unchanged raw frames. The low-RGB field/material mask files are
**diagnostic colour buckets only**: 4,680 of 5,030 low-RGB samples are nonliteral
photographic field. Do not propagate those threshold labels as semantic ownership
or use them to release a dark fringe. Canonical exact-original/mixed-photo masks,
exact float32 source weights and the existing protected-source/ankle/collar guards
remain authoritative. The B photographic assets remain unchanged
unless actual evidence establishes a new dependency.

## Passed scopes to preserve and rebind honestly

- J02: B's 148-frame photographic HD source and native/fallback review, plus V5
  phone/desktop Q/E photographic finish. The corrected jaw, hair detail and rounded
  halo pass; this does not waive return behavior.
- J04: V5 source/legacy review, 26 checks; 1,104 UI files and 20 assets matched its
  freeze. Unrelated copy, clinical facts, typography, prices and sections remain
  protected. Final candidate source and media hashes still need rebinding.
- J05: seven EN/ES mobile profiles, 560 matching A-plane comparisons, readable
  bottom-aligned copy, and 793 V5 forward preword rows without early text/ink.
  The earlier opaque-aperture dip is fixed. V5 whole-flow status remains FIX for
  the now-coded, not yet rendered-rechecked return issue.
- J06: 14 EN/ES desktop/tablet/breakpoint profiles, all 260 measured checks;
  Q/E framing, photographic proportions and side-copy layout pass.
- J07/J10: requested forward shading, fields, held frames, photographic HD and
  lighting pass in V5's 3,024 actual rendered images. Their complete-flow approval
  remains blocked by the return issue. J10 records eight of nine visual criteria
  passing, not a blanket release pass.
- J09: six V6 EN/ES functional/accessibility contexts, all 50 checks pass. A false
  harness assumption about intrinsic `video.tabIndex` was corrected using actual
  focus and sequential Tab behavior; original results remain preserved. A-reverse
  hero and top reset are outside this judge's exercised scope.
- J01/J08: the corrected raw F36–48 packet and its 12 pairs pass source/anatomy
  and temporal review. Their historical global raw/native passes remain qualified
  by the F37–47 exception until the new full master and actual native delivery are
  checked and rebound. Do not treat sparse raw approval as current global approval.

Three complete nine-context timing matrices were run. The old three-round limit
was reached; the owner's later instruction to continue until success today was
followed transparently. V1–V3 strict failures and raw traces remain available.
J03's final nine-case plan is prepared, not run on the next corrected media.
Normal cases retain their declared thresholds. The deliberately injected F200
outage has a separate recovery contract: no acceleration, reset or early reading,
actual recovery and usable controls. Retain every original delay and duration;
never reset a clock at prebuffer completion or subtract an outage to manufacture
a pass. Native callback delay or a sparse screencast alone does not prove a visible
video freeze. Keep pixel evidence, native counters and capture limits separate.

## Invariants for the next implementation and reviews

A remains 300 frames at 60 Hz and 1× speed, with gates 3/111/207 and the accepted
straight inverse-source camera with 350 ms pickup/arrival ramps. Actual F255 starts
the words; the healthy actual F299 surface holds. The original 1920×1080 source is
at `(960, 0)` in the 2880×3072 support master. B remains 148 frames at 60 Hz,
played at 1.2× on its original 1920×1080 plane. Preserve identical Q/E pose and size.
Mobile reading stays 14 px/safe-area aligned at the bottom; desktop copy starts at
51.7%. Shade belongs to the text layer and is absent before words. Preserve the
biomarker/title/button outro, genuine reverse scrolling, immediate system top jump,
replay and stall recovery. Do not restore rightward runner exit, accelerated gait,
position wiggle, a pasted portrait, or an early black mask.

Keep the previous corrected families intact: F9–60, F113–126, F143–147,
F165–170, F206–214 and F261–299. The current bounded ridge exception lies inside
the first family; it does not authorise broader reconstruction. Preserve every
unaffected pixel and frame, including weak photographic fringes.

Important compositor fixes now in source are A-only `max-width:none`/
`max-height:none`, clearing the original transparent registration aperture before
drawing it over extended padding, and optional exact ROI worker readback. The ROI
benchmark compared all 300 frames with zero RGBA, field-composite or placement
differences. Legacy/default worker behavior remains supported. After media changes,
recompute or prove the bounds and cache dependencies rather than assuming them.

Preserve the unified lower page from `fada0496dd1a206e3d862ca5d6364558661a1da7` and
Alex review v9. Landing reading levels remain Beginner/Advanced; shared dashboard
and signup retain Intermediate. Alex's readings remain 0.8, 0.9, 2.1 and 0.8 mg/L;
the separate dashboard sample dataset remains 2.8, 2.5, 2.7 and 2.1. Preserve all
EN/ES copy, dotted/analog design, actual dashboard, ONS context/denominators,
13-marker kit, quarterly €99 + VAT wording, cancel-anytime terms and accepted Tasso
footage. This is not a request for another landing redesign.

## Verification and release sequence

Use the installed dependencies and Node 24. From the actual repository root:

```bash
git status --short
git remote -v
node --test scripts/test-runner-{camera,focus-frames,reading-clock,scroll-clock,signal-clock,trigger-player,support-frames}.mjs
node node_modules/typescript/bin/tsc --noEmit
npm run build
```

The source packet has passed both independent judges; complete the conditionally
granted immutable master/delivery and create a fresh UI/media receipt. Exact
current QA/helper source copies are now preserved in
[tools-snapshot/](tools-snapshot/README.md), with original hashes and relative
imports in its manifest. They include the fingerprint helper, local static Range
server and safe hidden-stdin Sites Git helper. Absolute Cloud paths and the contact
builder's hardcoded V5 input still need adaptation in another environment. Only
syntax and byte identity were checked by the copy task; no portability or new
browser run is claimed. Preserve the snapshot and adapt a separate working copy.
Timing and actual optical capture must use separate
exclusive slots: stop encodes, scanners, other browsers and pixel capture before
timing. J03's prepared commands and source guards are in `QA/playback/HANDOFF.md`.
Wait for the hydrated trigger/final marker; initial SSR can contain the legacy
layout. Keep all original images/timestamps and qualify isolated capture gaps.
All ten independent scopes must be reconciled on the same final candidate;
unaffected evidence can be reused only with an explicit unchanged-dependency proof.
Do not treat emulated Chromium as physical iPhone/Safari certification.

Publication is still pending. The recorded public baseline is Site version 96:
`https://eva-content-review.jdlagop.chatgpt.site/en` and `/es`. The existing Vercel
redesign is `https://eva-rebranded.vercel.app/en` and `/es`. Reuse Site project
`appgprj_6ae2409926cc819180f1453af398551d` from `.openai/hosting.json`; preserve its
public audience. Do not create a replacement Site or repository.

Recorded GitHub main is `475e1b25225206950d866b9fe38bccb42eb4abd7`; the fresh Site
source fetched at 20:18 UTC was `9395d3c37a388d488e606bd35dc362667225b82a`. These are
snapshots, not permission to overwrite newer work. Inspect remotes and fresh-fetch
both source heads before publication; this checkout has no `origin/main` tracking
ref. Reconcile any new material changes, then join both histories while preserving
the reviewed tree and GitHub's Node 24 configuration. The planned `ours` history
merge is appropriate only after proving the fetched Site delta is the already
reviewed documentation/configuration difference. Never force-push.

Commit/push the exact reviewed source to GitHub main and the Site source. Package
only `.openai/hosting.json` and the matching `dist/client` build, save that exact
pushed Site commit, deploy the returned version ID, and poll nonterminal deployment
IDs rather than duplicating requests. For Vercel, check for an automatic deployment
of that exact SHA first; if a manual build is needed, use the existing
`eva-rebranded` project with Node 24 (its recorded project default is Node 26).
Verify both hosts' EN/ES hydrated UI, current asset hashes/MIME and phone/desktop
flow. Record the deployed UI commit, saved version, native deployment IDs and live
validation separately from any later documentation-only commit.

No commit, push or deployment has been completed in this continuation as of this
draft. Do not infer publication from a new Git HEAD. Customer `evahealth.es`, DNS,
and real account/upload/purchase integration cutover remain on hold. Never persist
tokens, signed URLs or bypass credentials in source, shell arguments or handoffs;
mint short-lived credentials only when needed and use hidden stdin/work-proxy flow.

The review index links byte-identical lightweight verdicts and sparse ridge
packet/addendum metadata preserved under `evidence/`. Raw images, traces and large
caches remain workspace-only; neither the index nor the source snapshot replaces
them. Before moving environments, preserve the final receipts and recovery
location; if required evidence is absent, mark it unavailable instead of claiming
a fresh pass.
