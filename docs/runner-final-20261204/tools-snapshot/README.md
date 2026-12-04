# Preserved QA source and safe helpers

These are byte-identical copies of the workspace tools at the time recorded in
[SNAPSHOT_MANIFEST.json](SNAPSHOT_MANIFEST.json). Their relative directories are
preserved, including the optical/mobile/desktop probes' imports of the playback
probe. No app, media, test behavior or credential value was changed or copied.

This is a **source snapshot, not portability certification**. The current final
playback probe and minimal installer match the hashes bound by the four final
controls on unchanged UI7. The final nine-context report and sealed J03 verdict
record the actual result: requested fixes and observed normal paths are supported,
while strict global timing remains FIX. Other source revisions must be bound to
their own run receipts; copying does not turn historical runs into fresh runs.
Previous differing snapshots are retained under `evidence/history/`.

The copy task performed Node syntax checks, Python AST parsing, JSON parsing and
byte/SHA-256 comparisons only. It did not import/run these programs, launch a
browser, exercise a deployment, or prove that they run from this new location.

## Included source

| Directory | Purpose |
| --- | --- |
| `QA/playback/` | Timing probe/analyzer, separate optical capture, contact builder, plans and historical report sealers |
| `QA/mobile-layout/` | Seven-profile composition probe and the width-constraint diagnostic |
| `QA/desktop-layout/` | Desktop/tablet/breakpoint probe and geometry analyzer |
| `QA/controls-accessibility/` | Functional/accessibility probe and source checks |
| `tools/` | UI fingerprinting, local static Range server and scoped hidden-stdin Sites Git helper |

No raw traces, logs, 3,024-image collection, large caches, dependency trees, model
weights or token-bearing tool responses are included. The plans and handoffs are
historical snapshots and may describe pending work; they are not release approval.

## Environment dependencies requiring adaptation

The JavaScript probes use the Cloud-specific Playwright import
`/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright`
and Chromium executable `/usr/bin/chromium`. Most also hardcode
`/workspace/eva-runner-final` or `/workspace/eva-runner-final/site`. Changing an
output/origin environment variable does **not** override every hardcoded source
root. The frozen receipt's own `site` path must match the environment being tested.

`build-optical-contacts.py` hardcodes the V5 optical input directory; adapt a
working copy before using it for another collection. It requires Pillow and uses
a system DejaVu font path for evidence labels. The historical `seal-v1.py`,
`seal-v2.py` and `seal-v3.py` derive the respective old reports and have historical
paths; do not rerun them blindly against closed evidence. The desktop analyzer
takes its result directory as its first positional argument. The controls source
check requires the baseline Git object `d8a93cc...`; a shallow clone may need to
fetch that history first.

Use Node 24, Python 3 and the dependencies required by the copied program. The
manifest enumerates every detected absolute environment path and relative require.
Check the active Cloud runtime/browser instructions and installed capabilities in
the next environment instead of assuming this environment's approvals or paths.

Preserve this snapshot. If adaptation is necessary, create a separate working copy,
record the patch and new hashes, and run it against a fresh coherent receipt. Do
not edit the preserved bytes and continue to call them the original tested source.

## Slot guards and inputs

The `GO` flags below coordinate exclusive test slots. They do not create a new
conversational permission requirement or authorise an unrelated action. Use them
only after the responsible coordinator has frozen the candidate and confirmed the
required slot is free. Timing must not overlap image capture, encodes, scanners,
other browsers or large image processing. Use new output directories; preserve all
old failures, clocks, images and qualifications.

| Program | Inputs and coordination flags |
| --- | --- |
| Playback probe | `EVA_PLAYBACK_GO`, `EVA_PLAYBACK_RECEIPT`, `EVA_PLAYBACK_ORIGIN`, `EVA_PLAYBACK_OUT`, optional `EVA_PLAYBACK_CASES` |
| Playback analyzer | `EVA_PLAYBACK_OUT` |
| Optical capture | `EVA_OPTICAL_GO`, `EVA_PLAYBACK_RECEIPT`, `EVA_PLAYBACK_ORIGIN`, `EVA_OPTICAL_OUT` |
| Mobile layout | `EVA_MOBILE_LAYOUT_GO`, `EVA_PLAYBACK_RECEIPT`, `EVA_PLAYBACK_ORIGIN`, `EVA_MOBILE_LAYOUT_OUT`, optional `EVA_MOBILE_LAYOUT_CASES` |
| Desktop layout | `EVA_DESKTOP_LAYOUT_GO`, `EVA_PLAYBACK_RECEIPT`, `EVA_PLAYBACK_ORIGIN`, `EVA_DESKTOP_LAYOUT_OUT`, optional `EVA_DESKTOP_LAYOUT_CASES` |
| Controls | `EVA_J09_GO`, `EVA_PLAYBACK_RECEIPT`, `EVA_J09_ORIGIN`, `EVA_J09_OUT`, optional `EVA_J09_CASES` |

The fingerprint helper takes `--site`, `--out` and `--a-manifest`. It refuses an
existing receipt and fingerprints the source/media, excluding documentation,
AGENTS.md and README.md. It does not judge anatomy, motion, clinical accuracy or
release permission. Supply the actual approved encoding manifest, not an older
manifest whose optical gate was subsequently reopened.

The static QA server takes `--root` and optional `--port` (default 4318); it is a
local Range/extensionless-route testing helper, not the production hosting path.
The Sites Git helper receives its scoped credential/action JSON through hidden
stdin and validates the checkout's project identity. It handles a runtime token
as a variable, never a stored literal. Obtain fresh credentials from the native
tool, honour the returned authentication mode, and never write credential values
into this snapshot, logs, shell arguments or handoffs.

Nine bounded reviewer scopes pass on UI7; J03 sealed qualified support with strict
global timing FIX. No universal ten-judge or physical-device guarantee is claimed.
Syntax, copying, publication and a new Git commit cannot erase those limitations.
