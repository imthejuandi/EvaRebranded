# J03 prepared harness handoff — no browser run

J03 is idle pending a coherent frozen candidate, production build, immutable receipt and root's explicit exclusive timing slot. The representative A proof remains gated. Nothing in this folder is new candidate acceptance.

Prepared files:

- `declared-plan.json`: nine serial timing contexts and guards, including ordinary/primed native mobile and desktop, cold 8 Mbps/100 ms/cache-disabled first use, forced B bank, full A fallback on both devices, and explicit F200 decoder stall with reverse/replay.
- `probe.cjs`: actual-site timing collector. Records trusted gesture/click origins, both rAF and `performance.now()` snapshot times, A/B source and media clocks, native and hero buffered ranges/durations, exact bank-fetch-call context, source indices, words/ink, first-Q readiness, requests, worker delivery and long tasks. It never waits for B `isReady` before an ordinary Q click, and never resets the latency clock after loading. No pixel capture or geometry snapshots in timed cases; the input locator may inspect its target geometry.
- `analyze.py`: independent source-index, waiting/clock, typography, A/B duration/rate, startup, reset and loading analysis. Camera frame groups span source switches and close at the next actual change; nominal rAF and actual sample clocks remain separate. Induced fault holds stay visible. Historical R3 failure is preserved as history, never treated as new PASS.
- `capture-optical.cjs`: separate compositor sequence collection, never simultaneous with timed testing. EN mobile 393 × 844 and desktop 1440 × 900. Captures every delivered JPEG94 screencast frame plus PNG holds and source-linked timestamps through hero/A/Q/B/evidence/B-reverse/Q/A-reverse/hero. Computes moving-phase coverage; static hold PNGs are not assigned an artificial FPS.

All three JavaScript files pass `node --check`; the analyzer passes Python compilation. No candidate browser, server, media generation or optical capture has run. No app source was edited by J03. No command sessions remain.

When root reactivates J03, use a new immutable output directory per actual candidate review. Example commands (only after the corresponding exclusive grants):

```sh
EVA_PLAYBACK_GO=1 EVA_PLAYBACK_ORIGIN=http://127.0.0.1:4318 EVA_PLAYBACK_RECEIPT=/absolute/frozen-receipt.json EVA_PLAYBACK_OUT=/workspace/eva-runner-final/QA/playback/run-01 node /workspace/eva-runner-final/QA/playback/probe.cjs
EVA_PLAYBACK_OUT=/workspace/eva-runner-final/QA/playback/run-01 python /workspace/eva-runner-final/QA/playback/analyze.py
```

After timing browsers close, obtain a separate optical slot before:

```sh
EVA_OPTICAL_GO=1 EVA_PLAYBACK_ORIGIN=http://127.0.0.1:4318 EVA_PLAYBACK_RECEIPT=/absolute/frozen-receipt.json EVA_OPTICAL_OUT=/workspace/eva-runner-final/QA/playback/optical-run-01 node /workspace/eva-runner-final/QA/playback/capture-optical.cjs
```

The timing harness hashes ten relevant source files before/after, retains the supplied receipt hash and refuses completed case overwrites. Receipt-schema-specific asset assertions should be added or cross-checked against the actual frozen receipt on reactivation; the final receipt does not yet exist. If root changes path names, confirm the native A/B CDP blocking patterns before launch.

Root's latest safe-delivery policy: idle-hero bank prefetch requires BOTH hero and A fully buffered; moving A requires A fully buffered; Q always permits it. Warming alone must not fetch, and native B prime remains only at Q. The collector records an exact fetch-call snapshot of both buffers to support that audit. Immediate cold Q latency remains counted even if no secondary source is ready.

J05 will reuse the optical exports and add compact/tall EN/ES endpoint checks. Root coordinates the remaining independent judges. Timing metadata cannot certify optical pixels, physical iPhone behavior, universal perfection or ten-judge acceptance.

## Latest state after final V5 optical collection

Completed immutable timing runs: `run-ui-v1`, `run-ui-v2`, `run-ui-v3`; each has a qualified `final-verdict.json` and `.md`. Their strict failures remain preserved. V3 includes disclosed cold post-outro readiness delay and `snapshot-cost-correlations.json`; no timing browser has run after V3.

Final V5 optical collection is complete and all browsers are closed. `optical-ui-v5/summary.json` covers native phone393×844, native desktop1440×900 and forced-Aphone. All3,024original delivered images remain unchanged and checksummed in `optical-ui-v5/contacts/manifest.json`; ordered actual~10fps sheets and every-retained gate sheets are indexed there. Forced-A exact lossless F60/F150/F240/F299 canvases and ink/field/pose metadata are under `contacts/mobile-forced-A/lossless-checkpoints/`. Actual capture gaps are preserved; these instrumented captures do not supply timing acceptance.

Literal optical review identified a stale return overlay despite native hero playback continuing. `optical-ui-v5/return-overlay-finding.json` records that product defect. Root applied atomic `--arc-show:0`/painted-cut release in V6, but a newly confirmed bounded source-authority shoe ridge defect requires a further approved media delivery. Therefore intermediate V6 optical/timing are deliberately deferred. Wait for the final approved media receipt/build and separate root grants before any browser.

Current collectors include14relevant source guards (support bounds plus whole-file hook), worker public/dist and20media assets. Native rVFC collection now also records cumulative presentedFrames, expectedDisplayTime, actual callback time and total/dropped/corrupted frame quality counters. `final-timing-plan.json` retains exact nine serial cases and a separately declared minimal-control contingency; no automatic repeat or control run is authorized. The analyzer adds the literal stale-return-overlay guard and a declared F200outage contract while retaining all raw timing metrics and normal-case thresholds. These newer analysis/counter additions have not run in a final timing matrix yet.
