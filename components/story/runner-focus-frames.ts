import {RUNNER_APPROACH_LAST_FRAME} from './runner-approach-clock.ts';
import {runnerRegistrationOverlay,type RunnerRegistrationMask} from './runner-registration-mask.ts';
import supportLayout from './runner-support-layout.json' with {type:'json'};
import supportBounds from './runner-support-bounds.json' with {type:'json'};

// These are the same 300 frames as the 60 Hz mobile camera shot. A compact
// set of sheets keeps the focus pull available when inline video cannot play.
const LAST_FRAME = RUNNER_APPROACH_LAST_FRAME, PER_SHEET = 30, COLUMNS = 6;
const LAST_SHEET=Math.floor(LAST_FRAME/PER_SHEET);

type Frame = ImageBitmap | HTMLCanvasElement;
type Offset = {x:number; y:number};
type DecodedCells = {frames: ImageBitmap[]; offsets?: Offset[]};
type Cells = {frames: Frame[]; offsets: Offset[]; ready: boolean; failed: boolean; disposed: boolean; compact: boolean; offsetX: number};

export function createRunnerFocusFrames(canvas: HTMLCanvasElement, format: 'mobile' | 'desktop' = 'mobile', registration?:()=>RunnerRegistrationMask|undefined, extended = false, sourceLayout:typeof supportLayout&{assetFiles?:Record<string,string>}=supportLayout) {
  const layout=sourceLayout;
  const WIDTH = extended ? layout.cellWidth : format === 'mobile' ? 366 : 640, HEIGHT = extended ? layout.cellHeight : format === 'mobile' ? 405 : 360;
  const context = canvas.getContext('2d', {alpha: false});
  const cache = new Map<number, Cells>();
  let drawn = -1, drawnField = '', alive = true, presented = false;
  const currentField=()=>registration?.()?.field??'rgb('+layout.field.join(' ')+')';
  let worker: Worker | undefined, requestId = 0;
  let preparation = Promise.resolve();
  let overlay:HTMLCanvasElement|null=null,overlayKey='';
  const registered=(weight:number)=>{
    const mask=registration?.();if(!mask||!context||weight<=0)return;
    const key=JSON.stringify(mask);
    if(key!==overlayKey){
      if(extended){
        // The photographed 1920x1080 plane keeps its original coordinates
        // inside the extended source and its reduced-raster cells.
        // Keep the old registration in its original pixel coordinate system.
        const ratio=layout.sourceWidth/layout.cellWidth;
        const original=runnerRegistrationOverlay(layout.originalWidth/ratio,layout.originalHeight/ratio,mask);
        overlay=document.createElement('canvas');overlay.width=WIDTH;overlay.height=HEIGHT;
        const padded=overlay.getContext('2d');
        if(padded){
          padded.fillStyle=mask.field;padded.fillRect(0,0,WIDTH,HEIGHT);
          if(original){
            // Preserve the original overlay's transparent runner aperture.
            // Source-over cannot clear the opaque extended field beneath it.
            const left=layout.sourceLeft/ratio;
            padded.clearRect(left,0,original.width,original.height);
            padded.drawImage(original,left,0);
          }
        }
      }else overlay=runnerRegistrationOverlay(WIDTH,HEIGHT,mask);
      overlayKey=key;
    }
    if(overlay){context.globalAlpha=weight;context.drawImage(overlay,0,0);context.globalAlpha=1;}
  };
  const requests = new Map<number, {resolve(cells: DecodedCells): void; reject(error: Error): void; timeout: ReturnType<typeof setTimeout>}>();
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
      worker = new Worker('/art/runner-scroll/frame-decoder.js'+(extended?'?version=20261204-alpha-roi':''), {name: 'eva-runner-focus-frames'});
      worker.onerror = event => {event.preventDefault();stopWorker();};
      worker.onmessage = (event: MessageEvent<{id: number; frames?: ImageBitmap[]; offsets?: Offset[]; error?: string}>) => {
        const {id, frames, offsets, error} = event.data;
        const request = requests.get(id);
        if (!request) {frames?.forEach(frame => frame.close());return;}
        requests.delete(id);clearTimeout(request.timeout);
        if (frames && !error) request.resolve({frames,offsets});
        else {frames?.forEach(frame => frame.close());request.reject(new Error(error ?? 'Missing decoded frames'));}
      };
    } catch {stopWorker();}
  }
  const decodeInWorker = (path: string, count: number, width = WIDTH, height = HEIGHT, bounds?:number[][]) => new Promise<DecodedCells>((resolve, reject) => {
    if (!worker) {reject(new Error('Use main decoder'));return;}
    const id = ++requestId;
    const timeout = setTimeout(() => {
      // A timed-out extended decode can retain a large atlas while the main
      // fallback allocates another. Terminate it before starting that fallback.
      if(extended){stopWorker();return;}
      requests.delete(id);reject(new Error('Frame decode timed out'));
    }, 3600);
    requests.set(id, {resolve, reject, timeout});
    try {worker.postMessage({id, path, count, width, height, ...(extended?{alpha:true,trim:true,...(bounds?{bounds}:{})}:{})});}
    catch {requests.delete(id);clearTimeout(timeout);reject(new Error('Frame worker transfer unavailable'));}
  });

  const disposeCells = (cells: Cells) => {
    cells.disposed = true;
    cells.frames.forEach(frame => {if ('close' in frame) frame.close();else {frame.width=1;frame.height=1;}});
    cells.frames = [];cells.offsets=[];
  };
  const load = (path: string, count: number, ready?: () => void, mayPrime = true): Cells => {
    // The blurred entry/release needs only the original photographed area.
    // Keeping those cells compact avoids retaining 60 mostly empty tall rasters.
    const compact=extended&&path.startsWith('native-');
    const ratio=layout.sourceWidth/layout.cellWidth;
    const sourceWidth=compact?layout.originalWidth/ratio:WIDTH;
    const sourceHeight=compact?layout.originalHeight/ratio:HEIGHT;
    const cells: Cells = {frames: [], offsets: [], ready: false, failed: false, disposed: false, compact, offsetX:compact?layout.sourceLeft/ratio:0};
    const source = extended
      ? layout.assetFiles?.['focus-complete-desktop/'+path+'.webp']??layout.assetBase + 'focus-complete-desktop/' + path + '.webp?v=' + layout.assetVersion
      : '/art/runner-scroll/focus-reframed-' + format + '/' + path + '.webp';
    const bounds=extended&&!compact&&supportBounds.version===1&&supportBounds.columns===COLUMNS&&sourceWidth===supportBounds.cellWidth&&sourceHeight===supportBounds.cellHeight
      ? (supportBounds.sheets as Record<string,number[][]>)[path]:undefined;
    const prepare = async () => {
      if (!alive || cells.disposed) return;
      let prepared: DecodedCells | undefined;
      try {prepared = await decodeInWorker(source, count,sourceWidth,sourceHeight,bounds);} catch {/* Retain compatibility without workers. */}
      if (!alive || cells.disposed) {prepared?.frames.forEach(frame => frame.close());return;}
      if (prepared) {cells.frames = prepared.frames;cells.offsets=prepared.offsets??[];}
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
            const x = cell % COLUMNS * sourceWidth, y = Math.floor(cell / COLUMNS) * sourceHeight;
            let frame: Frame;
            try {
              if (typeof createImageBitmap !== 'function' || decoded instanceof HTMLImageElement) throw new Error('Use raster cells');
              frame = await createImageBitmap(decoded, x, y, sourceWidth, sourceHeight);
            } catch {
              // Older WebKit still gets a small raster source, never the full
              // compressed sheet on the critical presentation path.
              frame = document.createElement('canvas');
              frame.width = sourceWidth;frame.height = sourceHeight;
              const raster = frame.getContext('2d', {alpha: extended, willReadFrequently: true});
              if (!raster) throw new Error('No frame raster');
              raster.drawImage(decoded, x, y, sourceWidth, sourceHeight, 0, 0, sourceWidth, sourceHeight);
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
        paint(cells,0);
        try {
          context.getImageData(0, 0, 1, 1);
        } catch {/* Frame rendering does not require pixel readback. */}
        const entry = cache.get(0);
        if (entry?.frames[0]) {paint(entry,0);drawn = 0;}
        else drawn = -1;
      }
      ready?.();
    };
    if(extended){
      // Larger support sheets must not retain four simultaneous decoder
      // surfaces during entry. Native playback remains the primary path.
      const task=preparation.then(prepare);
      preparation=task.catch(()=>{cells.failed=true;});
    }else void prepare().catch(() => {cells.failed = true;});
    return cells;
  };
  const paint = (cells: Cells, cell: number) => {
    if (!context) return false;
    const frame = cells.frames[cell];
    if (!frame) return false;
    if(extended){
      // Offline alpha preserves exact native ink without a lossy WebP tint.
      // Fill before every paint, including hidden preparation and gate cells.
      drawnField=currentField();
      context.fillStyle=drawnField;
      context.fillRect(0,0,WIDTH,HEIGHT);
    }
    const offset=cells.offsets[cell];
    context.drawImage(frame, cells.offsetX+(offset?.x??0), offset?.y??0);
    return true;
  };
  const draw = (cells: Cells, cell: number) => cells.ready && paint(cells,cell);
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
  // An actual sampled shot prepares its next sheet from render(). A healthy
  // native shot needs only registered entry pixels and no second tall atlas.
  if(!extended)get(1);

  function render(progress: number, reverse: boolean) {
    if (!context) return 'unavailable' as const;
    const frame = Math.min(LAST_FRAME, Math.max(0, Math.round(progress * LAST_FRAME)));
    const index = Math.floor(frame / PER_SHEET);
    const sheet = get(index);
    const next = index + (reverse ? -1 : 1);
    const ahead=extended?next+(reverse?-1:1):-1;
    const keepTail=extended&&!reverse&&index>=LAST_SHEET-2;
    if (drawn !== frame || (extended && drawnField!==currentField())) {
      if (!draw(sheet, frame % PER_SHEET)) return sheet.failed ? 'unavailable' as const : 'loading' as const;
      drawn = frame;
    }
    if (next >= 0 && next <= Math.floor(LAST_FRAME / PER_SHEET)) get(next);
    // One large sheet can take longer than its half-second on screen. Only
    // actual sampled playback gets a second lookahead; native playback never
    // pays this preparation or keeps these raster cells resident.
    if (ahead >= 0 && ahead <= Math.floor(LAST_FRAME / PER_SHEET)) get(ahead);
    // A pending target must not evict the sheet still on screen. The source
    // clock may request an earlier cell there on its next paint while waiting.
    // Keep the prepared entry sheet for a new gesture after a top reset.
    // At the endpoint keep the final three sheets already prepared by forward
    // playback. Dropping07/08 here only to decode them again on reverse wastes
    // its entire first lookahead interval without reducing the normal bound.
    for (const [key, cells] of cache) if (key !== 0 && key !== index && key !== next && key !== ahead && !(keepTail&&key>=LAST_SHEET-2)) {disposeCells(cells);cache.delete(key);}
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
      const ahead=extended?next+(reverse?-1:1):-1;
      const keepTail=extended&&!reverse&&index>=LAST_SHEET-2;
      get(index,false);
      if (next >= 0 && next <= Math.floor(LAST_FRAME / PER_SHEET)) get(next,false);
      if (ahead >= 0 && ahead <= Math.floor(LAST_FRAME / PER_SHEET)) get(ahead,false);
      const visible = drawn >= 0 ? Math.floor(drawn / PER_SHEET) : -1;
      for (const [key, cells] of cache) if (key !== 0 && key !== index && key !== next && key !== ahead && key !== visible && !(keepTail&&key>=LAST_SHEET-2)) {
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
