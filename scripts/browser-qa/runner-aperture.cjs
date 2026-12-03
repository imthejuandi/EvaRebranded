// Exercise the real second shot on the landing page with a native movie and with
// its MP4s unavailable. Usage: node scripts/browser-qa/runner-aperture.cjs <origin>
const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const input = process.argv[2] || process.env.EVA_REVIEW_URL;
if (!input) throw new Error('Supply a preview URL or set EVA_REVIEW_URL.');
const origin = new URL(input).origin;

async function gesture(page, cdp, mobile, distance) {
  if (!mobile) { await page.mouse.wheel(0, distance); return; }
  const contact = dy => [{x: 155, y: 460 - dy}];
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: contact(0)});
  for (let i = 1; i <= 4; i++) {
    await page.waitForTimeout(20);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: contact(distance * i / 4)});
  }
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
}

function installProbe(mobile) {
  const root = document.querySelector('.runner-arc');
  const plane = root.querySelector('.runner-arc-visual');
  const film = root.querySelector('.runner-arc-lit-portrait');
  const reference = root.querySelector('.runner-arc-settle');
  if (!film) throw Error('Missing painted backlight surface');
  const face = document.createElement('canvas'), light = document.createElement('canvas');
  face.width = 79; face.height = 125; light.width = light.height = 2;
  const portrait = face.getContext('2d', {willReadFrequently: true});
  const meter = light.getContext('2d', {willReadFrequently: true});
  const luma = data => {
    let total = 0;
    for (let i = 0; i < data.length; i += 4) total += (data[i] + data[i + 1] + data[i + 2]) / 3;
    return total / (data.length / 4);
  };
  const dims = el => [el.videoWidth || el.naturalWidth || el.width, el.videoHeight || el.naturalHeight || el.height];
  const bounds = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
  function lighting(el) {
    const [w, h] = dims(el);
    meter.drawImage(el, .25 * w, .08 * h, .04 * w, .04 * h, 0, 0, 2, 2);
    return luma(meter.getImageData(0, 0, 2, 2).data);
  }
  // Track the strongest face/background boundary independently of whether the
  // face is lighter or darker than the light behind it. Coordinates refer to
  // the registered 1080p source, so the same test also works on smaller sheets.
  function edgeRows(el) {
    const [w, h] = dims(el), fullWidth = mobile ? 976 : 1920, left = mobile ? 465 : 685;
    portrait.drawImage(el, w * left / fullWidth, h * 360 / 1080, w * 158 / fullWidth, h * 250 / 1080, 0, 0, 79, 125);
    const pixels = portrait.getImageData(0, 0, 79, 125).data;
    const rows = [];
    for (let y = 4; y < 121; y += 3) {
      const row = [];
      for (let x = 0; x < 76; x++) {
        let sum = 0;
        for (let j = -1; j <= 1; j++) for (let c = 0; c < 3; c++) {
          const at = 4 * ((y + j) * 79 + x) + c;
          sum += Math.abs(pixels[at + 12] - pixels[at]);
        }
        row.push(sum / 9);
      }
      rows.push(row);
    }
    return rows;
  }
  const seeds = edgeRows(reference).map(row => {
    let peak = -1;
    for (let x = 7; x < 70; x++) if (row[x] >= row[x - 1] && row[x] > row[x + 1] && row[x] > 14) peak = x;
    return peak;
  });
  const validSeeds = seeds.filter(x => x >= 0).length;
  if (validSeeds < 20) throw Error('The reference does not contain enough visible face edges.');
  function displacement(el) {
    const distances = [];
    edgeRows(el).forEach((row, i) => {
      const x = seeds[i];
      if (x < 0) return;
      let strongest = x;
      for (let j = Math.max(0, x - 13); j <= Math.min(75, x + 13); j++) if (row[j] > row[strongest]) strongest = j;
      if (row[strongest] > 12) distances.push(Math.abs(strongest - x));
    });
    distances.sort((a, b) => a - b);
    return {coverage: distances.length / validSeeds, edge80: 2 * (distances[Math.floor(.8 * distances.length)] ?? 99)};
  }
  function snapshot() {
    const style = getComputedStyle(plane), filmStyle = getComputedStyle(film), refStyle = getComputedStyle(reference);
    const section = root.querySelector('.runner-arc-evidence');
    let opacity = 1;
    for (let el = film; el && el !== root.parentElement; el = el.parentElement) {
      const layer = getComputedStyle(el);
      opacity *= el.hidden || layer.display === 'none' || layer.visibility === 'hidden' ? 0 : Number(layer.opacity);
    }
    return {phase: root.dataset.arcBeat, ready: document.querySelector('[data-motion-step]').dataset.ready === 'true',
      frame: Number(film.dataset.backlightFrame ?? -1), source: film.dataset.backlightSource, direction: film.dataset.backlightDirection,
      opacity, evidence: Number(getComputedStyle(section).opacity), scroll: scrollY, plane: bounds(plane), picture: bounds(film),
      reference: bounds(reference), fit: [filmStyle.objectFit, filmStyle.objectPosition], referenceFit: [refStyle.objectFit, refStyle.objectPosition],
      mask: style.maskImage, filter: style.filter, end: parseFloat(style.getPropertyValue('--arc-aperture-end') || '100'),
      solid: parseFloat(style.getPropertyValue('--arc-aperture-solid') || '100')};
  }
  // This source-space patch stays above the moving mobile edge and left of the
  // desktop copy. Sample its actual painted screen pixels at both endpoints.
  const [w, h] = dims(reference), [x, y, bw, bh] = bounds(reference), scale = Math.max(bw / w, bh / h);
  const positions = getComputedStyle(reference).objectPosition.split(' ');
  function offset(value, spare) { return value.endsWith('%') ? spare * parseFloat(value) / 100 : parseFloat(value); }
  const centerX = x + offset(positions[0], bw - w * scale) + .27 * w * scale;
  const centerY = y + offset(positions[1], bh - h * scale) + .1 * h * scale;
  const clip = {x: Math.round(centerX) - 4, y: Math.round(centerY + scrollY) - 4, width: 8, height: 8, scale: 1};
  let recording = false, rows = [], previous = -2;
  function tick() {
    if (!recording) return;
    const row = snapshot();
    if (row.frame >= 0 && row.opacity > .9 && row.frame !== previous) {
      previous = row.frame;
      Object.assign(row, displacement(film), {light: lighting(film)});
    }
    rows.push(row);
    requestAnimationFrame(tick);
  }
  window.runnerBacklight = {snapshot, clip, start() { rows = []; previous = -2; recording = true; tick(); },
    finish() { recording = false; return rows; }};
}

