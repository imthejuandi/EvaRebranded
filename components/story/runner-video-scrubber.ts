type Clip = 'approach' | 'light';
type Format = 'desktop' | 'mobile';
type FrameRequest = {clip: Clip; number: number};
type Inflight = FrameRequest & {id: number};
type Issue = 'unsupported' | 'transfer' | 'decode' | 'network' | 'disposed';
type DecoderIssue = Error & {kind?: Issue};
type Decoder = {
  decode(clip: Clip, number: number): Promise<VideoFrame>;
  warm(clip: Clip): Promise<unknown>;
  dispose(): void;
};
type Reply = {type: 'hello'; codec: boolean}
  | ({type: 'frame'; frame: VideoFrame} & Inflight)
  | {type: 'warm'; clip: Clip}
  | {type: 'error'; kind: Issue; message: string; id?: number; clip?: Clip};
type Player = {render(clip: Clip, progress: number): void; warm(clip: Clip, progress: number): void; dispose(): void};

const SOURCE = '/art/runner-scrub/decoder.js';
const COUNTS: Record<Clip, number> = {approach: 119, light: 59};
const DIMENSIONS = {desktop: [1920, 1080], mobile: [720, 798]} as const;

/**
 * An actual video scrubbing engine rather than image sheets or HTMLMediaElement
 * currentTime. The decoder only ever has one frame in flight, plus the single
 * latest scroll target to follow. Raw clip buffers are fetched once as needed.
 */
