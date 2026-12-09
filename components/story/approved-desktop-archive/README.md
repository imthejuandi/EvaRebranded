# Approved desktop archive extraction

`runner-runtime.mjs` exports `ArchivedDesktopRunnerArc` (archived `Gt`). Mount with explicit `mode="trigger"` only on the parent-owned desktop branch above720px. Its original default remains `legacy`; no animation logic was changed to force a mode.

`hero-runtime.mjs` exports `ArchivedTrackedRunner` (`Ro`) and `archivedHeroLayout` (`Ho`). It also exports the exact archived GlowMotion, RunnerArrival, hero-media object and optional HeroIntro/AnalogType components. Keep the existing v133Player/EvaFilm and use the archived tracked runner only in the authorized desktop branch. The six Remotion symbols import from current `remotion` so they share the currentPlayer context. No archived React/Remotion/locale/provider/router implementation is imported.

`provenance.json` lists every retained declaration's original archive path, UTF16 and UTF8 source ranges, SHA256 and adapter mapping. All31 runner and36 hero declaration slices compare byte-for-byte with the archived JS. The pure694-byte rolldown helper is also copied byte-for-byte. Host React and archive React are19.2.6; GSAP is not a dependency of these closures. No old lower-page functions or full archivedEvaFilm are included.

The archived hero is `/art/runner-athletic-loop.mp4` at24fps with the controller's24fps handoff gates. Do not pair this controller with v133's60fps desktop hero. Main owns asset copies, desktop-scoped CSS, parent fade integration and fallbacks. In particular, parent covered/pause logic must ignore `arcCut=live` while `stage.dataset.v4Outgoing` exists. The controller dispatches `eva-arc-cut` when that outgoing fade finishes.

Archived `Ho` and current `lib/hero-layout.ts` produce exactly identical numeric fields at77 viewport pairs, so keeping the current guarded helper is supported. Current HeroIntro has the same render structure as archived `Vo`; the AnalogType cell/scan algorithm also aligns at opening frame0. Keep a single external headline set and verify actual fonts/canvas/CSS pixels against the archive. The optional exact archived headline exports are available if needed; no duplicate headline should be mounted.

The retained WebCodecs decoder helper is only constructed by `mode="scroll"`. The authorized trigger branch never calls it. Its sole Vite-loader call has an empty dependency list; the compatibility adapter preserves that loader microtask/error-event contract without importing old navigation.

Static syntax and declaration-slice verification pass. No application build or integration edit was performed by this extraction. Exact rendered parity, native-media timing and physical devices still require the independent archive-versus-preview review.
