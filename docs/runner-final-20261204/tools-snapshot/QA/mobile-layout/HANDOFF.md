# J05 mobile composition review

Prepared runner: `probe.cjs`. All browser execution requires an explicit root slot and a coherent frozen UI receipt. No browser has run in this resumed agent.

Use `EVA_MOBILE_LAYOUT_GO=1 EVA_PLAYBACK_RECEIPT=<receipt> EVA_PLAYBACK_ORIGIN=http://127.0.0.1:4318 EVA_MOBILE_LAYOUT_OUT=<fresh-directory> node probe.cjs`. Cases can be bounded with `EVA_MOBILE_LAYOUT_CASES`.

The runner now waits for the actual hydrated trigger marker and never latches an SSR legacy arc; routes are normal `/en` and `/es`. Seven serial mobile contexts, including one whole-flow optical recording, are declared in `declared-plan.json`. Playwright/system Chromium are already installed. No dependency or app changes are required.

Read screenshots and actual video frames after collection; do not convert successful automation alone into a visual PASS. Close every owned context/browser. Distinguish emulated DPR1 evidence from physical iPhone/Safari testing.
