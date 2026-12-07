import {RUNNER_APPROACH_LAST_FRAME,RUNNER_APPROACH_DURATION} from '../components/story/runner-approach-clock.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createRunnerTriggerPlayer, RUNNER_APPROACH_PLAYBACK_RATE, RUNNER_CAMERA_PLAYBACK_RATE} from '../components/story/runner-trigger-player.ts';

const duration = 148 * 1000 / (60 * RUNNER_CAMERA_PLAYBACK_RATE);
const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} should equal ${expected}`);

function fixture({withReturn = false, frameFallback, clockedEntry, onFramesUnavailable, nativeStallGraceMs} = {}) {
  const originals = [globalThis.document, globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  const doc = Object.assign(new EventTarget(), {hidden: false});
  const pending = new Map();
  let id = 0, now = 0;
  globalThis.document = doc;
  globalThis.requestAnimationFrame = cb => {pending.set(++id, cb); return id;};
  globalThis.cancelAnimationFrame = key => pending.delete(key);

  class Video extends EventTarget {
    currentSrc = 'approach.mp4';
    duration = RUNNER_APPROACH_DURATION;
    readyState = 4;
    currentTime = 0;
    seekable = {length: 1, start: () => 0, end: () => this.duration};
    paused = true;
    starts = 0;
    presented = new Map();
    presentationId = 0;
    pause() {this.paused = true;}
    async play() {this.starts++; this.paused = false;}
    requestVideoFrameCallback(callback) {this.presented.set(++this.presentationId, callback);return this.presentationId;}
    cancelVideoFrameCallback(id) {this.presented.delete(id);}
    present(time) {
      this.currentTime = time;
      const callbacks = [...this.presented.values()];
      this.presented.clear();
      for (const callback of callbacks) callback(now, {mediaTime: time});
    }
  }

  const approach = new Video();
  const reverseApproach = withReturn ? new Video() : undefined;
  const states = [];
  const player = createRunnerTriggerPlayer(approach, state => states.push(state), {reverseApproach, frameFallback, clockedEntry, onFramesUnavailable, nativeStallGraceMs});
  return {
    approach, reverseApproach, player, pending, states,
    state: () => states.at(-1),
    frame(ms = 1000 / 60) {
      now += ms;
      const callbacks = [...pending.values()];
      pending.clear();
      for (const cb of callbacks) cb(now);
    },
    tab(hidden) {doc.hidden = hidden; doc.dispatchEvent(new Event('visibilitychange'));},
    close() {
      player.dispose();
      [globalThis.document, globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = originals;
    },
  };
}

test('the complete forward and reverse lighting shot runs 20 percent faster at differing refresh rates', () => {
  for (const hz of [30, 60, 120]) {
    const f = fixture();
    try {
      f.player.holdQuestion();
      f.player.update(2, true);
      f.frame();
      assert.deepEqual(f.state(), {phase: 'backlight', progress: 0, direction: 'forward'});
      const count = Math.ceil(duration * hz / 1000);
      for (let i = 1; i < count; ++i) {
        f.frame(1000 / hz);
        closeTo(f.state().progress, i * 1000 / hz / duration);
      }
      f.frame(1000 / hz);
      assert.deepEqual(f.state(), {phase: 'evidence', progress: 1});
      assert.equal(f.pending.size, 0);
      f.player.update(1, true);
      f.frame();
      for (let i = 1; i < count; ++i) {
        f.frame(1000 / hz);
        closeTo(f.state().progress, 1 - i * 1000 / hz / duration);
      }
      f.frame(1000 / hz);
      assert.deepEqual(f.state(), {phase: 'question', progress: 1});
      assert.equal(f.pending.size, 0);
      assert.equal(f.approach.starts, 0);
    } finally {f.close();}
  }
});

test('a direction change retraces the current aperture with a proportional remaining distance', () => {
  const f = fixture();
  try {
    f.player.holdQuestion();
    f.player.update(2, true);
    f.frame();
    f.frame(duration * .6);
    closeTo(f.state().progress, .6);
    f.player.update(1, true);
    assert.equal(f.state().direction, 'reverse');
    closeTo(f.state().progress, .6);
    f.frame();
    f.frame(duration * .2);
    closeTo(f.state().progress, .4);
    f.player.update(2, true);
    assert.equal(f.state().direction, 'forward');
    closeTo(f.state().progress, .4);
    f.frame();
    f.frame(duration * .61);
    assert.equal(f.state().phase, 'evidence');
    assert.equal(f.approach.starts, 0);
  } finally {f.close();}
});

test('tab and offscreen suspensions preserve the aperture without banking hidden time', () => {
  const f = fixture();
  try {
    f.player.holdQuestion();
    f.player.update(2, true);
    f.frame();
    f.frame(duration * .3);
    const held = {...f.state()};
    f.tab(true);
    assert.equal(f.pending.size, 0);
    f.frame(60000);
    f.tab(false);
    f.frame(30000);
    assert.deepEqual(f.state(), held);
    f.player.update(2, false);
    f.frame(60000);
    f.player.update(2, true);
    f.frame(30000);
    assert.deepEqual(f.state(), held);
    f.frame(duration * .1);
    closeTo(f.state().progress, .4);
    f.player.holdQuestion();
    f.player.update(2, true); // A stale downstream request must stay consumed.
    f.frame(10000);
    assert.equal(f.state().phase, 'question');
    assert.equal(f.pending.size, 0);
    f.player.update(1, true);
    f.player.update(2, true);
    f.frame();
    assert.deepEqual(f.state(), {phase: 'backlight', progress: 0, direction: 'forward'});
  } finally {f.close();}
});

test('a fling during the approach cannot queue the aperture and the return keeps its native decoder', () => {
  const f = fixture({withReturn: true});
  try {
    f.player.update(2, true);
    f.frame();
    assert.equal(f.state().phase, 'approach');
    assert.equal(f.approach.starts, 1);
    f.approach.present(f.approach.duration - 1 / 60);
    f.approach.dispatchEvent(new Event('ended'));
    f.player.update(2, true);
    f.frame(10000);
    assert.equal(f.state().phase, 'question');
    f.player.update(0, true);
    assert.deepEqual(f.state(), {phase: 'approach', progress: 1, direction: 'reverse'});
    assert.equal(f.reverseApproach.starts, 1);
    f.reverseApproach.present(f.reverseApproach.duration / 2);
    f.frame();
    closeTo(f.state().progress,1-Math.round(f.reverseApproach.duration/2*60)/RUNNER_APPROACH_LAST_FRAME);
    assert.equal(f.approach.paused, true);
    f.reverseApproach.present(f.reverseApproach.duration - 1 / 60);
    f.reverseApproach.dispatchEvent(new Event('ended'));
    assert.deepEqual(f.state(), {phase: 'hero', progress: 0});
    assert.equal(f.reverseApproach.paused, true);
  } finally {f.close();}
});


test('missing mobile media plays actual frames, holds a late sheet, and reverses at the displayed pose', () => {
  let decoded = true;
  const draws = [];
  const f = fixture({withReturn: true, frameFallback(progress, reverse) {
    if (!decoded) return 'loading';
    draws.push({progress, reverse});
    return 'ready';
  }});
  try {
    f.approach.readyState = f.reverseApproach.readyState = 0;
    f.player.update(1, true);
    f.frame();
    for (let i = 0; i < 16; i++) f.frame();
    const held = f.state();
    assert.equal(held.sampled, true);
    assert.ok(held.progress > .04 && held.progress < .08);
    decoded = false;
    for (let i = 0; i < 60; i++) f.frame();
    assert.deepEqual(f.state(), held);
    decoded = true;
    f.frame();
    assert.ok(f.state().progress > held.progress && f.state().progress < held.progress + .005);
    const last = f.state().progress;
    f.player.update(0, true);
    closeTo(f.state().progress, Math.round(last * RUNNER_APPROACH_LAST_FRAME) / RUNNER_APPROACH_LAST_FRAME);
    assert.equal(f.state().direction, 'reverse');
    for (let i = 0; i < 30; i++) f.frame();
    assert.equal(f.state().phase, 'hero');
    assert.ok(draws.some(x => x.reverse));
  } finally {f.close();}
});

test('a rejected inline play uses the mobile camera sequence and never jumps to the portrait', async () => {
  const f = fixture({frameFallback: () => 'ready'});
  try {
    f.approach.play = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
    f.player.update(1, true);
    f.frame();
    await Promise.resolve();
    for (let i = 0; i < 90; i++) f.frame();
    assert.equal(f.state().phase, 'approach');
    assert.equal(f.state().sampled, true);
    assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 90);
    for (let i = 0; i < RUNNER_APPROACH_LAST_FRAME-90+2; i++) f.frame();
    assert.equal(f.state().phase, 'question');
  } finally {f.close();}
});

test('when both moving sources fail, the player allows a transfer through ink before the static question', () => {
  let fades = 0;
  const f = fixture({frameFallback: () => 'unavailable', onFramesUnavailable: () => fades++});
  try {
    f.approach.readyState = 0;
    f.player.update(1, true);
    f.frame();
    f.frame(100);
    assert.equal(f.state().phase, 'approach');
    f.frame(90);
    f.frame(90);
    assert.equal(f.state().phase, 'question');
    assert.equal(fades, 1);
  } finally {f.close();}
});


test('jump-to-top resets active camera, reverse and lighting without replay or queued work', () => {
  for (const phase of ['approach', 'reverse', 'backlight']) {
    const f = fixture({withReturn: true});
    try {
      f.player.update(1, true);
      f.frame();
      assert.equal(f.approach.playbackRate, 1);
      assert.equal(f.reverseApproach.playbackRate, 1);
      f.approach.currentTime = 1;
      f.frame();
      if (phase === 'reverse') {
        f.approach.dispatchEvent(new Event('ended'));
        f.player.update(0, true);
        assert.equal(f.state().direction, 'reverse');
      } else if (phase === 'backlight') {
        f.player.holdQuestion();
        f.player.update(2, true);
        f.frame();
        f.frame(duration * .4);
        assert.equal(f.state().phase, 'backlight');
      }
      f.player.reset();
      assert.deepEqual(f.state(), {phase: 'hero', progress: 0});
      assert.equal(f.pending.size, 0);
      assert.ok(f.approach.paused && f.reverseApproach.paused);
      assert.equal(f.approach.currentTime, 0);
      assert.equal(f.reverseApproach.currentTime, 0);
      f.frame(10000);
      assert.deepEqual(f.state(), {phase: 'hero', progress: 0});
      f.player.update(1, true);
      f.frame();
      assert.equal(f.state().phase, 'approach');
    } finally {f.close();}
  }
});

test('the entry carries preroll elapsed time into moving source cells without replaying frame zero', () => {
  const frames = [];
  const f = fixture({clockedEntry: true, frameFallback: progress => {frames.push(Math.round(progress * RUNNER_APPROACH_LAST_FRAME));return 'ready';}});
  try {
    f.player.update(1, true, {elapsedMs: 40, now: 0});
    closeTo(f.state().progress, 40 * RUNNER_APPROACH_PLAYBACK_RATE / (RUNNER_APPROACH_LAST_FRAME / 60 * 1000));
    assert.equal(f.state().sampled, true);
    assert.ok(frames[0] > 0);
    for (let i = 0; i < 8; i++) f.frame();
    assert.ok(frames.every((frame, index) => index === 0 || frame > frames[index - 1]));
    assert.equal(f.approach.presented.size, 1, 'The hidden decoder is still waiting to present its matching frame.');
    assert.equal(f.state().sampled, true, 'The visible source cells must keep moving while native playback starts.');
  } finally {f.close();}
});

test('HD claims the entry only when its actually presented frame matches the moving source clock', async () => {
  const f = fixture({clockedEntry: true, frameFallback: () => 'ready'});
  try {
    f.player.update(1, true, {elapsedMs: 0, now: 0});
    await Promise.resolve();
    f.frame(10 / 60 * 1000);
    assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 10);
    f.approach.present(9 / 60);
    f.frame(0);
    assert.equal(f.state().sampled, true, 'An earlier native pose cannot replace the displayed pose.');
    f.approach.present(11 / 60);
    assert.equal(f.approach.paused, true, 'An ahead native frame waits behind the moving source cells.');
    f.frame(1000 / 60);
    assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 11);
    assert.equal(f.state().sampled, undefined);
    assert.equal(f.approach.paused, false);
    assert.equal(f.approach.presented.size, 1, 'HD keeps observing presented frames after its entry claim.');
    const before = f.state().progress;
    f.approach.present(12 / 60);
    f.frame(1000 / 60);
    assert.ok(f.state().progress > before, 'The HD shot continues forward from the registered pose.');
  } finally {f.close();}
});

test('a parked native frame can claim its identical already-displayed entry pose', async () => {
  const f = fixture({clockedEntry: true, frameFallback: () => 'ready'});
  try {
    f.player.update(1, true, {elapsedMs: 19 / 60 * 1000, now: 0});
    await Promise.resolve();
    const before = f.state().progress;
    f.approach.pause();
    f.approach.present(19 / 60);
    f.frame(0);
    assert.equal(f.state().sampled, undefined, 'The same pose releases the sampled bridge without needing another atlas.');
    closeTo(f.state().progress, before);
    assert.equal(f.approach.paused, false, 'The HD film resumes from that exact presented pose.');
  } finally {f.close();}
});

test('jump-to-top cancels the hidden decoder presentation callback during the entry bridge', () => {
  const f = fixture({clockedEntry: true, frameFallback: () => 'ready'});
  try {
    f.player.update(1, true, {elapsedMs: 40, now: 0});
    assert.equal(f.approach.presented.size, 1);
    f.player.reset();
    assert.deepEqual(f.state(), {phase: 'hero', progress: 0});
    assert.equal(f.approach.presented.size, 0);
    assert.equal(f.pending.size, 0);
    assert.equal(f.approach.currentTime, 0);
    assert.equal(f.approach.paused, true);
  } finally {f.close();}
});

test('unavailable entry cells retain playable native footage instead of forcing an early static question', () => {
  let sampled = 0;
  const f = fixture({clockedEntry: () => false, frameFallback: () => {sampled++;return 'unavailable';}});
  try {
    f.player.update(1, true);
    f.frame();
    f.frame(120);
    assert.equal(sampled, 0);
    assert.equal(f.state().phase, 'approach');
    f.approach.present(.25);
    f.frame();
    assert.ok(f.state().progress > 0);
    assert.equal(f.state().sampled, undefined);
  } finally {f.close();}
});

test('a native entry failure preserves the already running source clock on the next paint', async () => {
  for (const failure of ['media', 'play']) {
    const f = fixture({clockedEntry: true, frameFallback: () => 'ready'});
    try {
      if (failure === 'media') f.approach.error = new Error('Unavailable native movie');
      else f.approach.play = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
      f.player.update(1, true, {elapsedMs: 40, now: 0});
      await Promise.resolve();
      const before = f.state().progress;
      f.frame();
      closeTo(f.state().progress, before + (1000 / 60) * RUNNER_APPROACH_PLAYBACK_RATE / (RUNNER_APPROACH_LAST_FRAME / 60 * 1000));
      assert.equal(f.state().sampled, true);
    } finally {f.close();}
  }
});

test('a crossed native frame claims the bridge before a delayed next fallback cell is requested', async () => {
  const requested = [];
  const f = fixture({clockedEntry: true, frameFallback: progress => {
    const frame = Math.round(progress * RUNNER_APPROACH_LAST_FRAME);
    requested.push(frame);
    return frame >= 12 ? 'loading' : 'ready';
  }});
  try {
    f.player.update(1, true, {elapsedMs: 0, now: 0});
    await Promise.resolve();
    f.frame(10 / 60 * 1000);
    assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 10);
    f.approach.present(11 / 60);
    f.frame(2 / 60 * 1000);
    assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 11);
    assert.equal(f.state().sampled, undefined);
    assert.equal(f.approach.paused, false);
    assert.ok(!requested.includes(12), 'The already presented HD frame does not depend on the next atlas cell.');
  } finally {f.close();}
});

test('a late entry sheet cannot deadlock a genuinely due native frame three source frames ahead', async () => {
  for (const hz of [30, 60, 120]) {
    const requested = [];
    const f = fixture({clockedEntry: true, frameFallback: progress => {
      const frame = Math.round(progress * RUNNER_APPROACH_LAST_FRAME);
      requested.push(frame);
      return frame >= 30 ? 'loading' : 'ready';
    }});
    try {
      f.player.update(1, true, {elapsedMs: 29 / 60 * 1000, now: 0});
      await Promise.resolve();
      assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 29);
      f.approach.present(32 / 60);
      assert.equal(f.approach.paused, true);
      const step = 1000 / hz;
      let elapsed = 0;
      while (elapsed + step < 50 - 1e-6) {
        f.frame(step);elapsed += step;
        assert.equal(f.state().sampled, true, 'An early native pose remains hidden until its actual source time.');
        assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 29);
      }
      f.frame(step);elapsed += step;
      assert.ok(elapsed >= 50 - 1e-6 && elapsed <= 2000 / 30 + 1e-6);
      assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 32);
      assert.equal(f.state().sampled, undefined, 'The ready native pose does not wait for the missing atlas.');
      assert.equal(f.approach.paused, false);
      assert.ok(!requested.includes(32), 'The native claim does not ask the blocked atlas for the same pose.');
      f.approach.present(33 / 60);f.frame(step);
      assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 33);
    } finally {f.close();}
  }
});

test('entry due time cannot promote a distant native pose or bank suspended time', async () => {
  for (const suspend of ['tab', 'offscreen']) {
    const f = fixture({clockedEntry: true, frameFallback: progress => Math.round(progress * RUNNER_APPROACH_LAST_FRAME) >= 30 ? 'loading' : 'ready'});
    try {
      f.player.update(1, true, {elapsedMs: 29 / 60 * 1000, now: 0});
      await Promise.resolve();
      f.approach.present(32 / 60);
      f.frame(1000 / 60);
      if (suspend === 'tab') f.tab(true);else f.player.update(1, false);
      f.frame(10000);
      if (suspend === 'tab') f.tab(false);else f.player.update(1, true);
      f.frame(10000);
      assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 29);
      assert.equal(f.state().sampled, true, 'Suspended wall time does not make the hidden native pose due.');
      f.frame(1000 / 60);
      assert.equal(f.state().sampled, true);
      f.frame(1000 / 60);
      assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 32);
      assert.equal(f.state().sampled, undefined);
    } finally {f.close();}
  }
  const f = fixture({clockedEntry: true, frameFallback: progress => Math.round(progress * RUNNER_APPROACH_LAST_FRAME) >= 30 ? 'loading' : 'ready'});
  try {
    f.player.update(1, true, {elapsedMs: 29 / 60 * 1000, now: 0});
    await Promise.resolve();
    f.approach.present(200 / 60);
    for (let i = 0; i < 30; i++) f.frame();
    assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 29);
    assert.equal(f.state().sampled, true, 'A remote decoded pose cannot spend an accumulated clock debt.');
  } finally {f.close();}
});

test('a committed unavailable-frame transfer finishes even when native presents a crossed frame during its fade', async () => {
  let failed = false, fades = 0;
  const f = fixture({clockedEntry: true, frameFallback: () => failed ? 'unavailable' : 'ready', onFramesUnavailable: () => fades++});
  try {
    f.player.update(1, true, {elapsedMs: 0, now: 0});
    await Promise.resolve();
    f.frame(10 / 60 * 1000);
    assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 10);
    failed = true;
    f.frame(1000 / 60);
    assert.equal(fades, 1);
    f.approach.present(11 / 60);
    f.frame(1000 / 60);
    assert.equal(f.state().sampled, true, 'A committed static transfer cannot claim a hidden HD surface mid-fade.');
    f.frame(150);
    assert.equal(f.state().phase, 'question');
    assert.equal(f.approach.paused, true);
  } finally {f.close();}
});

test('native progress and a stall fallback stay at the presented pose when currentTime advances alone', () => {
  const draws = [];
  const f = fixture({frameFallback(progress, reverse) {draws.push({progress, reverse});return 'ready';}});
  try {
    f.player.update(1, true);f.frame();
    f.approach.present(1);f.frame(0);
    const shown = 60 / RUNNER_APPROACH_LAST_FRAME;
    closeTo(f.state().progress, shown);
    f.approach.currentTime = 2;f.frame(50);
    closeTo(f.state().progress, shown);
    assert.equal(f.state().sampled, undefined);
    f.approach.currentTime = 3;f.frame(60);
    closeTo(f.state().progress, shown);
    assert.equal(f.state().sampled, true);
    assert.equal(f.approach.paused, true);
    closeTo(draws.at(-1).progress, shown);
    f.frame();
    assert.ok(f.state().progress > shown && f.state().progress < shown + .005);
  } finally {f.close();}
});

test('the HD grace keeps transient callback gaps on actual native frames through the endpoint', () => {
  const draws = [];
  const f = fixture({nativeStallGraceMs:400, frameFallback(progress) {draws.push(progress);return 'ready';}});
  try {
    f.player.update(1, true);f.frame();
    f.approach.present(32 / 60);f.frame(0);
    const held = f.state().progress;
    // The media clock alone cannot move the displayed camera, even during
    // a brief callback gap on a healthy high-resolution decoder.
    f.approach.currentTime = 2;
    for (let i = 0; i < 12; i++) f.frame(1000 / 60);
    closeTo(f.state().progress, held);
    assert.equal(f.state().sampled, undefined);
    assert.equal(f.approach.paused, false);
    assert.equal(draws.length, 0);
    // Recovery advances only on the frame actually presented. It does not
    // seek to the wall clock or increase playbackRate to catch up.
    f.approach.present(33 / 60);f.frame(1000 / 60);
    closeTo(f.state().progress, 33 / RUNNER_APPROACH_LAST_FRAME);
    assert.equal(f.approach.currentTime, 33 / 60);
    assert.equal(f.approach.playbackRate, 1);
    for (let frame = 34; frame <= RUNNER_APPROACH_LAST_FRAME; frame++) {
      f.approach.present(frame / 60);f.frame(1000 / 60);
    }
    assert.deepEqual(f.state(), {phase:'question', progress:1});
    assert.equal(draws.length, 0, 'A transient gap cannot commit the healthy native shot to a lower-resolution bank.');
  } finally {f.close();}
});

test('the HD grace still recovers a persistent native stall from the last presented pose', () => {
  const draws = [];
  const f = fixture({nativeStallGraceMs:400, frameFallback(progress) {draws.push(progress);return 'ready';}});
  try {
    f.player.update(1, true);f.frame();
    f.approach.present(32 / 60);f.frame(0);
    f.approach.currentTime = 3;
    for (let i = 0; i < 7; i++) f.frame(50);
    assert.equal(f.state().sampled, undefined);
    f.frame(50);
    assert.equal(f.state().sampled, true);
    assert.equal(f.approach.paused, true);
    closeTo(draws.at(-1), 32 / RUNNER_APPROACH_LAST_FRAME);
    f.frame();
    assert.ok(f.state().progress > 32 / RUNNER_APPROACH_LAST_FRAME);
    assert.ok(f.state().progress < 34 / RUNNER_APPROACH_LAST_FRAME, 'Recovery does not spend stalled wall time.');
  } finally {f.close();}
});

test('an explicit native error bypasses the HD grace immediately', () => {
  const f = fixture({nativeStallGraceMs:400, frameFallback:()=>'ready'});
  try {
    f.player.update(1, true);f.frame();
    f.approach.present(32 / 60);f.frame(0);
    f.approach.error = new Error('Native decode failed');
    f.approach.dispatchEvent(new Event('error'));
    assert.equal(f.state().sampled, true);
    closeTo(f.state().progress, 32 / RUNNER_APPROACH_LAST_FRAME);
    assert.equal(f.approach.paused, true);
  } finally {f.close();}
});

test('the HD final-frame grace keeps the actual native surface until its queued endpoint is presented', () => {
  const draws = [];
  const f = fixture({nativeStallGraceMs:400, frameFallback(progress) {draws.push(progress);return 'ready';}});
  try {
    f.player.update(1, true);f.frame();
    f.approach.present((RUNNER_APPROACH_LAST_FRAME - 1) / 60);f.frame(0);
    f.approach.ended = true;
    f.approach.dispatchEvent(new Event('ended'));
    for (let i = 0; i < 12; i++) f.frame(1000 / 60);
    assert.equal(f.state().sampled, undefined);
    assert.equal(f.state().phase, 'approach');
    assert.equal(draws.length, 0);
    f.approach.present(RUNNER_APPROACH_LAST_FRAME / 60);
    assert.deepEqual(f.state(), {phase:'question', progress:1});
    assert.equal(draws.length, 0);
  } finally {f.close();}
});

test('a loading late fallback keeps HD live and follows its recovered presentation before an atomic handover', () => {
  let ready = false;
  const draws = [];
  const f = fixture({frameFallback(progress) {draws.push(progress);return ready ? 'ready' : 'loading';}});
  try {
    f.player.update(1, true);f.frame();
    f.approach.present(1);f.frame(0);
    f.approach.currentTime = 3;f.frame(110);
    assert.equal(f.approach.paused, false);
    assert.equal(f.state().sampled, undefined);
    closeTo(f.state().progress, 60 / RUNNER_APPROACH_LAST_FRAME);
    f.approach.present(61 / 60);f.frame();
    closeTo(f.state().progress, 61 / RUNNER_APPROACH_LAST_FRAME);
    assert.equal(f.state().sampled, undefined);
    assert.equal(f.approach.paused, false);
    ready = true;f.frame(110);
    closeTo(draws.at(-1), 61 / RUNNER_APPROACH_LAST_FRAME);
    closeTo(f.state().progress, 61 / RUNNER_APPROACH_LAST_FRAME);
    assert.equal(f.state().sampled, true);
    assert.equal(f.approach.paused, true);
    assert.ok(f.states.every((state, i) => !i || state.progress >= f.states[i - 1].progress));
  } finally {f.close();}
});

test('an early native ended event completes moving frames from the visible pose before showing the question', () => {
  const draws = [];
  const f = fixture({frameFallback(progress) {draws.push(progress);return 'ready';}});
  try {
    f.player.update(1, true);f.frame();
    f.approach.present(1.5);f.frame(0);
    f.approach.present(91 / 60); // Presented after the last animation update.
    f.approach.currentTime = f.approach.duration;
    f.approach.ended = true;
    f.approach.dispatchEvent(new Event('ended'));
    assert.equal(f.state().phase, 'approach');
    assert.equal(f.state().sampled, true);
    closeTo(f.state().progress, 91 / RUNNER_APPROACH_LAST_FRAME);
    closeTo(draws.at(-1), 91 / RUNNER_APPROACH_LAST_FRAME);
    for (let i = 0; i < 100; i++) f.frame();
    assert.equal(f.state().phase, 'approach');
    for (let i = 0; i < RUNNER_APPROACH_LAST_FRAME-91-100+2; i++) f.frame();
    assert.equal(f.state().phase, 'question');
  } finally {f.close();}
});

test('reverse playback also ignores an advancing media clock until its frame is presented', () => {
  const draws = [];
  const f = fixture({withReturn: true, frameFallback(progress, reverse) {draws.push({progress, reverse});return 'ready';}});
  try {
    f.player.holdQuestion();f.player.update(0, true);
    f.reverseApproach.present(2);f.frame(0);
    const shown = 1 - 120 / RUNNER_APPROACH_LAST_FRAME;
    closeTo(f.state().progress, shown);
    f.reverseApproach.currentTime = 4;f.frame(50);
    closeTo(f.state().progress, shown);
    f.frame(60);
    closeTo(f.state().progress, shown);
    assert.equal(f.state().sampled, true);
    assert.equal(f.state().direction, 'reverse');
    assert.equal(draws.at(-1).reverse, true);
    closeTo(draws.at(-1).progress, shown);
  } finally {f.close();}
});

test('a dequeued presentation from before a top reset cannot clear the replay callback handle', () => {
  const f = fixture({clockedEntry: true, frameFallback: () => 'ready'});
  try {
    f.player.update(1, true, {elapsedMs: 0, now: 0});
    const stale = [...f.approach.presented.values()][0];
    f.player.reset();
    f.player.update(1, true, {elapsedMs: 0, now: 0});
    assert.equal(f.approach.presented.size, 1);
    stale(0, {mediaTime: 1});
    f.player.reset();
    assert.equal(f.approach.presented.size, 0, 'Reset must still cancel the newer presentation callback.');
    assert.deepEqual(f.state(), {phase: 'hero', progress: 0});
  } finally {f.close();}
});

test('a captured reverse seeks the exact mirrored source frame, including the two endpoint neighborhoods', () => {
  for (const frame of [1, 60, RUNNER_APPROACH_LAST_FRAME-2, RUNNER_APPROACH_LAST_FRAME]) {
    const f = fixture({withReturn: true, frameFallback: () => 'ready'});
    try {
      f.player.update(1, true);f.frame();
      f.approach.present(frame / 60);f.frame(0);
      f.player.update(0, true);
      closeTo(f.reverseApproach.currentTime, (RUNNER_APPROACH_LAST_FRAME - frame) / 60);
      assert.equal(f.state().phase, 'approach');
      assert.equal(f.state().direction, 'reverse');
      closeTo(f.state().progress, frame / RUNNER_APPROACH_LAST_FRAME);
      f.reverseApproach.present((RUNNER_APPROACH_LAST_FRAME - frame) / 60);f.frame(0);
      closeTo(f.state().progress, frame / RUNNER_APPROACH_LAST_FRAME);
    } finally {f.close();}
  }
});

test('the approach keeps native cadence and advances exactly sixty fallback source frames per second', () => {
  assert.equal(RUNNER_APPROACH_PLAYBACK_RATE, 1);
  assert.equal(RUNNER_CAMERA_PLAYBACK_RATE, 1.2, 'The existing lighting rate stays independent.');
  for (const hz of [30, 60, 120]) {
    const f = fixture({withReturn: true, clockedEntry: true, frameFallback: () => 'ready'});
    try {
      f.approach.error = new Error('Use the genuine frame fallback');
      f.player.update(1, true, {elapsedMs: 0, now: 0});
      for (let i = 0; i < hz; i++) f.frame(1000 / hz);
      assert.equal(Math.round(f.state().progress * RUNNER_APPROACH_LAST_FRAME), 60);
      assert.equal(f.state().sampled, true);
      assert.equal(f.approach.playbackRate, 1);
      assert.equal(f.reverseApproach.playbackRate, 1);
    } finally {f.close();}
  }
});


test('the actual final movie frame pauses before ended without changing to sampled frames',()=>{
 const requested=[],f=fixture({frameFallback(p){requested.push(p);return 'ready';}});
 try{
  f.player.update(1,true);f.frame();
  f.approach.present(298/60);f.frame();
  assert.equal(f.state().phase,'approach');
  f.approach.present(299/60);
  assert.deepEqual(f.state(),{phase:'question',progress:1});
  assert.equal(f.approach.paused,true);assert.ok(!f.approach.ended);
  assert.equal(requested.length,0);
 }finally{f.close();}
});

test('ended just ahead of the final compositor callback preserves the healthy video surface',()=>{
 const requested=[],f=fixture({frameFallback(p){requested.push(p);return 'ready';}});
 try{
  f.player.update(1,true);f.frame();
  f.approach.present(298/60);f.frame();
  f.approach.ended=true;f.approach.dispatchEvent(new Event('ended'));f.frame();
  assert.equal(f.state().phase,'approach');assert.ok(!f.state().sampled);
  assert.equal(requested.length,0);
  f.approach.present(299/60);
  assert.deepEqual(f.state(),{phase:'question',progress:1});
  assert.equal(requested.length,0);
 }finally{f.close();}
});
