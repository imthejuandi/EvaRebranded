# Owner-uploaded Topaz runner: final acceptance checklist

The owner-selected 2160×2880 Topaz master is preserved unchanged: SHA256 `9c3e3d825d132f8bd135a423e5b9e1f383aaee0c0699885fcd4f2c23d60afd06`. No additional generation/upscale credits were used. The exact checked UI `ec96cb44f01e2e58d73546637bfa795ccae534b8` is live on [Vercel main](https://eva-rebranded.vercel.app/en) and the [public review Site 111](https://eva-content-review.jdlagop.chatgpt.site/en). Final live checks pass 64/64 across four phone/desktop profiles, with full native video through the held pose. See [the release record](runner-owner-topaz-20261207.json).

All three permitted implementation review rounds were used. Round 1 found an obsolete torso fade, a stale entry repaint and abrupt backlight promotion. Round 2 corrected those, then live phone checks exposed a permanent low-resolution downgrade after a brief decoder callback gap. Round 3 gives only this Topaz source 400 ms of native grace; legacy callers keep 100 ms. Actual presented frames still own the camera, and explicit errors recover immediately. There are no remaining confirmed implementation defects within the completed checks.

The matching startup bridge uses lower-resolution frames while the full body remains small. Native HD owns before 1.25× opening magnification and 15% lens travel, then stays through the close-up and held endpoint. Four ordinary EN/ES phone/desktop runs claimed native at frames 9/32/13/17 and never returned to the bank. An invented 24-frame QA threshold was corrected transparently; its original failure is archived. Native 24 fps poses repeat on 60 Hz delivery; no new motion poses were generated.

Ten independent review roles covered source anatomy, registration, cadence, code/projection, actual frames, responsive design, controls, recovery, regression and overall acceptance. Source 121 frames/120 pairs, delivery 300 forward + 300 reverse frames,600 camera samples and 905 actual presented frames/903 pairs were checked. Browser captures ran at 37.48 fps phone/23.24 fps desktop. These bounded software Chromium checks do not certify physical iPhone/Safari performance or always-HD failed-decoder recovery.

| # | Requirement | Verdict | Evidence |
| --- | --- | --- | --- |
| 1 | Same runner; no rightward exit | PASS / IDENTITY | Exact owner upload and original hero retained; rejected generation excluded. |
| 2 | Approved backlight after Skip or failure | PASS | EN/ES phone/desktop Skip, calm and recovery retain original centred dark B02. |
| 3 | Natural anatomy and photographic detail | PASS within scope | 121 source frames/120pairs;905native browser frames. No local warp, synthetic arm or old fist patch. |
| 4 | Rounded lilac backlight and attached hair | PASS / IDENTITY | Original B02 assets unchanged; actual backlight/halo inspected. |
| 5 | Consistent near-black field | PASS | Canonical RGB9/14/15; all actual transition frames checked for rectangles and overlaps. |
| 6 | No moving-body cutoff before words | PASS | 178 R3 preword captures have zero reading ink. Mobile shade follows actual words. |
| 7 | Biomarkers retract at entrance speed | IDENTITY / PASS | Original signal renderer and clock unchanged; true return inspected. |
| 8 | Hero furniture exits before zoom | IDENTITY / PASS | Original outro sequence unchanged; actual entry frames reviewed. |
| 9 | Registered blur-to-clear stride and position | PASS | Measured entry registration plus actual consecutive startup frames; no new positional jump. |
| 10 | Normal 1× running cadence | PASS | Native media/wall ratios approximately1.0; no catchup speed or wall-time debt added. |
| 11 | One straight smooth camera | PASS | 600projection samples; original350 ms ramps and clamped endpoint unchanged. |
| 12 | Coherent contracting trail and limbs | PASS | All source/bank mappings and 905 actual browser frames; no reconstructed anatomy. |
| 13 | Actual-video endpoint; no unrelated still flash | PASS | All4ordinary profiles reach nativeheld299, video time>=4.9733s; zero later bank reversion. |
| 14 | Same Q/E runner position and scale | PASS | Identical Q/E projection, actual video hold and approved B0–18 lighting handoff. |
| 15 | Independent responsive runner and bottom copy | PASS within17 profiles | 213responsive assertions, enlarged text and1179×2532 DPR3 canvas;14 px mobile clearance. |
| 16 | Desktop side copy without mobile shading | PASS / IDENTITY | Accepted 51.7% side-copy geometry; no added evidence shade. |
| 17 | Natural scroll into the next section | PASS | Trusted touch/wheel flows exit the entire opening without teleport or input trap. |
| 18 | Bounded loading and failure recovery | PASS | 106recovery/static/calm assertions plus31 player tests including persistent stall and immediate error. |
| 19 | True reverse to the moving blurred hero | PASS | Fresh actual native reverse, advancing hero time and tracked signals; mirroredstartupgate allowed. |
| 20 | Immediate system top and working replay | PASS | Mid-zoom top reset and subsequent replay pass; no forced reverse stop. |
| 21 | Usable Next/Back/Skip/focus/keyboard | PASS | 72 R3 controls assertions; existing touch-drift, keyboard and focus recovery checks retained. |
| 22 | Calm/reduced/Skip meaning and citations | PASS | 18 cases/106 assertions retain the same dark B02 and readable explanations. |
| 23 | Preserve EN/ES facts and calls to action | IDENTITY / PASS | No copy change; all 389 protected files match. |
| 24 | Preserve all accepted lower sections | IDENTITY / PASS | 389 protected files and176 old runner assets unchanged; narrative, kit and 500 ms reveal checks pass. |
| 25 | Publish exact checked version on both hosts | PASS | Exact UI `ec96cb4` is READY on Vercel and succeeded as public Site 111. All 4 live profiles pass 64/64 assertions, native through 299 with no later bank downgrade. |

The exact current runtime, source/media hashes, report identities and publication receipts are recorded in [the release JSON](runner-owner-topaz-20261207.json). The original master and all historical footage remain preserved. Customer-domain, DNS, real-account and payment migration remain on hold.
