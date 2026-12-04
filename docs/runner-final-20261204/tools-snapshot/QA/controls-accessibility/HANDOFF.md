# J09 controls and accessibility review

Prepared independent six-context review. No browser has run against the final candidate yet.

The probe uses normal `/en` and `/es` routes. Normal-motion contexts wait for the hydrated trigger element with `data-runner-refinement="final-20261204"`, avoiding the initial legacy SSR element. Static modes wait for the actual calm/static reading. Network mutations are blocked, and no file, account or payment interaction is attempted.

Before a run it verifies the relevant application hashes against the supplied frozen receipt and all 20 delivered asset hashes in both `public` and `dist/client`. It records the frozen UI hash and checks that relevant source files remain unchanged after all serial contexts close. Existing completed output cannot be overwritten.

Declared contexts and acceptance criteria are in `declared-plan.json`: EN/ES keyboard controls, skip during approach, mobile/desktop reduced motion and forced colors. These are control/layout checks, not timing or physical-device performance claims.

Only after root grants an exclusive browser slot and supplies the current immutable candidate receipt:

```sh
EVA_J09_GO=1 EVA_J09_ORIGIN=http://127.0.0.1:4318 EVA_PLAYBACK_RECEIPT=/absolute/frozen-ui.json EVA_J09_OUT=/absolute/new-output-directory node /workspace/eva-runner-final/QA/controls-accessibility/probe.cjs
```

`node --check probe.cjs` passes. Actual rendering, focus, static-mode behavior and source-link accessibility remain **NOT VERIFIED** until execution. J03 provides independent shared evidence for reverse, replay, top jump and stall recovery; those timing cases are not duplicated here.