async function paintedLight(page, cdp, clip) {
  const {data} = await cdp.send('Page.captureScreenshot', {format: 'png', fromSurface: true, clip});
  return page.evaluate(async data => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], {type: 'image/png'}));
    const tile = document.createElement('canvas');
    tile.width = image.width; tile.height = image.height;
    const ctx = tile.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const values = ctx.getImageData(0, 0, tile.width, tile.height).data;
    image.close();
    return values.reduce((sum, byte, i) => sum + (i % 4 === 3 ? 0 : byte), 0) / (values.length * .75);
  }, data);
}

async function check(browser, mobile, blocked) {
  const viewport = mobile ? {width: 390, height: 844} : {width: 1366, height: 840};
  const page = await browser.newPage({viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1});
  const cdp = await page.context().newCDPSession(page), errors = [], requests = new Set();
  page.on('pageerror', e => errors.push(e.message));
  try {
    if (blocked) await page.route(/\/light(?:-reverse)?-60(?:-rounded)?-(?:mobile|desktop)\.mp4(?:\?|$)/, r => {
      requests.add(new URL(r.request().url()).pathname);
      return r.fulfill({status: 404, body: ''});
    });
    await page.goto(origin + (mobile ? '/en' : '/es'), {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => Number(document.querySelector('[data-tracked-runner]')?.dataset.signalReveal) > 0);
    await page.mouse.move(280, 390);
    const step = distance => gesture(page, cdp, mobile, distance);
    const finish = phase => page.waitForFunction(wanted => document.querySelector('.runner-arc')?.dataset.arcBeat === wanted &&
      document.querySelector('[data-motion-step]')?.dataset.ready === 'true', phase, {timeout: 20000});
    await step(32);
    await finish('question');
    if (!blocked) await page.waitForFunction(() => {
      const tracks = [...document.querySelectorAll('video[data-light-track]')];
      return tracks.length === 2 && tracks.every(v => v.readyState >= 2);
    });
    await page.evaluate(installProbe, mobile);
    const initial = await page.evaluate(() => runnerBacklight.snapshot()), clip = await page.evaluate(() => runnerBacklight.clip);
    const dark = await paintedLight(page, cdp, clip);
    const results = [];
    async function pass(direction) {
      const forward = direction === 'forward', target = forward ? 'evidence' : 'question';
      await page.waitForTimeout(320);
      await page.evaluate(() => runnerBacklight.start());
      await step(forward ? 95 : -95);
      // Sample a true intermediate exposure in the composed browser viewport
      // as well as the canvas. This catches a playing film hidden under a still.
      await page.waitForFunction(dir => {
        const c = document.querySelector('.runner-arc-lit-portrait'), n = Number(c.dataset.backlightFrame);
        return c.dataset.backlightDirection === dir && (dir === 'forward' ? n >= 37 : n <= 60);
      }, direction, {timeout: 10000});
      const middle = await paintedLight(page, cdp, clip);
      await finish(target);
      const rows = await page.evaluate(() => runnerBacklight.finish());
      const samples = rows.filter(row => row.light !== undefined && row.direction === direction);
      assert.ok(samples.length >= 10, 'Expected multiple visible movie frames: ' + JSON.stringify(samples.map(r => r.frame)));
      const sources = new Set(samples.map(r => r.source));
      assert.ok([...sources].every(s => s === 'video' || s === 'frames'));
      if (blocked) assert.deepEqual([...sources], ['frames']);
      else {
        assert.ok(sources.has('video'), 'The decoded native backlight movie was never painted.');
        const used = await page.locator('video[data-light-track="' + direction + '"]').evaluate(video =>
          ({time: video.currentTime, speed: video.playbackRate}));
        assert.ok(used.time > 1 && used.speed === 1.2, 'Native backlight must play 20 percent faster.');
      }
      assert.ok(samples.some(r => r.frame < 25) && samples.some(r => r.frame > 124), 'The shot must reach both ends.');
      assert.ok(samples.filter(r => r.frame > 22 && r.frame < 116 && r.evidence > .05).length >= 2, 'Movie motion must coincide with the second text.');
      for (let i = 1; i < samples.length; i++)
        assert.ok((samples[i].frame - samples[i - 1].frame) * (forward ? 1 : -1) >= 0, 'The film moved against the gesture.');
      const range = Math.max(...samples.map(r => r.light)) - Math.min(...samples.map(r => r.light));
      assert.ok(range > 90 && new Set(samples.map(r => Math.round(r.light / 3))).size >= 6, 'The backlight did not animate.');
      assert.ok(samples.every(r => r.coverage >= .7 && r.edge80 <= 13),
        'The runner’s face moved outside its registered position: ' + JSON.stringify(samples.map(r => [r.frame, r.coverage, r.edge80])));
      for (const row of samples) {
        assert.deepEqual(row.picture, initial.reference, 'The projected film moved relative to the question portrait.');
        assert.deepEqual(row.fit, initial.referenceFit, 'The film cropped the picture differently from the held portrait.');
      }
      for (const row of rows) {
        assert.equal(row.scroll, initial.scroll, 'The page moved before playback finished.');
        assert.deepEqual(row.plane, initial.plane, 'The portrait plane changed size or position.');
        if (!mobile) assert.ok(row.mask === 'none' && row.filter === 'none' && row.end === 100, 'Desktop received an extra mask or filter.');
      }
      const end = await page.evaluate(() => runnerBacklight.snapshot());
      if (mobile) {
        assert.ok(end.mask.includes('linear-gradient') && (forward ? end.end < 93 : end.end === initial.end));
        for (let i = 1; i < rows.length; i++) assert.ok((rows[i - 1].end - rows[i].end) * (forward ? 1 : -1) >= -.01,
          'The mobile reveal moved against the film.');
      }
      results.push({direction, samples: samples.length, sources: [...sources], lightRange: Math.round(range),
        faceEdge80MaxSourcePx: Math.max(...samples.map(r => r.edge80)), end: end.end});
      return {middle, end: await paintedLight(page, cdp, clip)};
    }
    const forward = await pass('forward'), reverse = await pass('reverse');
    const bright = forward.end, returned = reverse.end;
    assert.ok(bright - dark > 80, 'Backlight changed internally but did not reach the visible webpage.');
    assert.ok(Math.abs(returned - dark) < 8, 'The reverse did not restore the original exposure.');
    assert.ok([forward.middle, reverse.middle].every(v => v > dark + 8 && v < bright - 5), 'The visible movie skipped its intermediate exposure.');
    await page.waitForTimeout(320); await step(100); await finish('evidence');
    await page.waitForTimeout(320); await step(mobile ? 290 : 600);
    await page.waitForFunction(() => document.querySelector('.report-understanding')?.getBoundingClientRect().top < innerHeight * .85);
    if (blocked) assert.ok(requests.size > 0, 'The forced MP4 failure did not execute.');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({viewport, blocked, dark: Math.round(dark), bright: Math.round(bright), returned: Math.round(returned),
      midExposure: [Math.round(forward.middle), Math.round(reverse.middle)], results}));
  } finally { await page.close(); }
}

(async () => {
  const executablePath = process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try { for (const mobile of [true, false]) for (const blocked of [false, true]) await check(browser, mobile, blocked); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
