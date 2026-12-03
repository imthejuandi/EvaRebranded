// Usage: node scripts/browser-qa/runner-aperture.cjs http://127.0.0.1:4297
// Step the application's own animation callbacks at every 60 fps frame after the
// native approach finishes. The initial and final inputs use ordinary browser time.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {existsSync} = require('node:fs');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const input = process.argv[2] || process.env.EVA_REVIEW_URL;
if (!input) throw new Error('Supply a preview URL or set EVA_REVIEW_URL.');
const origin = new URL(input).origin;

function installFrameClock() {
  const nativeNow = performance.now.bind(performance);
  const request = requestAnimationFrame.bind(window);
  const cancel = cancelAnimationFrame.bind(window);
  const queue = new Map();
  let frameId = 0, held = false, authoredTime = 0, offset = 0;

  function schedule(id, entry) {
    entry.nativeId = request(time => {
      if (queue.delete(id)) entry.callback(time + offset);
    });
  }
  window.requestAnimationFrame = callback => {
    const id = ++frameId, entry = {callback, nativeId: 0};
    queue.set(id, entry);
    if (!held) schedule(id, entry);
    return id;
  };
  window.cancelAnimationFrame = id => {
    const entry = queue.get(id);
    if (entry) { cancel(entry.nativeId); queue.delete(id); }
  };
  Object.defineProperty(performance, 'now', {value: () => held ? authoredTime : nativeNow() + offset});
  window.runnerQA = {
    freeze() {
      authoredTime = performance.now();
      held = true;
      for (const entry of queue.values()) cancel(entry.nativeId);
    },
    step() {
      authoredTime += 1000 / 60;
      // Callbacks registered by this tick belong to the next frame.
      for (const [id, entry] of Array.from(queue)) if (queue.delete(id)) entry.callback(authoredTime);
    },
    resume() {
      offset = authoredTime - nativeNow();
      held = false;
      for (const [id, entry] of queue) schedule(id, entry);
    },
    measure() {
      const arc = document.querySelector('.runner-arc');
      const visual = arc.querySelector('.runner-arc-visual');
      const style = getComputedStyle(visual);
      const photo = arc.querySelector('[data-held-approach="true"] .runner-held-approach') ||
        arc.querySelector('.runner-arc-settle');
      const source = getComputedStyle(photo);
      const rect = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
      const stop = name => Number.parseFloat(style.getPropertyValue(name).trim() || '100');
      return {
        beat: arc.dataset.arcBeat, ready: document.querySelector('[data-motion-step]').dataset.ready === 'true',
        end: stop('--arc-aperture-end'), solid: stop('--arc-aperture-solid'),
        mask: style.maskImage, scroll: scrollY, plane: rect(visual), copyLeft: rect(arc.querySelector('.runner-arc-copy'))[0],
        portrait: [photo.tagName, photo.className, source.objectFit, source.objectPosition, source.opacity,
          source.zIndex, source.transform, ...rect(photo)],
      };
    },
  };
}

async function advance(cdp, page, mobile, distance) {
  if (!mobile) { await page.mouse.wheel(0, distance); return; }
  const point = dy => [{x: 155, y: 460 - dy}];
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: point(0)});
  for (let i = 1; i <= 4; i++) {
    await page.waitForTimeout(20);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: point(distance * i / 4)});
  }
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
}

