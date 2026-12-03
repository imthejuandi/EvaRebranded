// One short phone swipe, with the real approach movie and with just that movie unavailable.
// Run: node scripts/browser-qa/runner-mobile-focus.cjs <preview origin>
const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const url = process.argv[2] || process.env.EVA_REVIEW_URL;
if (!url) throw new Error('Supply a preview URL or set EVA_REVIEW_URL.');

async function shortSwipe(input) {
  const contact = y => [{x: 153, y}];
  await input.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: contact(490)});
  for (const y of [482, 474, 466, 458]) {
    await new Promise(resolve => setTimeout(resolve, 24));
    await input.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: contact(y)});
  }
  await input.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
}

function observeOpening() {
  const arc = document.querySelector('.runner-arc');
  const stage = arc.closest('.stage');
  const video = arc.querySelector('.runner-arc-approach video');
  const stride = stage.querySelector('[data-tracked-runner] video');
  const atlas = arc.querySelector('.runner-arc-focus-frames');
  const labels = [...stage.querySelectorAll('[data-runner-signal]')];
  const question = arc.querySelector('.runner-arc-question');
  const title = stage.querySelector('.runner-headline');
  const buttons = stage.querySelector('.hero-kit-slot');
  const ready = stage.querySelector('[data-motion-step]');
  const alpha = node => Number(getComputedStyle(node).opacity);
  const probe = document.createElement('canvas');
  probe.width = probe.height = 12;
  const pixels = probe.getContext('2d', {willReadFrequently: true});
  const trace = {frames: [], touches: 0, complete: false};
  window.runnerFocusQA = trace;
  window.addEventListener('touchstart', () => trace.touches++, {passive: true});
  let decoded = -1;
  video.requestVideoFrameCallback(function record(_, metadata) {
    decoded = metadata.mediaTime;
    if (!trace.complete) video.requestVideoFrameCallback(record);
  });
  function paint(time) {
    const titleOpacity = alpha(title);
    // Before matching stride, the real opening movie remains the visible runner.
    // The handoff can also use a short canvas sequence ahead of the native camera.
    const layer = alpha(arc) < .95 ? stride : atlas && !atlas.hidden ? atlas : video;
    const path = layer === stride ? 'stride' : layer === atlas ? 'canvas' : 'camera';
    let image = null;
    if ((titleOpacity < .98 || arc.dataset.arcBeat === 'approach') && layer && layer.getClientRects().length &&
      alpha(layer) > .95 && getComputedStyle(layer).visibility === 'visible' &&
      (!(layer instanceof HTMLVideoElement) || layer.readyState >= 2)) {
      pixels.drawImage(layer, 0, 0, probe.width, probe.height);
      image = pixels.getImageData(0, 0, probe.width, probe.height).data.reduce((value, byte) => (value * 31 + byte) | 0, 0);
    }
    trace.frames.push({
      time, label: Math.max(...labels.map(alpha)), title: titleOpacity, buttons: alpha(buttons), image, path,
      source: arc.dataset.approachSource, decoded, atlas: Number(atlas?.dataset.focusFrame ?? -1),
      question: alpha(question), scroll: scrollY,
    });
    trace.complete = arc.dataset.arcBeat === 'question' && ready.dataset.ready === 'true';
    if (!trace.complete) requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

async function checkScenario(browser, blockMovie) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1});
  const input = await page.context().newCDPSession(page);
  const errors = [];
  let blockedRequests = 0;
  page.on('pageerror', error => errors.push(error.message));
  try {
    if (blockMovie) {
      await page.route(/\/approach-paced-60-mobile\.mp4(?:\?|$)/, route => {
        blockedRequests++;
        return route.fulfill({status: 404, body: ''});
      });
    }
    await page.goto(new URL('/en', url).href, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => {
      const groups = [...document.querySelectorAll('[data-tracked-runner] [data-label]')];
      return document.querySelector('.runner-arc')?.dataset.arcMode === 'trigger' && groups.length === 3 &&
        groups.every(el => Number(getComputedStyle(el).opacity) > .99);
    });
    // The control case specifically exercises a decoded native movie. Cold media
    // choosing the frame fallback is valid and is covered by the second case.
    if (!blockMovie) await page.waitForFunction(() => document.querySelector('.runner-arc-approach video')?.readyState >= 2);
    await page.evaluate(observeOpening);
    await shortSwipe(input);
    await page.waitForFunction(() => window.runnerFocusQA.complete, null, {timeout: 18000});
    const {frames, touches} = await page.evaluate(() => window.runnerFocusQA);
    assert.equal(touches, 1);
    assert.equal(frames[0].label, 1);
    assert.equal(frames[0].title, 1);
    assert.equal(frames[0].buttons, 1);
    const fadeStart = frames.findIndex(f => Math.min(f.title, f.buttons) < .99);
    assert.ok(fadeStart > 0, 'The opening copy never faded.');
    assert.ok(frames.slice(fadeStart).every(f => f.label < .01), 'An opening biomarker was still visible while the title faded.');
    const lastLabel = frames.find(f => f.label < .01);
    const fading = frames.filter(f => f.title > .02 && f.title < .98);
    assert.ok(new Set(fading.map(f => f.title.toFixed(2))).size >= 6, 'The title jumped instead of fading.');
    assert.ok(frames.every(f => Math.abs(f.title - f.buttons) <= .01), 'The buttons and headline faded out of sync.');
    const worstJump = Math.max(...frames.slice(1).map((f, i) => frames[i].title - f.title));
    assert.ok(worstJump < .55, 'The foreground lost more than half its opacity in one paint.');
    const imageCount = new Set(fading.filter(f => f.image !== null).map(f => f.image)).size;
    assert.ok(imageCount >= 4, 'Need several distinct visible focus images while the opening copy fades.');
    const camera = frames.filter(f => f.image !== null && (blockMovie
      ? f.path === 'canvas' && f.source === 'frames' && f.atlas > 8 : f.path === 'camera' && f.decoded > 0));
    const cameraImages = new Set(camera.map(f => f.image)).size;
    assert.ok(cameraImages >= 4, 'The approach must visibly present the expected shot: ' +
      JSON.stringify({blockMovie, cameraImages, sources: [...new Set(frames.map(f => f.source))], paths: [...new Set(frames.map(f => f.path))]}));
    const last = frames.at(-1);
    assert.ok(last.title < .01 && last.buttons < .01 && last.question > .98, 'The question did not finish appearing.');
    assert.ok(frames.every(f => f.scroll >= 0 && f.scroll <= 24), 'The short swipe moved past the opening.');
    if (blockMovie) assert.ok(blockedRequests > 0, 'The forced media failure did not execute.');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({source: blockMovie ? 'fallback' : 'native',
      fadeLevels: new Set(fading.map(f => f.title.toFixed(2))).size, focusImages: imageCount, cameraImages,
      fadeAfterLabelsMs: Math.round(frames[fadeStart].time - lastLabel.time),
      maximumOpacityStep: Number(worstJump.toFixed(3)), singleTouchToQuestionMs: Math.round(last.time - frames[0].time)}));
  } finally { await page.close(); }
}

(async () => {
  const executablePath = process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    await checkScenario(browser, false);
    await checkScenario(browser, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
