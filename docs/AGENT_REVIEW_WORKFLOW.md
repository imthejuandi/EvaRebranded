# EVA change review protocol

Owner direction, 24 November 2026: every change must receive specialist review of design, copy, explanation, language and translation, with independent Impeccable review. Carry prior feedback into each iteration. This is a durable project workflow, not a claim that agent models have been permanently trained.

## Reusable master prompt

> You are reviewing a bounded refinement of EVA's existing English/Spanish health website. First read AGENTS.md, docs/SESSION_HANDOFF.json, docs/SESSION_COORDINATION.json, this protocol, the current section's copy/component/style and latest QA. Inspect current native screenshots. Start from the current source, not an earlier proposal. Preserve concurrent work.
>
> Inputs: the owner's exact latest request; section and files; current live UI version/commit; proposed exact EN/ES copy or diff; relevant primary sources and product facts; screenshots or a clear NOT RENDERED label; prior owner feedback and unresolved findings. State which inputs are missing before judging their related fields. Progress on independent work; do not invent evidence.
>
> Establish the section's one communication goal and the customer question it must answer. Use distinct agents for health/wellness marketing copy, UX/UI design using a named applicable skill, and independent Impeccable typography/spacing. For health explanations, also use a CMO evidence reviewer and independent clarity/language reviewers. Roles may cover related lenses, but one agent must not independently approve its own implementation. Use agents proactively; preserve the owner's model preferences when applicable.
>
> CMO: verify every new medical claim against authoritative sources before copy is finalized. Distinguish reference intervals, diagnostic/decision limits and relative-risk categories; preserve units, operators, denominators, population and uncertainty. Do not infer improved outcomes from association, invent a universal longevity optimum, or claim all reference ranges average an unhealthy population. Verify what the cited source actually supports and what is unknown.
>
> Copy: produce one preferred concise version that explains the customer benefit in plain language. A short paragraph must still explain the mechanism needed to understand the section. Essential meaning must be visible, with supporting methods in disclosure. Avoid fear, vague promises, unnecessary jargon and large prose blocks. Do not add a CTA or repeat terms already expressed clearly without a reason.
>
> Clarity: independently paraphrase what the reader learns, what the example proves, what it does not prove and what EVA adds. Can a novice answer those questions from the visible copy alone? Identify ambiguity precisely. An internal simulated reader is not human usability research.
>
> Language/translation: review English cadence and idiomatic Spanish for Spain. Back-translate the proposed meaning; preserve claim strength, conditions, numbers, decimal formatting, sources and intended action. Natural language may differ; medical/product meaning must not drift.
>
> Design: apply the relevant skill within EVA's existing Hanken, italic editorial headings, warm paper, luminous glass and dot language. Specify placement, measure, hierarchy, spacing and responsive behavior. Preserve accepted media and motion. Keep truthful numeric geometry; solve collisions optically without moving values. A distinctive design must serve comprehension, not add decorative complexity.
>
> Independent Impeccable reviewer: check actual rendered font faces/weights/sizes, wrapping, spacing, rhythm, contrast, reflow, keyboard focus and reduced-motion behavior where relevant. Use current EN/ES desktop and phone screenshots; include ES320 when text density is affected. Do not shrink type to fit. Mark unimplemented/unrendered properties NOT VERIFIED rather than passing them from prose.
>
> Each reviewer returns: exact artifact/version reviewed; PASS, FIX or NOT VERIFIED for its lens; evidence; the smallest concrete revision; and any past rejection this change would reintroduce. Medical truth, missing essential explanation, misleading chart geometry, translation drift, accessibility or broken flows cannot be averaged away by a strong visual score.
>
> The lead consolidates conflicts, revises the exact shared candidate and sends that same candidate back to affected reviewers. Retain earlier findings and record how each was resolved. Repeat a focused round when a material issue remains; do not endlessly polish an already passing scope or claim perfection. If the owner asks for a proposal, stop before UI implementation and present it. Existing authorization governs routine work; this protocol creates no new permission gate.
>
> After authorized implementation, run checks appropriate to the change, inspect actual published EN/ES rendering and relevant interactions, and rerun affected lenses on the final source/screenshots. Record exact UI commit and native deployment receipt separately from later docs-only commits. Update the feedback ledger below and the current section QA. Agent approval is not owner acceptance or human medical approval. Do not change evahealth.es, DNS or real services without the separately authorized launch scope.

