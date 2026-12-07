import {RUNNER_CAMERA_PLAYBACK_RATE} from './runner-trigger-player';
import {createRunnerLightingKeyframes} from './runner-lighting-keyframes';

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
  options:{bankURL?:string;sheetBase?:string;edgeCanvas?:HTMLCanvasElement;supportExposure?:readonly number[];entryRepair?:{image:HTMLImageElement;exposures:readonly number[]}}={},
) {
  for (const video of [forward, backward]) {
    video.defaultPlaybackRate = RUNNER_CAMERA_PLAYBACK_RATE;
    video.playbackRate = RUNNER_CAMERA_PLAYBACK_RATE;
  }
  const ctx = canvas.getContext('2d', {alpha: false});
  const edgeCanvas=options.edgeCanvas;
  const edgeContext=edgeCanvas?.getContext('2d',{alpha:false});
  const hdFrames=format==='desktop' && ctx ? createRunnerLightingKeyframes(canvas,ctx,options.bankURL) : undefined;
  const cellWidth = format === 'desktop' ? 640 : 366;
  const cellHeight = format === 'desktop' ? 360 : 405;
  const cache = new Map<number, HTMLImageElement>();
  let direction: Direction | undefined, source: Source = 'video', serial = 0;
  let lastDrawn = -1, drawnFrom: Source | undefined, presented = -1, callback = 0;
  let lastMovement = 0, awaitingSheet = -1, sheetSince = 0, starting = false;
  let movedSinceChoice=false;
  let disposed=false;
  let repairRequested=false,repairFailed=false,repairTimer=0;
  const repair=options.entryRepair;
  const repairReady=()=>!repair || repairFailed || (repair.image.complete&&repair.image.naturalWidth>0);
  const repairLoaded=()=>{clearTimeout(repairTimer);if(repair&&!repairFailed)repair.image.dataset.armReady='true';canvas.dispatchEvent(new Event('eva-backlight-ready'));};
  const repairError=()=>{repairFailed=true;if(repair)repair.image.dataset.armReady='false';repairLoaded();};
  function prepareRepair(){
    if(!repair||repairRequested||disposed)return;
    repairRequested=true;
    repair.image.addEventListener('load',repairLoaded);
    repair.image.addEventListener('error',repairError);
    repairTimer=window.setTimeout(repairError,1600);
    if(!repair.image.getAttribute('src')&&repair.image.dataset.runnerArmHandoff)repair.image.src=repair.image.dataset.runnerArmHandoff;
    void repair.image.decode().then(repairLoaded,repairError);
  }
  function repairEntry(frame:number){
    if(!ctx)return;
    const index=Math.max(0,Math.min(LAST,Math.round(frame)));
    const gain=options.supportExposure?.[index]??repair?.exposures[index]??1;
    if(!options.supportExposure&&(!repair||repairFailed||!repair.image.complete||!repair.image.naturalWidth))return;
    // The original authored A photo remains beneath B's edge feather. Match
    // that original photo's exposure as the light turns; no generated limb or
    // separate anatomical layer participates in this handoff.
    const value=gain.toFixed(6);
    if(canvas.dataset.backlightArmExposure!==value){
      if(repair)repair.image.style.filter=`brightness(${value})`;
      canvas.parentElement?.style.setProperty('--runner-support-exposure',value);
      if(canvas.parentElement)canvas.parentElement.dataset.backlightActive='true';
      canvas.dataset.backlightArmExposure=value;
    }
  }
  const primed=new WeakSet<HTMLVideoElement>();
  const priming=new Map<HTMLVideoElement,()=>void>();
  const currentVideo = () => direction === 'reverse' ? backward : forward;

  function cancelPriming() {
    for (const stop of priming.values()) stop();
    priming.clear();
  }

  function primeVideo(video:HTMLVideoElement) {
    if (disposed || priming.has(video) || typeof video.requestVideoFrameCallback!=='function') return;
    if (direction && source==='video' && video===currentVideo() && !video.paused && !video.ended) return;
    if (primed.has(video) && video.paused && !video.seeking && video.currentTime<.002) return;
    const token=serial;
    let done=false, began=false, returning=false, zeroPresented=false, frameCallback=0, timer=0;
    const valid=()=>!done && !disposed && token===serial;
    function clean() {
      if (frameCallback) video.cancelVideoFrameCallback?.(frameCallback);
      frameCallback=0;clearTimeout(timer);
      video.removeEventListener('loadeddata',begin);
      video.removeEventListener('seeked',settle);
      video.removeEventListener('error',stop);
      priming.delete(video);
    }
    function stop() {
      if (done) return;
      done=true;clean();
      if (began && !video.paused) video.pause();
    }
    function capture(_:number, metadata:VideoFrameCallbackMetadata) {
      frameCallback=0;
      if (!valid()) return;
      video.pause();
      if (metadata.mediaTime<.5/60 && video.currentTime<.002) {
        zeroPresented=true;settle();
        return;
      }
      if (returning) {stop();return;}
      returning=true;
      frameCallback=video.requestVideoFrameCallback(capture);
      try {video.currentTime=0;} catch {stop();}
    }
    function settle() {
      if (!valid() || video.seeking) return;
      if (!began) {begin();return;}
      if (!zeroPresented || video.currentTime>=.002) return;
      primed.add(video);done=true;clean();
      canvas.dispatchEvent(new Event('eva-backlight-ready'));
    }
    function begin() {
      if (!valid() || began || video.error || video.readyState<2 || video.seeking) return;
      began=true;timer=window.setTimeout(stop,400);
      frameCallback=video.requestVideoFrameCallback(capture);
      if (video.currentTime>.001 || video.ended) {
        returning=true;
        try {video.pause();video.currentTime=0;} catch {stop();}
      } else void video.play().catch(stop);
    }
    priming.set(video,stop);
    video.addEventListener('loadeddata',begin);
    video.addEventListener('seeked',settle);
    video.addEventListener('error',stop);
    begin();
  }

  function isReady(reverse=false) {
    const video=reverse?backward:forward;
    const nativeReady=!video.error && !video.seeking && video.readyState>=2 &&
      (typeof video.requestVideoFrameCallback!=='function' || (primed.has(video) && video.currentTime<.002));
    return repairReady() && (!!hdFrames?.ready || nativeReady);
  }

  function sheet(index: number) {
    let image = cache.get(index);
    if (!image) {
      image = new Image();
      image.decoding = 'async';
      const directory = format === 'mobile' ? 'mobile-rounded' : format;
      image.src = (options.sheetBase??'/art/runner-scroll/backlight-reframed-frames/' + directory) + '/' + String(index).padStart(2, '0') + '.webp';
      cache.set(index,image);
      void image.decode().catch(() => {});
    }
    return image;
  }

  function pause() {
    cancelPriming();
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
    primed.delete(video);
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
    movedSinceChoice=false;
    lastMovement=performance.now();
    awaitingSheet=-1;
    const video=currentVideo();
    const atStart=next==='forward' ? from<.001 : from>.999;
    const proven=primed.has(video) && !video.seeking && video.currentTime<.002;
    const preparedFallback=!!hdFrames?.ready && !proven && typeof video.requestVideoFrameCallback==='function';
    source=atStart && !video.error && !!video.getAttribute('src') && !preparedFallback ? 'video' : 'frames';
    if (source==='video') {
      try { if (video.currentTime>.001 || video.ended) video.currentTime=0; }
      catch {source='frames';}
      if (proven && source==='video') presented=0;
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
    // The tiny fixed B→A registration exposes a few source pixels above B's
    // tilted top edge. Extend only its actual current wall row beneath it;
    // no subject pixel or portrait geometry changes, in either direction.
    if(edgeCanvas&&edgeContext&&canvas.width&&canvas.height){
      if(edgeCanvas.width!==canvas.width||edgeCanvas.height!==1){edgeCanvas.width=canvas.width;edgeCanvas.height=1;}
      edgeContext.drawImage(canvas,0,0,canvas.width,1,0,0,canvas.width,1);
      edgeCanvas.hidden=false;
    }
    if(direction==='reverse'?frame<LAST:frame>0)movedSinceChoice=true;
  }

  function drawImage(img: HTMLVideoElement | HTMLImageElement, frame:number, kind:Source) {
    if (!ctx) return;
    const w=img instanceof HTMLVideoElement ? img.videoWidth : img.naturalWidth;
    const h=img instanceof HTMLVideoElement ? img.videoHeight : img.naturalHeight;
    if (!w || !h) return;
    if (canvas.width!==w || canvas.height!==h) {canvas.width=w; canvas.height=h;}
    ctx.drawImage(img,0,0);
    repairEntry(frame);
    stamp(frame,kind);
  }

  function advance(from:number, next:number, reverse:boolean) {
    const nextDirection=reverse?'reverse':'forward';
    if (direction!==nextDirection) choose(nextDirection,from);
    const now=performance.now();
    const video=currentVideo();
    // A gesture may arrive before a cold native source becomes decodable.
    // Until a fallback has actually moved, its original matching endpoint is
    // still visible: adopt the newly ready native film instead of timing out
    // to a still while that film sits paused with usable pixels.
    const atStart=reverse?from>.999:from<.001;
    if(source!=='video'&&!movedSinceChoice&&atStart&&!video.error&&video.readyState>=2&&!video.seeking){
      source='video';presented=-1;lastMovement=now;startNative();
    }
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
      if (hdFrames) {
        // A has already ended whenever the B transport needs a frame.
        hdFrames.prefetch();
        hdFrames.warm();
        const retained=frame===lastDrawn && drawnFrom==='frames' && !canvas.hidden;
        if (retained || hdFrames.draw(frame)) {
          if (!retained) {repairEntry(frame);stamp(frame,'frames');}
          awaitingSheet=-1;
          if (!reverse && next===1 && final.complete && final.naturalWidth) drawImage(final,LAST,'frames');
          return next;
        }
        if (awaitingSheet!==-2) {awaitingSheet=-2;sheetSince=now;}
        if (!hdFrames.failed && now-sheetSince<2500) return from;
        source='still';
      } else {
        const index=Math.floor(frame/30), neighbor=index+(reverse?-1:1);
        const image=sheet(index);
        if (neighbor>=0 && neighbor<=Math.floor(LAST/30)) sheet(neighbor);
        for (const key of cache.keys()) if (key!==index && key!==neighbor) cache.delete(key);
        if (image.complete && image.naturalWidth) {
          if (frame!==lastDrawn || drawnFrom!=='frames' || canvas.hidden) {
            if (canvas.width!==cellWidth || canvas.height!==cellHeight) {canvas.width=cellWidth;canvas.height=cellHeight;}
            const cell=frame%30;
            ctx.drawImage(image,cell%6*cellWidth,Math.floor(cell/6)*cellHeight,cellWidth,cellHeight,0,0,cellWidth,cellHeight);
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
    }
    // This image is only a final failure recovery. A healthy native hold or
    // prepared photographic bank already owns its exact final pixels.
    if(source==='still'&&!final.getAttribute('src')&&final.dataset.runnerEndpoint)final.src=final.dataset.runnerEndpoint;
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
    if(edgeCanvas)edgeCanvas.hidden=true;
    if(canvas.parentElement){delete canvas.parentElement.dataset.backlightActive;canvas.parentElement.style.removeProperty('--runner-support-exposure');}
  }
  return {advance, pause, reset, prefetch:()=>{prepareRepair();hdFrames?.prefetch();}, isReady,
    prime(reverse=false) {
      const video=reverse?backward:forward;
      if(video.error){hdFrames?.prefetch();hdFrames?.warm();}
      primeVideo(video);
    },
    warm:()=>{prepareRepair();return hdFrames ? hdFrames.warm() : sheet(0);},
    dispose() {disposed=true;clearTimeout(repairTimer);repair?.image.removeEventListener('load',repairLoaded);repair?.image.removeEventListener('error',repairError);reset();hdFrames?.dispose();cache.clear();}};
}
