BLOCKED — current controller b228ddd8b5e4ce31cdb4285931aa0beb63d82328da39bc9e88eb7e46fb4a68b7. Actual HTTP browser execution, no fixture/request interception.

Real failure: WebKit ES1440×900/250ms completes initial forward hold, native lighting and reverse Q, then fails forward rewarm with media error4 (empty message, time0/readyState0). Relight is blocked. A successful routed or HTTP case does not erase this failure; interception alone does not explain all errors.

Observed bounded pass: WebKit ES1280×800/700ms completes native reverse, relight, reverse Q/hero and second entry. From inside evidence at its bottom, actual wheel chains pageY0→300→899 with computed overscroll:auto. Upward document wheel returns to evidence/Y0. A fresh1px down packet releases evidence to exit/Y1. This is accepted natural evidence reentry. The script wrongly expected automatic hero/Q and timed out; classify that timeout as a harness oracle error, not a product failure. Deliberate reverse from naturally re-entered evidence was not exercised.

No framing drift observed during owned held/light segments; scrolling after explicit document release is separate. Native24fps/browser callback gaps and physical Mac Safari remain limits. Raw source crop independently blocks publication. No product edits, rebuilds or publication were performed. Do not continue polishing this rejected source.

Machine-readable classification: BOUNDED-RESULTS.json. Original RESULTS.json, traces, screenshots and original failure histories remain unchanged. No further cases run.