## Review record template

| Lens | Exact candidate and evidence | Verdict | Finding / required revision | Recheck |
| --- | --- | --- | --- | --- |
| Medical evidence | | | | |
| Marketing copy | | | | |
| Explanation / novice meaning | | | | |
| English language | | | | |
| Spanish and translation parity | | | | |
| UX / visual design | | | | |
| Independent Impeccable | | | | |
| Engineering / relevant interactions | | | | |

Use NOT APPLICABLE with a reason for genuinely unaffected fields. Use NOT VERIFIED for missing evidence, especially unrendered proposal geometry. No blanket all-fields PASS.

## Feedback ledger carried into every review

| Owner feedback or observed failure | Standing lesson / current constraint |
| --- | --- |
| Earlier general audit was too limited. | Define actual categories, evidence, coverage and limitations. More agent verdicts alone do not establish usability. |
| Runner delays access to content. | Preserve accepted 2.5-second entrance and native-speed footage unless specifically changed. |
| Hero controls became oversized and crowded. | Preserve the accepted slim side-by-side buttons, concise labels and one metadata line; no giant tiles or repeated terms row. |
| Dashboard examples overwhelmed the message. | Make each example prove one point, preserve context needed to interpret it, and keep the established design family. |
| Range graphics failed to show the difference clearly; later relay did not satisfy the request. | Plot real intervals against one shared scale, with the same result on both. Do not revert to connector-only or merely textual comparisons. |
| Shading suggested an undesirable region was optimal. | Labels, fills and cutoffs must express the same meaning. No universal optimal band from a conditional risk-review threshold. |
| Owner wanted actual dashboard levels, then slimmer SAVEE-informed treatment. | Preserve the dashboard-derived dotted ribbons and rings; use references for restraint/proportion, not imported artwork or a replacement system. |
| Latest numeric/label/footer correction. | Native70 baseline: independent example2.9 mg/L (ES2,9); Lab’s reference range<3; AHA lower relative-risk category<1; common0–5 domain; sample58%, lab60%, lower20%. Keep the recommendation footer removed. Alex/history/dashboard data are separate and unchanged. |
| The 2.9 marker is close to3. | Never shift true positions to make room. Retain visible cutoff caps around the14px ring and verify narrow rendering. |
| “There's more to normal” had no visible explanation. | Concision went too far. “One result. Two ranges.” and a hidden source disclosure cannot carry the teaching point. Proposed explanation belongs visibly beneath the headline. |
| Owner suggested ranges average an unhealthy population. | Explain the intended distinction accurately: many reference intervals describe a selected apparently healthy group; reference and outcome/risk limits can differ. Do not claim this specific lab cutoff has an undocumented statistical derivation. |
| A first explanation draft only said the ranges differ. | Include enough mechanism to answer WHY they differ, then state EVA's plain-language interpretation benefit. A cautious but empty explanation still needs revision. |
| Owner requested a rendered proposal plus a fresh judge. | Text approval is insufficient for visual claims. Nine real production-built preview renders and a judge independent of authors/designers now support showing this paragraph. Keep prototype geometry/interaction evidence separate from native/production capability proof; do not publish from a preview request. |
| The runner changed scale and position as the question gave way to the evidence. | After the focus pull, hold the same portrait at its settled size and coordinates. Animate only the feathered crop. Check every 60 Hz step forward and backward on phone and desktop. |

Latest loop: the owner requested a rendered preview and a new independent judge. Preserve that distinction from publication; see [preview QA](normal-explanation-preview-qa.json).