async function check(browser, locale, width, height, mobile) {
  const page = await browser.newPage({viewport: {width, height}, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1});
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.addInitScript(installFrameClock);
    await page.goto(origin + '/' + locale, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => {
      const runner = document.querySelector('[data-tracked-runner]');
      return document.querySelector('.runner-arc')?.dataset.arcMode === 'trigger' &&
        runner?.querySelector('video')?.readyState >= 2 && Number(runner.dataset.signalReveal) > 0;
    });
    await page.mouse.move(280, 390);
    const gesture = distance => advance(cdp, page, mobile, distance);
    const finish = name => page.waitForFunction(beat => {
      const arc = document.querySelector('.runner-arc');
      return arc?.dataset.arcBeat === beat && document.querySelector('[data-motion-step]')?.dataset.ready === 'true';
    }, name, {timeout: 20000});

    await gesture(40);
    await finish('question');
    await page.waitForTimeout(420);
    const start = await page.evaluate(() => runnerQA.measure());
    // The desktop portrait must stay identically lit from crown to lower torso.
    // End exactly at the text column so its intentional fades do not enter this comparison.
    const clip = mobile
      ? {x: 13, y: start.scroll + Math.floor(start.plane[3] * .20),
        width: Math.floor(width * .48), height: Math.ceil(start.plane[3] * .12), scale: 1}
      : {x: start.plane[0], y: start.scroll + start.plane[1],
        width: Math.floor(start.copyLeft - start.plane[0]), height: Math.floor(start.plane[3]), scale: 1};
    if (!mobile) assert.ok(clip.width >= width * .45 && clip.height === height, 'The full desktop portrait must be sampled.');
    async function portraitPixels() {
      const {data} = await cdp.send('Page.captureScreenshot', {format: 'png', fromSurface: true, clip});
      const image = Buffer.from(data, 'base64');
      assert.ok(image.length > 3000, 'The portrait sample contains no detail.');
      return createHash('sha256').update(image).digest('hex');
    }
    function checkMask(current) {
      if (mobile) {
        assert.ok(current.mask.includes('linear-gradient'), 'The mobile portrait lost its gradient.');
        const stops = [...current.mask.matchAll(/([\d.]+)%/g)].map(match => Number(match[1]));
        assert.equal(stops.length, 2);
        assert.ok(Math.abs(stops[0] - current.solid) < .001 && Math.abs(stops[1] - current.end) < .001,
          'The painted mobile gradient must follow both authored stops.');
      } else {
        assert.equal(current.mask, 'none', 'The desktop portrait received a mask.');
        assert.deepEqual([current.solid, current.end], [100, 100], 'The desktop aperture must stay fully open.');
      }
    }
    const reference = await portraitPixels();
    assert.equal(start.end, 100);
    assert.equal(start.portrait[4], '1');
    checkMask(start);
    await page.evaluate(() => runnerQA.freeze());
    const results = [];
    const mobileStops = [];

    async function samplePass(target, direction, initial) {
      await gesture(130 * direction);
      await page.waitForTimeout(60); // The native wheel event arrives asynchronously.
      let previous = initial, moved = false, peak = 0;
      const stops = [];
      for (let frame = 1; frame <= 240; frame++) {
        const current = await page.evaluate(() => { runnerQA.step(); return runnerQA.measure(); });
        checkMask(current);
        if (mobile) stops.push([current.end, current.solid]);
        const edge = (previous.end - current.end) * direction;
        const feather = (previous.solid - current.solid) * direction;
        assert.ok(edge >= -.001 && feather >= -.001, 'The aperture changed direction.');
        assert.ok(edge < 1 && feather < 1, 'The aperture jumped between consecutive frames.');
        assert.deepEqual(current.plane, start.plane, 'The portrait plane shifted.');
        assert.deepEqual(current.portrait, start.portrait, 'The frozen portrait changed.');
        assert.equal(current.scroll, start.scroll, 'The page moved before the shot finished.');
        assert.equal(await portraitPixels(), reference, 'The lighting or image changed inside the sampled portrait.');
        peak = Math.max(peak, edge);
        if (current.beat === 'backlight' || !current.ready) moved = true;
        if (moved && current.beat === target && current.ready) {
          assert.ok(frame >= 148, 'The shot finished before its 148 authored frames.');
          if (mobile) {
            assert.ok((initial.end - current.end) * direction > 4, 'The mobile aperture did not travel.');
            // Discard only the held endpoints. Every intermediate frame must recur in reverse order.
            mobileStops.push(stops.filter(([end]) => end !== initial.end && end !== current.end));
          }
          results.push({target, frames: frame, from: initial.end, to: current.end,
            maxEdgeStepPercent: Number(peak.toFixed(4))});
          return current;
        }
        previous = current;
      }
      throw new Error('The shot did not settle on ' + target);
    }

    const evidence = await samplePass('evidence', 1, start);
    const separateGesture = () => page.evaluate(() => { for (let i = 0; i < 22; i++) runnerQA.step(); });
    await separateGesture();
    const returned = await samplePass('question', -1, evidence);
    assert.equal(returned.end, start.end);
    assert.equal(returned.solid, start.solid);
    if (mobile) {
      assert.deepEqual(mobileStops[0], mobileStops[1].reverse(), 'The reverse must retrace every mobile gradient frame at the same speed.');
      assert.ok(Math.abs(results[0].frames - results[1].frames) <= 2, 'Directional timing diverged at a held endpoint.');
    }

    await separateGesture();
    await page.evaluate(() => runnerQA.resume());
    await gesture(140);
    await finish('evidence');
    await page.waitForTimeout(360);
    await gesture(mobile ? 290 : 600);
    await page.waitForFunction(() => document.querySelector('.report-understanding')?.getBoundingClientRect().top < innerHeight * .85,
      null, {timeout: 4000});
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({locale, width, height, plane: start.plane, sampledPixels: [clip.width, clip.height],
      matchedMobileStops: mobileStops[0]?.length, results, exitScroll: await page.evaluate(() => scrollY)}));
  } finally { await page.close(); }
}

(async () => {
  const executablePath = process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    await check(browser, 'en', 390, 844, true);
    await check(browser, 'es', 1366, 840, false);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
