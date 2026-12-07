# Runner review playback repair — 7 December 2026

The owner could not load the recovered clip. The prior derivative had an unnecessarily high H264Level6.2 and mismatched terminal frame/timing metadata. Its HTTP200/206, MIME andfaststart were healthy, so the URL was not confirmed expired. Chromium playback alone missed the compatibility limitation.

The original1920×1080unpaced master is re-exported as HighLevel4.2,CFR60,256/256decodedframes. A1280×720 ConstrainedBaselineLevel3.1,CFR30,128/128frame alternative is included. Both use yuv420p, clean4.266667second timelines andfaststart; independent full-decode and source/end-image checks pass. No anatomy or scene content is generated.

The isolated [preview page](https://eva-rebranded.vercel.app/review/runner-original.html) hosts the files on the website, with native controls, a clear play/replaybutton, automatic lighter fallback and open/download alternatives. The landing animation, camera, media references, text and lower content remain exact to the baseline. This repairs review delivery, not the live runner anatomy.

TypeScript andbuild pass. Localfile browser navigation was blocked by managedpolicy; actual publicHTTPS play/end/replay/fallback checks follow publication. PhysicaliPhone/Safari remains unverified; WebKit libraries are absent. See the [release record](runner-preview-playback-20261207.json) and [independent export review](runner-preview-playback-20261207/EXPORT-REVIEW.json).