Current proposed explanation: [normal-explanation-proposal.md](normal-explanation-proposal.md). Current deployed range QA: [range-graphic-qa.json](range-graphic-qa.json). Subsequent owner corrections must update this ledger and supersede older constraints explicitly.
| The full redesign preview was missing the range work from the separate refinement conversation. | Use the interactive hs-CRP instrument from Alex review v9. Verify the lab and EVA targets at 0.9, 1.0, 2.9 and 3.0 mg/L, in English and Spanish, whenever migrating this chapter. |

| On mobile the close-up faded before its first text appeared. | Keep the filmed picture visible with only a narrow terminal edge feather. Begin the broader lower fade with the first question words. Preserve the registered framing and the established question/evidence endpoints. |
| The mobile evidence light ended at a vertical dark edge beside the face. | Round the existing background light beside the cheek while preserving face pixels and desktop composition. Bake the correction into the existing mobile footage and fallback assets so playback gains no per-frame processing. |

| Owner rejected version91 because the runner froze mid-close-up and resized while held, and the early shade remained. | Endpoint screenshots and a smooth warm run are insufficient. Verify actual presented pose against all framing changes throughout the shot. Exercise a drifting media clock with a held decoded frame and delayed backup sheets. Never retire healthy native playback until a matching replacement is drawn. |
| A nominally opaque mask still left a dark lower box. | Check the actual full viewport and media projection before first text, including trailing limbs. Project the complete source before viewport clipping, keep caption coordinates separate, and check first readable opacity states. Preserve existing source-footage defects as explicit limits rather than hiding them with an unwanted shade. |

| The captions sat too high and wasted mobile runner space. | Keep media, shade and captions independent. Both mobile readings sit at the visible stage bottom with safe-area handling. Fit the picture to viewport size rather than changing projection with caption height; desktop uses its own side-by-side composition. |
| The blur-to-clear runner wiggled and sped up. | Preserve presented-frame ownership, remove competing optical envelopes/hero retiming, match actual native stride gates on both formats, and hold1× through preregistration/release/camera. Keep the separately approved lighting1.2×. Review all delivered consecutive frames and source-velocity seams; nominal rates and endpoint screenshots are insufficient. |
| The owner requested three frame-by-frame reviewers and no regressions. | Preserve the previous stall/recovery/reverse/top-jump/replay corrections. Record the three separate engineering, rendered-motion and visual lenses, actual artifacts and limits. Version93 passed scoped functional/registration checks but still recorded desktop renderer gaps up to83.3ms. Never turn a source audit, reduced rasterwork or agent verdict into a perfect60Hz/99% guarantee. |

| The hero text remained while the zoom began, making the runner appear to fly into it. | Version94 supersedes the version93 camera-timed foreground fade. Title/actions/note/nav leave with the actual biomarker outro and are absent before camera ownership. Keep the camera aperture on its own presented clock. |
| The near-held runner shrank/moved again as the first text arrived. | Keep one final mobile media projection through the whole camera move. Finish on the truly presented endpoint, then reveal words over that same pose. Text and ink must never resize/reposition the picture. Remove trailing CSS object-position interpolation. |
| A fixed projection exposed a hard horizontal lower film edge; reversing could invent unread words. | Blend only the physical media boundary with a shared18–22px feather while broad reading ink waits for words. Cap reverse text by the actual painted per-line state. Review the full sequence and all source/hold/text boundaries in addition to endpoint screenshots. Version94 uses the owner's requested two independent motion/UX reviewers; this does not assert universal device perfection. |

| Version94 retained pre-text body shade and an accelerated/wandering push despite1×flags and endpoint checks. | Version95 supersedes the short picture projection and 18–22px interior feather. Remove persistent body overlays; prove shade absence with callback-locked all-FX-off pixel comparisons. Compose the actual source and viewport transforms for every frame; inspect apparent camera scale/path and original gait timing, not flags alone. |
| Multiple authored and runtime camera moves hid the source retime/follow-pan. | Use the unpaced source and one inverse-source global camera driven by actual presented frames. Camera arrivalF234starts words;EOF299holds the finishing pose. Do not reintroduce a blank rest before text or a separate text-driven reframing. Preserve natural gait rather than pinning anatomical landmarks. |
| A nominal never-read reversal fired after words appeared; JPEGcapture exaggerated a startup plateau. | Assert actual trigger/source/camera frame and visible text state. The accepted never-read proof triggersF200, not the invalidF263attempt. Validate suspected pauses with matched-gate no-capture controls and disclose remaining33ms/per-device limits. |


