import {RUNNER_APPROACH_LAST_FRAME} from './runner-approach-clock.ts';
import {runnerRegistrationOverlay,type RunnerRegistrationMask} from './runner-registration-mask.ts';

// These are the same 300 frames as the 60 Hz mobile camera shot. A compact
// set of sheets keeps the focus pull available when inline video cannot play.
const LAST_FRAME = RUNNER_APPROACH_LAST_FRAME, PER_SHEET = 30, COLUMNS = 6;

type Frame = ImageBitmap | HTMLCanvasElement;
type Cells = {frames: Frame[]; ready: boolean; failed: boolean; disposed: boolean};

export function createRunnerFocusFrames(canvas: HTMLCanvasElement, format: 'mobile' | 'desktop' = 'mobile', registration?:()=>RunnerRegistrationMask|undefined) {
  const WIDTH = format === 'mobile' ? 366 : 640, HEIGHT = format === 'mobile' ? 405 : 360;
  const context = canvas.getContext('2d', {alpha: false});
  const cache = new Map<number, Cells>();
  let drawn = -1, alive = true, presented = false;
  let worker: Worker | undefined, requestId = 0;
  let overlay:HTMLCanvasElement|null=null,overlayKey='';
  const registered=(weight:number)=>{
    const mask=registration?.();if(!mask||!context||weight<=0)return;
    const key=JSON.stringify(mask);
    if(key!==overlayKey){overlay=runnerRegistrationOverlay(WIDTH,HEIGHT,mask);overlayKey=key;}
    if(overlay){context.globalAlpha=weight;context.drawImage(overlay,0,0);context.globalAlpha=1;}
  };
  const requests = new Map<number, {resolve(frames: ImageBitmap[]): void; reject(error: Error): void; timeout: ReturnType<typeof setTimeout>}>();
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const stopWorker = () => {
    worker?.terminate();worker = undefined;
    for (const request of requests.values()) {
      clearTimeout(request.timeout);
      request.reject(new Error('Frame worker unavailable'));
    }
    requests.clear();
  };
  if (typeof Worker !== 'undefined') {
    try {
      worker = new Worker('/art/runner-scroll/frame-decoder.js', {name: 'eva-runner-focus-frames'});
      worker.onerror = event => {event.preventDefault();stopWorker();};
      worker.onmessage = (event: MessageEvent<{id: number; frames?: ImageBitmap[]; error?: string}>) => {
        const {id, frames, error} = event.data;
        const request = requests.get(id);
        if (!request) {frames?.forEach(frame => frame.close());return;}
        requests.delete(id);clearTimeout(request.timeout);
        if (frames && !error) request.resolve(frames);
        else {frames?.forEach(frame => frame.close());request.reject(new Error(error ?? 'Missing decoded frames'));}
      };
    } catch {stopWorker();}
  }
  const decodeInWorker = (path: string, count: number) => new Promise<ImageBitmap[]>((resolve, reject) => {
    if (!worker) {reject(new Error('Use main decoder'));return;}
    const id = ++requestId;
    const timeout = setTimeout(() => {requests.delete(id);reject(new Error('Frame decode timed out'));}, 3600);
    requests.set(id, {resolve, reject, timeout});
    try {worker.postMessage({id, path, count, width: WIDTH, height: HEIGHT});}
    catch {requests.delete(id);clearTimeout(timeout);reject(new Error('Frame worker transfer unavailable'));}
  });

  const disposeCells = (cells: Cells) => {
    cells.disposed = true;
    cells.frames.forEach(frame => {if ('close' in frame) frame.close();});
    cells.frames = [];
  };
  const load = (path: string, count: number, ready?: () => void, mayPrime = true): Cells => {
    const cells: Cells = {frames: [], ready: false, failed: false, disposed: false};
    const source = '/art/runner-scroll/focus-reframed-' + format + '/' + path + '.webp';
    void (async () => {
      let prepared: ImageBitmap[] | undefined;
      try {prepared = await decodeInWorker(source, count);} catch {/* Retain compatibility without workers. */}
      if (!alive || cells.disposed) {prepared?.forEach(frame => frame.close());return;}
      if (prepared) cells.frames = prepared;
      else {
        let decoded: ImageBitmap | HTMLImageElement;
        try {
          if (typeof createImageBitmap !== 'function') throw new Error('Use raster cells');
          const response = await fetch(source);
          if (!response.ok) throw new Error('Missing frame sheet');
          // Decode the compressed sheet once, off the presentation path. Cropping
          // the HTML image separately for every cell can retain a LazyPixelRef
          // and decode the full WebP again for each cell on a later paint.
          decoded = await createImageBitmap(await response.blob());
        } catch {
          decoded = new Image();
          decoded.decoding = 'async';
          decoded.src = source;
          await decoded.decode();
        }
        try {
          for (let cell = 0; cell < count; cell++) {
            if (!alive || cells.disposed) return;
            const x = cell % COLUMNS * WIDTH, y = Math.floor(cell / COLUMNS) * HEIGHT;
            let frame: Frame;
            try {
              if (typeof createImageBitmap !== 'function' || decoded instanceof HTMLImageElement) throw new Error('Use raster cells');
              frame = await createImageBitmap(decoded, x, y, WIDTH, HEIGHT);
            } catch {
              // Older WebKit still gets a small raster source, never the full
              // compressed sheet on the critical presentation path.
              frame = document.createElement('canvas');
              frame.width = WIDTH;frame.height = HEIGHT;
              const raster = frame.getContext('2d', {alpha: false, willReadFrequently: true});
              if (!raster) throw new Error('No frame raster');
              raster.drawImage(decoded, x, y, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
            }
            if (!alive || cells.disposed) {if ('close' in frame) frame.close();return;}
            cells.frames.push(frame);
          }
        } finally {
          if ('close' in decoded) decoded.close();
        }
      }
      if (!alive || cells.disposed) return;
      cells.ready = true;
      if (context && !presented && mayPrime) {
        // Warm one already-decoded cell, only before the first presentation.
        // Never batch raster uploads or read pixels during the moving shot.
        context.drawImage(cells.frames[0], 0, 0);
        try {
          context.getImageData(0, 0, 1, 1);
        } catch {/* Frame rendering does not require pixel readback. */}
        const entry = cache.get(0)?.frames[0];
        if (entry) {context.drawImage(entry, 0, 0);drawn = 0;}
        else drawn = -1;
      }
      ready?.();
    })().catch(() => {cells.failed = true;});
    return cells;
  };
  const draw = (cells: Cells, cell: number) => {
    if (!context || !cells.ready) return false;
    const frame = cells.frames[cell];
    if (!frame) return false;
    context.drawImage(frame, 0, 0);
    return true;
  };
  const get = (index: number, mayPrime = true) => {
    let sheet = cache.get(index);
    if (!sheet) {
      sheet = load(String(index).padStart(2, '0'), Math.min(PER_SHEET, LAST_FRAME + 1 - index * PER_SHEET), () => {
        if (mayPrime && alive && context && drawn < 0 && canvas.hidden && index === 0 && draw(sheet!, 0)) drawn = 0;
      },mayPrime);
      cache.set(index, sheet);
    }
    return sheet;
  };
  const gates = load('native-preroll', 33);
  const release = load('native-release', 27);
  const entry = get(0);
  get(1);

  function render(progress: number, reverse: boolean) {
    if (!context) return 'unavailable' as const;
    const frame = Math.min(LAST_FRAME, Math.max(0, Math.round(progress * LAST_FRAME)));
    const index = Math.floor(frame / PER_SHEET);
    const sheet = get(index);
    const next = index + (reverse ? -1 : 1);
    if (drawn !== frame) {
      if (!draw(sheet, frame % PER_SHEET)) return sheet.failed ? 'unavailable' as const : 'loading' as const;
      drawn = frame;
    }
    if (next >= 0 && next <= Math.floor(LAST_FRAME / PER_SHEET)) get(next);
    // A pending target must not evict the sheet still on screen. The source
    // clock may request an earlier cell there on its next paint while waiting.
    // Keep the prepared entry sheet for a new gesture after a top reset.
    for (const [key, cells] of cache) if (key !== 0 && key !== index && key !== next) {disposeCells(cells);cache.delete(key);}
    canvas.dataset.focusFrame = String(frame);
    canvas.dataset.focusSource = 'camera';
    presented = true;
    canvas.hidden = false;
    return 'ready' as const;
  }

  return {
    render,
    warm(progress: number, reverse = false) {
      const frame = Math.min(LAST_FRAME, Math.max(0, Math.round(progress * LAST_FRAME)));
      const index = Math.floor(frame / PER_SHEET), next = index + (reverse ? -1 : 1);
      get(index,false);
      if (next >= 0 && next <= Math.floor(LAST_FRAME / PER_SHEET)) get(next,false);
      const visible = drawn >= 0 ? Math.floor(drawn / PER_SHEET) : -1;
      for (const [key, cells] of cache) if (key !== 0 && key !== index && key !== next && key !== visible) {
        disposeCells(cells);cache.delete(key);
      }
    },
    ready() {return entry.ready && gates.ready && release.ready;},
    status() {
      const required = [entry,gates,release];
      if (required.some(cells => cells.failed)) return 'unavailable' as const;
      return required.every(cells => cells.ready) ? 'ready' as const : 'loading' as const;
    },
    gate(index: number, offset: number, enteringCamera = false) {
      const cells = enteringCamera ? release : gates;
      if (!cells) return false;
      if (!draw(cells, index * (enteringCamera ? 9 : 11) + offset)) return false;
      const t=offset/8;
      registered(enteringCamera?1-t*t*(3-2*t):1);
      presented = true;
      drawn = -1;
      canvas.dataset.focusSource = enteringCamera ? 'release' : 'preroll';
      canvas.dataset.focusGate = String(index);
      canvas.dataset.focusOffset = String(offset);
      if (enteringCamera) canvas.dataset.focusFrame = String(offset);
      else delete canvas.dataset.focusFrame;
      canvas.hidden = false;
      return true;
    },
    hide() {canvas.hidden = true; drawn = -1;},
    dispose() {
      alive = false;
      stopWorker();
      for (const cells of cache.values()) disposeCells(cells);
      if (gates) disposeCells(gates);
      if (release) disposeCells(release);
      cache.clear();canvas.hidden = true;
    },
  };
}
