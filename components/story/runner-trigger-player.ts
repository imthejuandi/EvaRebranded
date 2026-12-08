import {RUNNER_APPROACH_LAST_FRAME,RUNNER_APPROACH_DURATION} from './runner-approach-clock.ts';

export const RUNNER_CAMERA_PLAYBACK_RATE = 1.2;
export const RUNNER_APPROACH_PLAYBACK_RATE = 1;

export type RunnerTriggerState = {
  phase: 'hero' | 'approach' | 'question' | 'backlight' | 'evidence';
  progress: number;
  direction?: 'forward' | 'reverse';
  sampled?: true;
};

type Request = 0 | 1 | 2;
type Track = 'approach' | 'approach-return';
type BacklightPlayback = {
  advance(from: number, next: number, reverse: boolean): number;
  pause(): void;
  reset(): void;
};
type FrameFallback = (progress: number, reverse: boolean) => 'ready' | 'loading' | 'unavailable';
type EntryClock = {elapsedMs: number; now: number};

const UNAVAILABLE_TRACK_MS = 3600;
const STALLED_TRACK_MS = 2400;
const APPROACH_SECONDS = RUNNER_APPROACH_DURATION;
// Match the authored lighting shot when advancing its decoded frame fallback.
const APERTURE_MS = 148 * 1000 / (60 * RUNNER_CAMERA_PLAYBACK_RATE);