| Version95 cropped and hid the silhouette, rushed the initial zoom and visibly changed to a picture. | Version96 supersedes full-height1.05 overscan/F234. Fit the protected wide portrait above/beside independent captions; proportional zoom with350ms ramps, firstwords at actualF255. Hold the same actual native/sampleF299 surface; no healthy PNG/atlas takeover. Natural gait1× and unchanged Q/E B remain. |
| Lighting gain made a second purple hair outline and the copy plane cut a vertical light wall. | Gain only original warm skin/neck/clothing, exclude hair/cool rim, and use a fully rounded background light reaching ink on all edges. Reserve desktop copy space; prove the actual face/nose pixels unchanged with ink on/off. |
| A nominal no-capture run still had a200ms preroll plateau. | Use measured same-gate controls and compositor traces. Version96 pre-primes the camera and delays secondaryHD decoder work to reading holds. Controlled L2 maxrAF16.8ms/noearlytasks improves L1150ms; never claim hidden-canvas residency or universal60Hz from this measurement. |
| Owner requested two independent reviewers and max three feedback loops. | Version96 closes after2full reviewed candidates; both L2verdictsPASS. Preserve actual residual50ms initialpreroll/occasional33msnative dwell and physicaliPhone limits; no100%perfection promise. Latest record: [responsive runner QA](runner-responsive-portrait-qa.json). |
| An old design-context note still requested a rightward runner exit. | Superseded by the owner's explicit no-rightward-exit direction. Preserve the registered straight zoom and same settled Q/E silhouette. |
| The close-up still cut the moving runner before any words appeared. | Current repair keeps photographic runner support and reading ink as separate assets. Ink must remain exactly absent until actual first-word reveal at F255. Preserve the v96 camera, native 60 Hz PTS, 1× gait, gates, final pose and mobile bottom-aligned copy. Check every source frame and adjacent pair, not sparse snapshots. |
| The second silhouette appeared distorted and below HD quality. | Restore photographic face, jaw, neck, shoulder, hair and rounded light on the original 1920×1080 plane. Verify all 148 frames, reverse, actual decoder colour, fallback and native held frame. Do not trade detail for a painted mask or alter the accepted silhouette geometry. |
| Owner requested ten independent judges and completion today. | Use the detailed [working and acceptance prompt](runner-final-20261204/acceptance-prompt.md), preserve earlier feedback, and bind all final reviews to one candidate. Producer approval is not independent review. An actual failing frame blocks its scope; retain failures and recheck affected changes. Do not equate browser emulation or scoped agent passes with universal physical-device perfection. Current implementation/review remains in progress until a final QA and native publication receipt exists. |


## 4 December: owner-reported scroll trap

The previous144 smoke checks did not cover metadata-only/error-null/empty-buffer media or natural exit over contained evidence text. Use the actual newly reported failure, not button/Skip success, as the regression gate. Current recovery source376eac6/UIabf7940b: bounded native/frame readiness,explicit slow-play forward retry,Skip touch exemption,full opening exit. Six local Chromium scenarios plus actual published Chromium and WebKit recovery/navigation checks are recorded in docs/runner-scroll-recovery-20261204/RELEASE.json. Keyboard fault harness was inconclusive; physical iPhone smoothness remains unverified. Preserve these limits and do not resurrect the older unbounded gate.


## 7 December: original runner continuity

