import assert from 'node:assert/strict';
import test from 'node:test';
import {createRunnerTriggerPlayer, RUNNER_CAMERA_PLAYBACK_RATE} from '../components/story/runner-trigger-player.ts';

const duration = 148 * 1000 / (60 * RUNNER_CAMERA_PLAYBACK_RATE);
const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} should equal ${expected}`);

function fixture({withReturn = false, frameFallback, onFramesUnavailable} = {}) {
  const originals = [globalThis.document, globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  const doc = Object.assign(new EventTarget(), {hidden: false});
  const pending = new Map();
  let id = 0, now = 0;
  globalThis.document = doc;
  globalThis.requestAnimationFrame = cb => {pending.set(++id, cb); return id;};
  globalThis.cancelAnimationFrame = key => pending.delete(key);

  class Video extends EventTarget {
    currentSrc = 'approach.mp4';
    duration = 4.583;
    readyState = 4;
    currentTime = 0;
    seekable = {length: 1, start: () => 0, end: () => this.duration};
    paused = true;
    starts = 0;
    pause() {this.paused = true;}
    async play() {this.starts++; this.paused = false;}
  }

  const approach = new Video();
  const reverseApproach = withReturn ? new Video() : undefined;
  const states = [];
  const player = createRunnerTriggerPlayer(approach, state => states.push(state), {reverseApproach, frameFallback, onFramesUnavailable});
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
    f.approach.dispatchEvent(new Event('ended'));
    f.player.update(2, true);
    f.frame(10000);
    assert.equal(f.state().phase, 'question');
    f.player.update(0, true);
    assert.deepEqual(f.state(), {phase: 'approach', progress: 1, direction: 'reverse'});
    assert.equal(f.reverseApproach.starts, 1);
    f.reverseApproach.currentTime = f.reverseApproach.duration / 2;
    f.frame();
    closeTo(f.state().progress, .5);
    assert.equal(f.approach.paused, true);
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
    closeTo(f.state().progress, last);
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
    assert.ok(f.state().progress > .38 && f.state().progress < .41);
    for (let i = 0; i < 190; i++) f.frame();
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
      assert.equal(f.approach.playbackRate, 1.2);
      assert.equal(f.reverseApproach.playbackRate, 1.2);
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