/** Scroll requests a beat; presented footage owns the camera and the synced copy. */
export function createRunnerTriggerPlayer(
  approach: HTMLVideoElement,
  onTick: (state: RunnerTriggerState) => void,
  {reverseApproach, frameFallback, clockedEntry = false, onFramesUnavailable, backlight, nativeStallGraceMs = 100, nativeEndpointReady}: {reverseApproach?: HTMLVideoElement; frameFallback?: FrameFallback; clockedEntry?: boolean | (() => boolean); onFramesUnavailable?: () => void; backlight?: BacklightPlayback; nativeStallGraceMs?: number; nativeEndpointReady?: (reverse:boolean)=>boolean} = {},
): {update(request: Request, visible: boolean, entry?: EntryClock): void; holdQuestion(): void; reset(): void; dispose(): void} {
  // A high-resolution decoder can briefly miss a compositor callback while
  // remaining healthy. Keep its actually presented frame on glass rather
  // than permanently replacing it with the smaller recovery bank. Explicit
  // media errors still recover immediately; real stalls remain bounded.
  const nativeStallGrace = Number.isFinite(nativeStallGraceMs)
    ? Math.max(100, Math.min(nativeStallGraceMs, STALLED_TRACK_MS)) : 100;
  const tracks: Array<readonly [Track, HTMLVideoElement]> = [['approach', approach]];
  if (reverseApproach) tracks.push(['approach-return', reverseApproach]);
  const clip = (track: Track) => track === 'approach' ? approach : reverseApproach!;
  for (const [, video] of tracks) {
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.defaultPlaybackRate = RUNNER_APPROACH_PLAYBACK_RATE;
    video.playbackRate = RUNNER_APPROACH_PLAYBACK_RATE;
    video.loop = false;
  }

  let desired: Request = 0, previousRequest: Request = 0;
  let visible = false, disposed = false;
  let state: RunnerTriggerState = {phase: 'hero', progress: 0};
  let lastSent: RunnerTriggerState | undefined;
  let active: Track | undefined;
  let playbackEpoch = 0, pendingEpoch = -1;
  let cancelReturnLoad: (() => void) | undefined;
  let raf: number | undefined, previousClock: number | undefined;
  let stagnant = 0, previousTime = 0, pendingReverseFrame = false, sampling = false;
  let waitingForSheet = 0, fadingToStill = false;
  let enteringOnFrames = false, entryHeld = false, entrySeekAt = -Infinity;
  // The hidden entry decoder is allowed the same three-frame lead as its
  // catch-up seek. Its due time must keep moving if the next atlas is late,
  // without allowing a distant decoded pose to jump the displayed camera.
  let entryDueProgress = 0;
  let presentedTime = -1, entryCallback = 0, presentationSerial = 0, seenPresentation = 0;
  let callbackTrack: Track | undefined, nativeEnded = false;
  let waitingForNativeEndpoint=false,nativeEndpointWait=0;
  let pendingFrames: {track: Track; from: number; forced: boolean; waiting: number} | undefined;

  // This optional proof belongs to the actual primary pixels. It is consulted
  // only on native terminal paths; it never advances the presentation clock.
  const nativeEndpointConfirmed=(track:Track)=>{
    if(!nativeEndpointReady||sampling||active!==track)return false;
    const video=clip(track);
    if(video.error||video.seeking||video.readyState<2)return false;
    try{return nativeEndpointReady(track==='approach-return')===true;}catch{return false;}
  };
  const nativeTerminal=(track:Track)=>{
    const video=clip(track),duration=Number.isFinite(video.duration)&&video.duration>0?video.duration:APPROACH_SECONDS;
    const time=typeof video.requestVideoFrameCallback==='function'?presentedTime:video.currentTime;
    return nativeEnded||video.ended||time>=duration-1/60-.002;
  };
  const waitForNativeEndpoint=()=>{
    if(!waitingForNativeEndpoint){waitingForNativeEndpoint=true;nativeEndpointWait=0;}
  };

  const cancelPresentation = () => {
    if (entryCallback && callbackTrack) clip(callbackTrack).cancelVideoFrameCallback(entryCallback);
    entryCallback = 0;callbackTrack = undefined;
  };
  const watchPresentation = (track: Track) => {
    const video = clip(track), epoch = playbackEpoch;
    if (active !== track || entryCallback || typeof video.requestVideoFrameCallback !== 'function') return;
    callbackTrack = track;
    entryCallback = video.requestVideoFrameCallback((_, metadata) => {
      if (active !== track || playbackEpoch !== epoch || disposed) return;
      entryCallback = 0;
      if (presentedTime < 0 || Math.abs(metadata.mediaTime - presentedTime) > 1 / 300) presentationSerial++;
      presentedTime = metadata.mediaTime;
      // Freeze the actual final movie frame before `ended` can change its
      // compositor surface or start a lower-resolution fallback.
      if(!sampling&&!video.seeking&&video.readyState>=2&&Math.round(presentedTime*60)>=RUNNER_APPROACH_LAST_FRAME){
        if(!nativeEndpointReady||nativeEndpointConfirmed(track)){finish(track);return;}
        waitForNativeEndpoint();
      }
      // A decoded frame may be ahead of the source clock after a catch-up
      // seek. Park it behind the moving cells until that exact frame is due.
      if (enteringOnFrames && track === 'approach' && Math.round(presentedTime * 60) > Math.round(state.progress * RUNNER_APPROACH_LAST_FRAME)) {
        entryHeld = true;
        pause(approach);
      }
      watchPresentation(track);
      schedule();
    });
  };

  const canPlayNow = () => visible && !document.hidden && !disposed;
  const tell = (phase: RunnerTriggerState['phase'], progress: number, direction?: RunnerTriggerState['direction']) => {
    state = direction ? {phase, progress, direction} : {phase, progress};
    if (sampling && phase === 'approach') state.sampled = true;
    if (lastSent?.phase === phase && lastSent.sampled === state.sampled && lastSent.direction === direction && Math.abs(lastSent.progress - progress) < .001) return;
    lastSent = state;
    onTick(state);
  };
  const cancel = () => {
    if (raf !== undefined) cancelAnimationFrame(raf);
    raf = undefined;
    previousClock = undefined;
  };
  const pause = (video: HTMLVideoElement) => {
    if (!video.paused) video.pause();
  };
  const stop = () => {
    cancelReturnLoad?.();
    cancelReturnLoad = undefined;
    playbackEpoch++;
    pendingEpoch = -1;
    active = undefined;
    sampling = false;
    enteringOnFrames = entryHeld = false;
    entryDueProgress = 0;
    presentedTime = -1;
    presentationSerial = seenPresentation = 0;
    nativeEnded = false;
    waitingForNativeEndpoint=false;nativeEndpointWait=0;
    pendingFrames = undefined;
    entrySeekAt = -Infinity;
    cancelPresentation();
    waitingForSheet = 0;
    fadingToStill = false;
    pendingReverseFrame = false;
    for (const [, video] of tracks) pause(video);
  };
  const rewind = (video: HTMLVideoElement) => {
    if (video.currentTime < 1/48) return;
    try {
      video.currentTime = 0;
    } catch {
      // If the source was revoked, its replacement will already start at zero.
    }
  };

  function finish(track: Track) {
    if (disposed || active !== track) return;
    stop();
    if (track === 'approach-return') tell('hero', 0);
    else tell('question', 1);
    schedule();
  }

  function visibleProgress(track: Track) {
    if (!sampling && active === track && presentedTime >= 0 && typeof clip(track).requestVideoFrameCallback === 'function') {
      const progress = Math.min(1, Math.max(0, Math.round(presentedTime * 60) / RUNNER_APPROACH_LAST_FRAME));
      return track === 'approach-return' ? Math.min(state.progress, 1 - progress) : Math.max(state.progress, progress);
    }
    return state.progress;
  }

  function useFrames(track: Track, from = visibleProgress(track), forced = true) {
    if(nativeEndpointReady&&!sampling&&active===track&&nativeTerminal(track)){
      if(nativeEndpointConfirmed(track)){finish(track);return;}
      waitForNativeEndpoint();
      if(!clip(track).error&&nativeEndpointWait<nativeStallGrace){schedule();return;}
    }
    if (!frameFallback) {
      if(nativeEndpointReady){
        // A strict native proof cannot silently become a metadata-only finish
        // when no moving recovery source exists. Signal the static transfer.
        sampling=true;onFramesUnavailable?.();
        tell('approach',from,track==='approach-return'?'reverse':undefined);
      }
      finish(track); return;
    }
    const status = frameFallback(from, track === 'approach-return');
    if (status === 'loading' || (status === 'unavailable' && !forced)) {
      const waiting = pendingFrames?.track === track ? pendingFrames.waiting : 0;
      pendingFrames = {track, from, forced, waiting};
      if (!active) active = track;
      schedule();
      return;
    }
    pause(clip(track));
    playbackEpoch++;
    pendingEpoch = -1;
    active = track;
    sampling = true;
    enteringOnFrames = entryHeld = false;
    cancelPresentation();
    pendingFrames = undefined;
    waitingForSheet = 0;
    if (status === 'unavailable') {fadingToStill = true;onFramesUnavailable?.();}
    tell('approach', from, track === 'approach-return' ? 'reverse' : undefined);
    schedule();
  }

  function resume() {
    if (!active || (sampling && !enteringOnFrames) || entryHeld || pendingFrames?.forced || nativeEnded || cancelReturnLoad || !canPlayNow()) return;
    const track = active, video = clip(track), epoch = playbackEpoch;
    if (video.error || video.ended || !video.paused || video.seeking || (!video.currentSrc && !video.getAttribute('src')) || pendingEpoch === epoch) return;
    pendingEpoch = epoch;
    try {
      void video.play().then(() => {
        if (playbackEpoch !== epoch || active !== track || disposed) {
          if (active !== track || sampling) pause(video);
          return;
        }
        pendingEpoch = -1;
        if (!canPlayNow()) pause(video);
      }, (error: unknown) => {
        if (playbackEpoch !== epoch || active !== track || disposed) return;
        pendingEpoch = -1;
        if (!canPlayNow()) return;
        if (error instanceof DOMException && error.name === 'AbortError') return;
        if (error instanceof DOMException && error.name === 'NotSupportedError' && !video.currentSrc) return;
        useFrames(track);
      });
    } catch {
      useFrames(track);
    }
  }

  function beginApproach(entry?: EntryClock) {
    stop();
    active = 'approach';
    previousTime = 0;
    stagnant = 0;
    rewind(approach);
    if ((typeof clockedEntry === 'function' ? clockedEntry() : clockedEntry) && frameFallback) {
      // The last preroll cell is camera frame zero. Continue its source
      // clock on decoded cells while the HD decoder starts behind them.
      enteringOnFrames = sampling = true;
      const progress = Math.min(1, (entry?.elapsedMs ?? 0) * RUNNER_APPROACH_PLAYBACK_RATE / (RUNNER_APPROACH_LAST_FRAME / 60 * 1000));
      entryDueProgress = progress;
      previousClock = entry?.now ?? performance.now();
      frameFallback(progress, false);
      tell('approach', progress);
      watchPresentation('approach');
      if (approach.error) useFrames('approach', progress);
      else resume();
      schedule();
      return;
    }
    tell('approach', 0);
    watchPresentation('approach');
    if (approach.error || (frameFallback && approach.readyState < 2)) useFrames('approach', 0);
    else resume();
  }

  function returnToHero(from: number) {
    cancel();
    stop();
    const video = reverseApproach;
    const duration = video?.duration ?? 0;
    const frameClock = Boolean(video && typeof video.requestVideoFrameCallback === 'function');
    const sourceFrame = Math.min(RUNNER_APPROACH_LAST_FRAME, Math.max(0, Math.round(from * RUNNER_APPROACH_LAST_FRAME)));
    const atHero = frameClock ? sourceFrame === 0 : from <= 1/120;
    if (frameClock) from = sourceFrame / RUNNER_APPROACH_LAST_FRAME;
    if (video && frameFallback && !atHero && (video.error || video.readyState < 2 || !Number.isFinite(duration))) {
      useFrames('approach-return', from);
      return;
    }
    if (!video || video.error || atHero) { tell('hero', 0); return; }
    const fromEnd = frameClock ? sourceFrame === RUNNER_APPROACH_LAST_FRAME : from >= 1 - 1/120;
    if (!fromEnd && (video.readyState < 2 || !Number.isFinite(duration) || duration <= 0)) {
      // Keep the forward frame on glass until we can decode its matching return.
      const retry = () => returnToHero(from);
      const fail = () => {stop(); tell('hero', 0);};
      const timeout = setTimeout(fail, UNAVAILABLE_TRACK_MS);
      cancelReturnLoad = () => {
        clearTimeout(timeout);
        video.removeEventListener('loadeddata', retry);
        video.removeEventListener('error', fail);
      };
      active = 'approach-return';
      video.addEventListener('loadeddata', retry, {once: true});
      video.addEventListener('error', fail, {once: true});
      video.preload = 'auto';
      return;
    }
    const position = fromEnd ? 0 : frameClock ? (RUNNER_APPROACH_LAST_FRAME - sourceFrame) / 60 : (1 - from) * duration;
    if (position > 1/120 && !Array.from({length: video.seekable.length}, (_, i) => i)
      .some(i => video.seekable.start(i) <= position && video.seekable.end(i) >= position)) {
      if (frameFallback) useFrames('approach-return', from); else tell('hero', 0);
      return;
    }
    try {
      if (Math.abs(video.currentTime - position) > 1/120) video.currentTime = position;
    } catch {
      if (frameFallback) useFrames('approach-return', from); else tell('hero', 0);
      return;
    }
    active = 'approach-return';
    previousTime = position;
    stagnant = 0;
    pendingReverseFrame = video.seeking || video.readyState < 2;
    if (!pendingReverseFrame) tell('approach', from, 'reverse');
    watchPresentation('approach-return');
    resume();
    schedule();
  }

  function tick(now: number) {
    raf = undefined;
    if (cancelReturnLoad || !canPlayNow()) return;
    const delta = previousClock === undefined ? 0 : Math.max(0, now - previousClock);
    previousClock = now;
    if (!active && state.phase === 'hero' && desired >= 1) beginApproach();
    else if (state.phase === 'question' && desired === 2) tell('backlight', 0, 'forward');
    else if (state.phase === 'backlight') {
      const direction = state.direction === 'reverse' ? -1 : 1;
      const next = Math.max(0, Math.min(1, state.progress + direction * delta / APERTURE_MS));
      const position = backlight?.advance(state.progress, next, direction < 0) ?? next;
      if (position >= 1 - 1e-9 && direction > 0) tell('evidence', 1);
      else if (position <= 1e-9 && direction < 0) tell('question', 1);
      else tell('backlight', position, state.direction);
    }

    if (active && sampling && frameFallback) {
      const reverse = active === 'approach-return';
      // Respect real shot duration even on a low-refresh display. A delayed
      // sheet holds its own presentation clock below and never accrues debt.
      const increment = Math.min(180, delta) * RUNNER_APPROACH_PLAYBACK_RATE / (RUNNER_APPROACH_LAST_FRAME / 60 * 1000);
      const next = Math.max(0, Math.min(1, state.progress + (reverse ? -increment : increment)));
      const currentFrame = Math.round(state.progress * RUNNER_APPROACH_LAST_FRAME), nextFrame = Math.round(next * RUNNER_APPROACH_LAST_FRAME);
      const decodedFrame = Math.round(presentedTime * 60);
      if (enteringOnFrames) entryDueProgress = Math.min(
        state.progress + 3 / RUNNER_APPROACH_LAST_FRAME,
        Math.max(entryDueProgress, state.progress) + increment,
      );
      const entryDueFrame = Math.max(nextFrame, Math.floor(entryDueProgress * RUNNER_APPROACH_LAST_FRAME + 1e-6));
      if (enteringOnFrames && !fadingToStill && decodedFrame > 8 && decodedFrame >= currentFrame && decodedFrame <= entryDueFrame && !approach.seeking) {
        // Native may have presented one of the source frames crossed by this
        // refresh or its bounded entry lead. Claim it when genuinely due,
        // before asking for an unready sheet. A late atlas must not keep an
        // already-decoded matching pose parked behind the last visible cell.
        enteringOnFrames = sampling = entryHeld = false;
        previousTime = presentedTime;
        seenPresentation = presentationSerial;
        stagnant = 0;
        tell('approach', decodedFrame / RUNNER_APPROACH_LAST_FRAME);
        resume();
      } else if (fadingToStill) {
        waitingForSheet += delta;
        if (waitingForSheet >= 160) finish(active);
      } else {
        const status = frameFallback(next, reverse);
        if (status === 'ready') {
          waitingForSheet = 0;
          if (next === (reverse ? 0 : 1)) finish(active);
          else {
            tell('approach', next, reverse ? 'reverse' : undefined);
            if (enteringOnFrames) {
              if (entryHeld && decodedFrame < nextFrame) {entryHeld = false;resume();}
              const target = nextFrame / 60;
              if (!entryHeld && nextFrame > 8 && approach.readyState >= 2 && !approach.seeking &&
                  target - approach.currentTime > 2 / 60 && now - entrySeekAt > 160) {
                // Only the hidden decoder seeks. The visible source clock
                // never stops, restarts or jumps to cover decoder startup.
                entrySeekAt = now;
                try {approach.currentTime = Math.min(target + 3 / 60, approach.duration - 1 / 60);} catch {}
              }
              resume();
            }
          }
        } else {
          // Keep both camera and type on the last frame the decoder actually supplied.
          waitingForSheet += delta;
          if (status === 'unavailable' || waitingForSheet > UNAVAILABLE_TRACK_MS) {
            waitingForSheet = 0;
            fadingToStill = true;
            onFramesUnavailable?.();
          }
        }
      }
    } else if (active) {
      const track = active, video = clip(track);
      const frameClock = typeof video.requestVideoFrameCallback === 'function';
      const time = frameClock ? presentedTime : video.currentTime;
      const moved = time >= 0 && (frameClock ? presentationSerial !== seenPresentation : time > previousTime + 1/300);
      if (moved) {
        previousTime = time;
        seenPresentation = presentationSerial;
        stagnant = 0;
        if (pendingFrames && !pendingFrames.forced) pendingFrames = undefined;
      } else {
        stagnant += Math.min(delta, 125);
      }
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : APPROACH_SECONDS;
      const complete = time >= duration - 1 / 60 - .002;
      const terminal=Boolean(nativeEnded||video.ended||complete);
      let pixelEndpoint=false,awaitingPixelEndpoint=false,rejectedPixelEndpoint=false;
      if(nativeEndpointReady&&terminal){
        pixelEndpoint=nativeEndpointConfirmed(track);
        if(!pixelEndpoint){
          waitForNativeEndpoint();nativeEndpointWait+=Math.min(delta,125);
          awaitingPixelEndpoint=!video.error&&nativeEndpointWait<nativeStallGrace;
          rejectedPixelEndpoint=!awaitingPixelEndpoint;
        }
      }
      if ((!nativeEndpointReady||!terminal) && !video.seeking && video.readyState >= 2 && time >= 0) {
        const progress = Math.min(1, Math.max(0, frameClock ? Math.round(time * 60) / RUNNER_APPROACH_LAST_FRAME : time / duration));
        if (track === 'approach-return') {
          const priorProgress = pendingReverseFrame ? 1 : state.progress;
          pendingReverseFrame = false;
          tell('approach', Math.min(priorProgress, 1 - progress), 'reverse');
        } else {
          tell('approach', Math.max(state.progress, progress));
        }
        resume();
      }
      const awaitingFinal=!nativeEndpointReady&&frameClock&&nativeEnded&&!video.error&&video.readyState>=2
        &&time>=(RUNNER_APPROACH_LAST_FRAME-1)/60-.002&&!complete&&stagnant<nativeStallGrace;
      if (pixelEndpoint||(!nativeEndpointReady&&((frameClock&&complete)||((nativeEnded||video.ended)&&(!frameClock||complete))))) finish(track);
      else if(awaitingPixelEndpoint||awaitingFinal) schedule();
      else if (rejectedPixelEndpoint || pendingFrames?.forced || nativeEnded || video.ended || video.error ||
          (frameFallback && stagnant >= nativeStallGrace && (typeof clockedEntry !== 'function' || clockedEntry()))) {
        useFrames(track, state.phase === 'approach' ? state.progress : pendingFrames?.from ?? state.progress,
          Boolean(rejectedPixelEndpoint||pendingFrames?.forced || nativeEnded || video.ended || video.error));
        if (pendingFrames) {
          pendingFrames.waiting += delta;
          if (pendingFrames.waiting > UNAVAILABLE_TRACK_MS) {
            const from = pendingFrames.from;
            pendingFrames = undefined;
            pause(video);cancelPresentation();
            sampling = true;enteringOnFrames = false;fadingToStill = true;waitingForSheet = 0;
            onFramesUnavailable?.();tell('approach', from, track === 'approach-return' ? 'reverse' : undefined);
          }
        }
      } else if (stagnant >= (previousTime > 0 ? STALLED_TRACK_MS : UNAVAILABLE_TRACK_MS)) {
        if(nativeEndpointReady)useFrames(track,state.progress,true);
        else finish(track);
      }
    }
    schedule();
  }

  function schedule() {
    const needed = active !== undefined || state.phase === 'backlight' || (state.phase === 'hero' && desired >= 1)
      || (state.phase === 'question' && desired === 2);
    if (raf === undefined && canPlayNow() && needed) raf = requestAnimationFrame(tick);
  }

  function update(request: Request, isVisible: boolean, entry?: EntryClock) {
    if (disposed) return;
    visible = isVisible;
    const freshEvidence = request === 2 && previousRequest !== 2;
    previousRequest = request;
    if (request === 0 && active !== 'approach-return') {
      if (reverseApproach && (state.phase === 'question' || state.phase === 'approach') && desired !== 0) {
        desired = 0;
        returnToHero(state.phase === 'question' ? 1 : visibleProgress('approach'));
        return;
      }
      if (desired !== 0 || state.phase !== 'hero' || active !== undefined) {
        cancel();
        stop();
        for (const [, video] of tracks) rewind(video);
      }
      desired = 0;
      tell('hero', 0);
      return;
    }
    if (active !== 'approach-return') {
      if (request === 1) {
        desired = 1;
        if (state.phase === 'evidence' || (state.phase === 'backlight' && state.direction === 'forward')) {
          previousClock = undefined;
          tell('backlight', state.progress, 'reverse');
        }
      } else if (freshEvidence && (state.phase === 'question' || (state.phase === 'backlight' && state.direction === 'reverse'))) {
        desired = 2;
        if (state.phase === 'backlight') {
          previousClock = undefined;
          tell('backlight', state.progress, 'forward');
        }
      } else if (desired === 0) {
        // A gesture that began at the hero may only start the approach.
        desired = 1;
      }
    }
    if (frameFallback && !active && desired >= 1 && state.phase === 'hero' && canPlayNow()) beginApproach(entry);
    wake();
  }

  function wake() {
    if (!canPlayNow()) {
      backlight?.pause();
      if (active) pause(clip(active));
      cancel();
      return;
    }
    resume();
    schedule();
  }

  const ended = tracks.map(([track, video]) => ({video, end: () => {
    if (active !== track || sampling) return;
    nativeEnded = true;
    if(nativeEndpointReady){
      if(nativeEndpointConfirmed(track)){finish(track);return;}
      waitForNativeEndpoint();schedule();return;
    }
    const time = typeof video.requestVideoFrameCallback === 'function' ? presentedTime : video.currentTime;
    if (time >= video.duration - 1 / 60 - .002) finish(track);
    // A final compositor callback can be queued just behind ended. Keep the
    // healthy movie visible for that callback; an early-ended moving shot
    // still completes through the frame bank immediately.
    else if(typeof video.requestVideoFrameCallback==='function'&&!video.error&&video.readyState>=2
      &&time>=(RUNNER_APPROACH_LAST_FRAME-1)/60-.002){stagnant=0;schedule();}
    else {useFrames(track, visibleProgress(track));schedule();}
  },
    fail: () => {if (active === track && !sampling) useFrames(track);}}));
  for (const {video, end, fail} of ended) {
    video.addEventListener('ended', end);
    video.addEventListener('error', fail);
    video.addEventListener('loadeddata', wake);
  }
  document.addEventListener('visibilitychange', wake);
  return {
    update,
    reset() {
      if (disposed) return;
      cancel();
      stop();
      backlight?.reset();
      for (const [, video] of tracks) rewind(video);
      desired = 0;
      previousRequest = 0;
      stagnant = 0;
      previousTime = 0;
      lastSent = undefined;
      tell('hero', 0);
    },
    holdQuestion() {
      if (disposed) return;
      stop();
      cancel();
      desired = 1;
      tell('question', 1);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancel();
      stop();
      for (const {video, end, fail} of ended) {
        video.removeEventListener('ended', end);
        video.removeEventListener('error', fail);
        video.removeEventListener('loadeddata', wake);
      }
      document.removeEventListener('visibilitychange', wake);
    },
  };
}