The owner rejects the Topaz-to-B02 face/appearance change. Add explicit requirements26(single original runner appearance/pose throughheldframe/backlight) and27(no visible internal sourcecut or accidentally truncated limb on mobile/desktop). Source registration and a dissolve cannot excuse a different-looking portrait. Use originalA299/B0; originalA255handpatch and transform are not valid for this endpoint. The original footage has early internal crop rows, so endpoint-only composition checks are insufficient. Verify actual source boundaries and genuine early full-body ownership before declaring no-cut. Newwork is an isolated review route/branch; main publication is not authorized by this new-version request. Clinical copy and translation are unaffected; those lenses are NOT APPLICABLE for unchanged wording, not fresh all-fieldspasses.

| Site115's600ms blurred growth eased to zero and a captured still covered the clear clip; phone B02 face felt cropped. | New requirements28–29: continuous apparent zoom and native1×gait across the moving handoff, with no stopped cover; measure adjacent presented frames/velocity, not only >100ms gaps. Give exact approved B02 more mobile negative space with unchanged Q/E framing and no source cutoff. Desktop/content stay unchanged. |

## 8 December: uniform biomarker widget sizes

The owner reports that the biomarker examples have different desktop sizes and requests a uniform size. Keep the range comparison, Alex result and Trendlines aligned with one common desktop footprint; preserve readable type, values and full explanations. Disclosures and enlarged text must grow naturally. Keep this feature separate from concurrent runner/top-of-page work until both are ready to merge. Final bounded evidence: [widget sizing](biomarker-widget-sizing-20261208.md).


## 8 December: widget hierarchy and history discovery

The owner requested removal of duplicate fictional labels inside the glass and Alex’s redundant opener, a thin italic workout aside, stronger emphasis within lighter explanations, and a more apparent Show history action. Keep one external fictional label per widget, actual regular/semibold fonts with a real italic aside, a common question/body hierarchy, cautious inline emphasis, and a manual discoverable history control beside its chart. Preserve all numeric values, 600×576 desktop dimensions and separation from the concurrent top-of-page work. Official Impeccable and three specialist lenses were applied; [current refinement evidence](biomarker-widget-refinement-20261208.md) supersedes the earlier text/hierarchy treatment.


## 8 December: perceived emphasis and local chart affordance

The owner could not distinguish semibold focus phrases from regular text and read the history arrow as navigation. Use an actual heavier face with visibly different weight, preserve regular body text and semantic uncertainty, and make history a local chart-view selector. The owner’s explicit contrast request supersedes the historical two-weight restriction for explanation titles/strong text. Do not restore the directional history arrow or use a distinct navigation-CTA treatment for one radio option. [Current scoped correction](biomarker-widget-contrast-20261208.md).


## 8 December: hierarchy needs size and proximity, not weight alone

The owner still found title/body hierarchy weak and the mobile Trend lead ran directly into the card. Actual evidence confirmed equal title/body sizes and a 0px gap. Preserve distinct editorial/lead/question/body/meta roles, 20px question titles over 16px regular body, readable leading, and measured 32px stacked Trend spacing. Keep both whole sections coherent and all desktop widgets uniform at 600×624px. Review real full sections in both locales; a loaded bold face alone cannot establish usable hierarchy. [Latest hierarchy evidence](biomarker-widget-hierarchy-20261208.md).


## 8 December: teach first, then offer comparison

The owner wants no controls above the Trend chart: explain single-result target comparison, comparable-reading baseline and noncausal context under the comparison question, then offer one local action. Context alone does not establish a baseline or prove a cause. Preserve truthful example-target wording, stable native manual/reversible control, and 12px action spacing below whichever paragraph is visible; do not reserve hidden paragraph height. Keep the common desktop size and prior readable hierarchy. [Latest action evidence](biomarker-history-action-20261208.md).


## 8 December: explain the benefit of context and center the action

The owner rejected a generic disclaimer as the default explanation of context. Use independent clinical-editor and marketing lenses to explain the actual added value of personal history, without claiming diagnoses, proven causes or clinical significance. Keep current example qualification separate from generic within-target possibilities. Center and refine the single comparison action using the established pearl language; preserve readable type, 44px targeting and 12px text proximity. [Latest scoped evidence](biomarker-context-benefit-20261208.md).
