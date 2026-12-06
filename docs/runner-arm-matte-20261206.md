# Runner arm matte — 6 December 2026

The owner reproduced arm morphing after the previous release. Fresh continuous browser captures identified scalloped black teeth along the shoulder/bicep at B28–65. Hiding only the arm PNG removed the defect. The old mask had shirt-colour holes and tens of thousands of near-black background pixels inside its alpha. The earlier Dec5 visual gate missed this middle-frame defect; that conclusion is superseded.

This repair changes the arm PNG and its independent cache version only. The matte is one connected photographed arm with smooth shoulder overlap, filled holes and edge colour extended from recorded skin. All interior skin pixels are unchanged. The source remains650×665, registered on the same plane. No native movies, source banks, camera/zoom, running rate, CSS, reading/scroll clocks, copy or lower-page content change.

Three independent agents verified source/matte, compositor and actual-browser playback. Every one of148 lighting-composite attachment frames was inspected; actual browser review covered two phone sizes and desktop at29–47captured frames per second, including every captured middle-frame edge. The browser reviewer also inspected all281distinct captured A frames. The first corrected candidate passed all three gates. TypeScript,45runner logic checks and production build pass.

Read [the release record](runner-arm-matte-20261206.json), [source review](runner-arm-matte-20261206/SOURCE-REVIEW.json), [independent compositor review](runner-arm-matte-20261206/COMPOSITOR-REVIEW.json), [browser review](runner-arm-matte-20261206/BROWSER-REVIEW.json) and [before/after](runner-arm-matte-20261206/before-after.jpg). Browser samples are not a physical-device certification. Publication identities and fresh live verification are added after deployment. Customer-domain/DNS/account cutover remains on hold.

## Published and live verified

Runtime `9edf4547b935576f962e3bc132efc8f898e4c096` is READY at [Vercel main](https://eva-rebranded.vercel.app/en) and succeeded as public review Site102 at [the review site](https://eva-content-review.jdlagop.chatgpt.site/en). Both serve exactly the reviewed PNG at `?v=arm-matte-20261206`, SHA256 `16b4fb568e2c31cd2206c26e63bd732363a36ec243a7c79c92773d32b5572cf6`.

Fresh, non-intercepted Vercel playback captured459frames at46.76fps, with clean critical edges, matching asset bytes, natural chapter exit and zero page errors. Public Site102 captured655frames at43.86fps through forward, reverse and replay. Every captured B28–65 edge in each direction was inspected; attachment is coherent, Q/E camera remains identical, and trusted scrolling reaches the existing normal/range chapter. All owned browsers are closed. Software viewport evidence is not a physical-device certification.

See [Vercel live receipt](runner-arm-matte-20261206/LIVE-VERCEL-RECEIPT.json), [Site102 live receipt](runner-arm-matte-20261206/LIVE-SITE-RECEIPT.json) and [publication identities](runner-arm-matte-20261206/PUBLICATION.json). A later documentation-only receipt commit does not change or republish the checked runtime. The first corrected candidate passed; the three-loop cap was not reached.