export function createRunnerVideoScrubber(
  canvas: HTMLCanvasElement,
  format: Format,
  onDraw?: (clip: Clip, progress: number) => void,
  onUnavailable?: () => void,
): Player {
  const [width, height] = DIMENSIONS[format];
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', {alpha: false});
  let disposed = false;
  let worker: Worker | undefined;
  let main: Decoder | undefined;
  let backend: 'starting' | 'worker' | 'main' | 'unavailable' = 'starting';
  let requested: FrameRequest | undefined;
  let painted: FrameRequest | undefined;
  let inflight: Inflight | undefined;
  let sequence = 0;
  let direction = 1;
  let timeout = 0;
  let retryTimer = 0;
  let loadingMain = false;
  const warmTargets = new Set<Clip>();
  const warmSent = new Set<Clip>();
  const failedNetwork = new Map<Clip, number>();

  const stopWorker = () => {
    window.clearTimeout(timeout);
    if (!worker) return;
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate();
    worker = undefined;
  };

  function unavailable(kind: string) {
    if (disposed || backend === 'unavailable') return;
    stopWorker();
    main?.dispose();
    main = undefined;
    inflight = undefined;
    backend = 'unavailable';
    canvas.dataset.runnerScrubBackend = 'unavailable';
    canvas.dataset.runnerScrubIssue = kind;
    queueMicrotask(() => {if (!disposed) onUnavailable?.();});
  }

  async function useMain(kind: string) {
    if (disposed || backend === 'unavailable' || main || loadingMain) return;
    stopWorker();
    loadingMain = true;
    backend = 'starting';
    inflight = undefined;
    if (typeof VideoDecoder === 'undefined' || typeof EncodedVideoChunk === 'undefined') {
      unavailable(kind);
      return;
    }
    try {
      const module = await import(/* @vite-ignore */ /* webpackIgnore: true */ SOURCE) as {
        createRunnerDecoder(format: Format): Decoder;
      };
      if (disposed) return;
      main = module.createRunnerDecoder(format);
      backend = 'main';
      warmSent.clear();
      canvas.dataset.runnerScrubBackend = 'webcodecs-main';
      warmTargets.forEach(warmClip);
      pump();
    } catch {
      unavailable(kind);
    } finally {
      loadingMain = false;
    }
  }

  function paint(frame: VideoFrame, value: Inflight) {
    try {
      if (disposed || !context || !requested || requested.clip !== value.clip) return;
      if (painted?.clip === value.clip && painted.number === value.number) return;
      // Preserve progression under load. A modestly late frame can still
      // contribute motion; far stale frames and wrong-direction flashes cannot.
      const distance = Math.abs(requested.number - value.number);
      if (distance > 6 && painted?.clip === value.clip) return;
      if (distance && painted?.clip === value.clip && direction * (value.number - painted.number) < 0) return;
      context.drawImage(frame, 0, 0, width, height);
      painted = {clip: value.clip, number: value.number};
      canvas.dataset.runnerScrubClip = value.clip;
      canvas.dataset.runnerScrubFrame = String(value.number);
      onDraw?.(value.clip, value.number / (COUNTS[value.clip] - 1));
    } finally {
      frame.close();
    }
  }

  function gotFrame(value: Inflight, frame: VideoFrame) {
    if (disposed || value.id !== inflight?.id) {frame.close(); return;}
    inflight = undefined;
    failedNetwork.delete(value.clip);
    try {paint(frame, value);}
    catch {
      if (backend === 'worker') void useMain('frame-transfer-unavailable');
      else unavailable('frame-render-unavailable');
      return;
    }
    pump();
  }

  function onIssue(kind: Issue | undefined, clip: Clip | undefined, id?: number) {
    if (disposed || kind === 'disposed' || backend === 'unavailable') return;
    if (id !== undefined && id !== inflight?.id) return;
    if (id !== undefined) inflight = undefined;
    if (kind === 'network') {
      canvas.dataset.runnerScrubIssue = 'video-network-unavailable';
      if (id === undefined || !clip) return; // Warm failure is retried by a real frame request.
      failedNetwork.set(clip, (failedNetwork.get(clip) ?? 0) + 1);
      if ((failedNetwork.get(clip) ?? 0) < 2) {
        retryTimer = window.setTimeout(() => {retryTimer = 0; pump();}, 250);
      } else unavailable('video-network-unavailable');
      return;
    }
    if (backend === 'worker') {
      void useMain(kind ?? 'worker-decode-unavailable');
    } else {
      unavailable(kind ?? 'avc-decode-unavailable');
    }
  }

  function warmClip(clip: Clip) {
    if (disposed || warmSent.has(clip)) return;
    if (backend === 'worker' && worker) {
      warmSent.add(clip);
      worker.postMessage({type: 'warm', clip});
    } else if (backend === 'main' && main) {
      warmSent.add(clip);
      void main.warm(clip).catch((error: DecoderIssue) => onIssue(error.kind, clip));
    }
  }

  function pump() {
    if (disposed || !context || !requested || inflight || retryTimer || backend === 'starting' || backend === 'unavailable') return;
    if (painted?.clip === requested.clip && painted.number === requested.number) return;
    if ((failedNetwork.get(requested.clip) ?? 0) >= 2) return;
    const value = {...requested, id: ++sequence};
    inflight = value;
    if (backend === 'worker' && worker) {
      worker.postMessage({type: 'decode', ...value});
    } else if (backend === 'main' && main) {
      void main.decode(value.clip, value.number).then(
        frame => gotFrame(value, frame),
        (error: DecoderIssue) => onIssue(error.kind, value.clip, value.id),
      );
    }
  }

  function start() {
    if (typeof Worker === 'undefined') {void useMain('worker-unavailable'); return;}
    try {worker = new Worker(SOURCE, {type: 'module', name: 'eva-runner-avc'});}
    catch {void useMain('worker-unavailable'); return;}
    worker.onerror = event => {
      event.preventDefault();
      void useMain('worker-unavailable');
    };
    worker.onmessage = (event: MessageEvent<Reply>) => {
      const value = event.data;
      if (disposed) {if (value.type === 'frame') value.frame.close(); return;}
      if (value.type === 'hello') {
        window.clearTimeout(timeout);
        if (!value.codec) {void useMain('worker-video-decoder-unavailable'); return;}
        backend = 'worker';
        canvas.dataset.runnerScrubBackend = 'webcodecs-worker';
        worker?.postMessage({type: 'setup', format});
        warmTargets.forEach(warmClip);
        pump();
      } else if (value.type === 'frame') {
        gotFrame(value, value.frame);
      } else if (value.type === 'error') {
        onIssue(value.kind, value.clip, value.id);
      }
    };
    timeout = window.setTimeout(() => void useMain('worker-start-timeout'), 1800);
  }

  canvas.dataset.runnerScrubBackend = 'starting';
  if (context) start();
  else unavailable('canvas-unavailable');

  return {
    render(clip, progress) {
      if (disposed || !Number.isFinite(progress)) return;
      const number = Math.round(Math.max(0, Math.min(1, progress)) * (COUNTS[clip] - 1));
      if (requested?.clip === clip && requested.number !== number) direction = Math.sign(number - requested.number);
      requested = {clip, number};
      pump();
    },
    warm(clip, _progress) {
      if (disposed) return;
      warmTargets.add(clip);
      warmClip(clip);
    },
    dispose() {
      disposed = true;
      window.clearTimeout(retryTimer);
      stopWorker();
      main?.dispose();
      canvas.width = 0;
      canvas.height = 0;
      delete canvas.dataset.runnerScrubClip;
      delete canvas.dataset.runnerScrubFrame;
      delete canvas.dataset.runnerScrubBackend;
      delete canvas.dataset.runnerScrubIssue;
    },
  };
}
