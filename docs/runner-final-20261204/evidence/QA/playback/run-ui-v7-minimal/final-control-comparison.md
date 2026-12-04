# Approved four-control comparison

The two requested visual fixes and normal native playback are supported for delivery on the unchanged reviewed UI7. **Strict global timing remains FIX**; this is not a universal 100% timing pass. Final shading/HD pixel authority is covered by the independent source and optical judges.

The full nine-case run passed normal phone, primed phone, desktop, cold phone, and phone forced-A fallback. Four stress contexts retained strict warnings. The approved four minimal controls were then executed once, with the same input origins, thresholds, source and assets. All browsers are closed and the application is unchanged.

| Minimal control | Result | Retained warning |
|---|---|---|
| Desktop forced A | FIX | A 5616.6 ms; source hold 166.7/180.9 ms nominal/actual |
| Desktop forced B | FIX | Native A gap 116.7/112.1 ms |
| Phone forced B | PASS | None under declared guards |
| Phone injected A outage | Qualified FIX | Outage recovery and replay PASS; reverse gap 133.4/124.7 ms |

All eight B forward/reverse transports passed startup, dwell and cadence in the minimal controls. Collector p95 cost fell to 0.1–0.2 ms; desktop forced-A first response improved from 139.4 to 32.8 ms and the late-read frame-jump flag disappeared. The original full trace shows 95.1 ms between first F66/F71 state changes, although late rAF reads were only 9 ms apart; a 58.6 ms observer overlapped. This is measurement sensitivity, not proof that every prior warning was instrumentation. Remaining lean-run preparation/scheduling holds stay disclosed.

The injected F200 outage recovered without reset, acceleration or early reading. Same-frame fallback took 633.7 ms in the full run and 446.2 ms in the control; resumed movement took 649.8/463.1 ms. Raw movie durations of 6.631/6.565 seconds are retained. An intentional decoder outage is not scored as uninterrupted five-second normal playback.

Cold 8 Mbps/100 ms RTT/cache-disabled entry responded in 39.8 ms, but required 9.598 seconds until camera movement and 14.439 seconds until the question, including 8.342 seconds of post-label preparation. The prepared film itself took 4.995 seconds without source starvation. Passing this case does not imply instant cold entry.

All final return-overlay checks have zero stale rows; final actual optical pixels independently close the earlier held-plate freeze and forced-A blank. Native counters describe compositor submissions rather than physical panel pixels; hidden-video dropped counters are not visible canvas dropped frames. Physical iPhone/Safari timing is not proven by these Cloud Chrome tests.

Recommendation: deliver the two reviewed visual fixes with these stress/loading limits recorded. Do not advertise universal frame-perfect performance or ten judges passing every strict performance test. No further controls, application changes or publication were performed by J03.

Evidence: `run-ui-v7/nine-context-report.json`, `run-ui-v7/failure-correlations.json`, `run-ui-v7/actual-clock-diagnostics.json`, `run-ui-v7-minimal/final-control-comparison.json`, and the frozen `optical-ui-v7` contact/return manifests. All earlier reports remain immutable.
