# Runner 4K portrait asset

Saved asset: `public/art/runner-scroll/original-fullbody-upscale-20261207/fullbody-4k-master.mp4`.

- 2880 × 3840 pixels: 4K portrait long edge, preserving the original 3:4 frame without cropping, padding or stretching.
- Original 121 frames at 24 fps, 5.041667 seconds, silent. Original motion and timing remain intact.
- Upscaled directly from the earlier clear full-body source; no new video generation, pose alteration, missing-limb creation or credits.
- FSRCNN ×4 at85% plus15% Lanczos, uniformly resampled to the final size. Original source and prior exports remain unchanged.
- H.264 High Level6.0 is a production master because this preserved 3:4 frame exceeds the frame area allowed byLevel5.2. BT.709 limited-range metadata, square pixels and faststart are explicit. Existing browser playback continues using the smaller compatible review file.
- The 4K label describes the output raster. The source's floor and limited captured facial detail remain. This is not a new native4K capture or an approved landing replacement.

The paired `fullbody-4k-poster.jpg` and `fullbody-4k-manifest.json` record the source and output hashes, method and validation. Every frame decodes and retains the original timestamps/durations. The encoded file plays to completion in software Chromium. Fine-edge LK differences are recorded separately from uniform pose/framing preservation; do not claim identical interpolated edge pixels or physical Safari verification.

QA: `/workspace/eva-runner-final/QA/runner-4k-asset-20261207/`. The current landing and public review are not redeployed for this asset-only request. The additional master is unreferenced by the player; a future Sites package must account for its256MiB archive limit rather than silently bundling this larger asset.

## Playback and download repair

The original handoff linked a workspace file path. The asset now has verified public HTTPS links, recorded in `fullbody-4k-access.json`. Use the hosted1080×1440 HighLevel4.0 preview for browser playback; download the ZIP for the unchanged2880×3840 master. Both have121frames at24fps. All three hosted file hashes match, the ZIP extracts the exact master, and the hosted preview plays to completion in software Chromium. Physical Safari remains untested. No video generation or landing change was made.
