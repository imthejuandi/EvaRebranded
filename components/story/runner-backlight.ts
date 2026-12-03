import {RUNNER_CAMERA_PLAYBACK_RATE} from './runner-trigger-player';

// Both directions were exported from the same 148-frame, 60 Hz lighting shot.
const FRAMES = 148;
const LAST = FRAMES - 1;
// If drawing the first sheet after a turn blocks the main thread, resume
// from the last presented image at the next paint instead of repaying a stall
// in one frame. Ordinary 12–120 Hz screens still play at the filmed speed.
const MAX_SAMPLED_STEP = 5 / (FRAMES - 1);
type Direction = 'forward' | 'reverse';
type Source = 'video' | 'frames' | 'still';

export function createRunnerBacklight(
  canvas: HTMLCanvasElement, forward: HTMLVideoElement, backward: HTMLVideoElement,
  final: HTMLImageElement, format: 'desktop' | 'mobile',
) {
  for (const video of [forward, backward]) {
    video.defaultPlaybackRate = RUNNER_CAMERA_PLAYBACK_RATE;
    video.playbackRate = RUNNER_CAMERA_PLAYBACK_RATE;
  }
  const ctx = canvas.getContext('2d', {alpha: false});
  const cellWidth = format === 'desktop' ? 640 : 366;
  const cellHeight = format === 'desktop' ? 360 : 405;
  const cache = new Map<number, HTMLImageElement>();
  let direction: Direction | undefined, source: Source = 'video', serial = 0;
  let lastDrawn = -1, drawnFrom: Source | undefined, presented = -1, callback = 0;
  let lastMovement = 0, awaitingSheet = -1, sheetSince = 0, starting = false;
  const currentVideo = () => direction === 'reverse' ? backward : forward;

  function sheet(index: number) {
    let image = cache.get(index);
    if (!image) {
      image = new Image();
      image.decoding = 'async';
      image.src = '/art/runner-scroll/backlight-frames/' + format + '/' + String(index).padStart(2, '0') + '.webp';
      cache.set(index,image);
      void image.decode().catch(() => {});
    }
    return image;
  }

  function pause() {
    const video = currentVideo();
    if (callback) video.cancelVideoFrameCallback?.(callback);
    callback = 0;
    serial++;
    starting = false;
    if (!video.paused) video.pause();
    lastMovement = performance.now();
    sheetSince = lastMovement;
  }

  function startNative() {
    const video = currentVideo();
    if (starting || !video.paused || video.ended || video.seeking) return;
    const token = serial;
    starting = true;
    if (typeof video.requestVideoFrameCallback === 'function' && !callback) {
      const capture = (_: number, frame: VideoFrameCallbackMetadata) => {
        if (serial !== token) return;
        presented = Math.max(0,Math.min(LAST,Math.round(frame.mediaTime*60)));
        callback = video.requestVideoFrameCallback(capture);
      };
      callback=video.requestVideoFrameCallback(capture);
    }
    void video.play().then(() => {
      if (serial === token) starting = false;
    }, () => {
      if (serial !== token) return;
      pause();
      source = 'frames';
    });
  }

  function choose(next: Direction, from: number) {
    pause();
    direction=next;
    presented=-1;
    lastMovement=performance.now();
    awaitingSheet=-1;
    const video=currentVideo();
    const atStart=next==='forward' ? from<.001 : from>.999;
    source=atStart && !video.error && video.readyState>=2 ? 'video' : 'frames';
    if (source==='video') {
      try { if (video.currentTime>.001 || video.ended) video.currentTime=0; }
      catch {source='frames';}
      if (source==='video') startNative();
    }
  }

  function stamp(frame:number, kind:Source) {
    lastDrawn=frame;
    drawnFrom=kind;
    canvas.dataset.backlightFrame=String(frame);
    canvas.dataset.backlightSource=kind;
    canvas.dataset.backlightDirection=direction;
    canvas.hidden=false;
  }

  function drawImage(img: HTMLVideoElement | HTMLImageElement, frame:number, kind:Source) {
    if (!ctx) return;
    const w=img instanceof HTMLVideoElement ? img.videoWidth : img.naturalWidth;
    const h=img instanceof HTMLVideoElement ? img.videoHeight : img.naturalHeight;
    if (!w || !h) return;
    if (canvas.width!==w || canvas.height!==h) {canvas.width=w; canvas.height=h;}
    ctx.drawImage(img,0,0);
    roundMobileLight(img,0,0,w,h);
    stamp(frame,kind);
  }

  // Extend only the existing background light beside the cheek. Each strip
  // reads the original source, so the face and both playback directions retain
  // their exact pixels. The edge returns to the same ink at the image boundary.
  function roundMobileLight(img: HTMLVideoElement | HTMLImageElement, sx:number, sy:number, sw:number, sh:number) {
    if (!ctx || format !== 'mobile') return;
    const w=canvas.width, h=canvas.height;
    const left=.64, contour=.80, right=.96, bands=64;
    for (let band=0; band<bands; band++) {
      const top=band/bands, bottom=(band+1)/bands;
      const y=(top+bottom)/2;
      const shift=y<.9 ? .065*Math.sin(Math.PI*y/.9)**2 : 0;
      if (shift<.0001) continue;
      // Fractional overlap prevents seams when the canvas scales to device pixels.
      const sourceY=sy+top*sh, sourceH=Math.min(sh-top*sh,sh/bands+sh/h*.5);
      const destY=top*h, destH=sourceH/sh*h;
      ctx.drawImage(img,sx+left*sw,sourceY,(contour-left)*sw,sourceH,left*w,destY,(contour+shift-left)*w,destH);
      ctx.drawImage(img,sx+contour*sw,sourceY,(right-contour)*sw,sourceH,(contour+shift)*w,destY,(right-contour-shift)*w,destH);
    }
  }

  function advance(from:number, next:number, reverse:boolean) {
    const nextDirection=reverse?'reverse':'forward';
    if (direction!==nextDirection) choose(nextDirection,from);
    const now=performance.now();
    const video=currentVideo();
    if (source==='video') {
      if (video.ended) {
        if (!reverse && final.complete && final.naturalWidth) drawImage(final,LAST,'video');
        else if (!reverse && lastDrawn!==LAST) drawImage(video,LAST,'video');
        return reverse ? 0 : 1;
      }
      startNative();
      // Prefer the exact presented frame. On older browsers use the native
      // media clock only once playback has actually begun.
      const nativeFrame = presented>=0 ? presented :
        typeof video.requestVideoFrameCallback !== 'function' && !video.paused && !video.seeking && video.readyState>=2
          ? Math.min(LAST,Math.floor(video.currentTime*60)) : -1;
      const frame=reverse?LAST-nativeFrame:nativeFrame;
      if (nativeFrame>=0 && !video.seeking && (frame!==lastDrawn || drawnFrom!=='video')) {
        drawImage(video,frame,'video');
        lastMovement=now;
      }
      if (!video.error && now-lastMovement<320) {
        if (nativeFrame<0) return from;
        const position=nativeFrame/FRAMES;
        return reverse ? Math.min(from,1-position) : Math.max(from,position);
      }
      pause();
      source='frames';
    }

    if (source==='frames' && ctx) {
      next = reverse ? Math.max(next, from - MAX_SAMPLED_STEP) : Math.min(next, from + MAX_SAMPLED_STEP);
      const frame = Math.max(0, Math.min(LAST, Math.round(next * LAST)));
      const index=Math.floor(frame/30), neighbor=index+(reverse?-1:1);
      const image=sheet(index);
      if (neighbor>=0 && neighbor<=Math.floor(LAST/30)) sheet(neighbor);
      for (const key of cache.keys()) if (key!==index && key!==neighbor) cache.delete(key);
      if (image.complete && image.naturalWidth) {
        if (frame!==lastDrawn || drawnFrom!=='frames' || canvas.hidden) {
          if (canvas.width!==cellWidth || canvas.height!==cellHeight) {canvas.width=cellWidth;canvas.height=cellHeight;}
          const cell=frame%30;
          ctx.drawImage(image,cell%6*cellWidth,Math.floor(cell/6)*cellHeight,cellWidth,cellHeight,0,0,cellWidth,cellHeight);
          roundMobileLight(image,cell%6*cellWidth,Math.floor(cell/6)*cellHeight,cellWidth,cellHeight);
          stamp(frame,'frames');
        }
        awaitingSheet=-1;
        if (!reverse && next===1 && final.complete && final.naturalWidth) drawImage(final,LAST,'frames');
        return next;
      }
      if (awaitingSheet!==index) {awaitingSheet=index;sheetSince=now;}
      if (!image.complete && now-sheetSince<2500) return from;
      source='still';
    }
    // Failed media must still permit reading the evidence and returning.
    if (!reverse && next===1 && final.complete && final.naturalWidth) drawImage(final,LAST,'still');
    return next;
  }

  function reset() {
    pause();
    direction=undefined;
    lastDrawn=-1;
    drawnFrom=undefined;
    canvas.hidden=true;
  }
  return {advance, pause, reset, warm: () => sheet(0), dispose() {reset();cache.clear();}};
}
