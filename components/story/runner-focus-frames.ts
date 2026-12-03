// These are the same 275 frames as the 60 Hz mobile camera shot. A compact
// set of sheets keeps the focus pull available when inline video cannot play.
const LAST_FRAME = 274, PER_SHEET = 30, COLUMNS = 6, WIDTH = 366, HEIGHT = 405;

export function createRunnerFocusFrames(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', {alpha: false});
  const cache = new Map<number, HTMLImageElement>();
  let drawn = -1, alive = true;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const get = (index: number) => {
    let sheet = cache.get(index);
    if (!sheet) {
      sheet = new Image();
      sheet.decoding = 'async';
      sheet.src = '/art/runner-scroll/focus-mobile/' + String(index).padStart(2, '0') + '.webp';
      cache.set(index, sheet);
      void sheet.decode().catch(() => {});
    }
    return sheet;
  };
  // Upload the first cell while it is hidden so the gesture does not need
  // to pay for image decoding and the initial canvas draw on the same paint.
  const gates = new Image();
  gates.decoding = 'async';
  gates.src = '/art/runner-scroll/focus-mobile/native-preroll.webp';
  void gates.decode().catch(() => {});
  const release = new Image();
  release.decoding = 'async';
  release.src = '/art/runner-scroll/focus-mobile/native-release.webp';
  void release.decode().catch(() => {});
  const first = get(0);
  void first.decode().then(() => {
    if (alive && context && drawn < 0 && canvas.hidden) {
      context.drawImage(first, 0, 0, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
      drawn = 0;
    }
  }).catch(() => {});

  function render(progress: number, reverse: boolean) {
    if (!context) return 'unavailable' as const;
    const frame = Math.min(LAST_FRAME, Math.max(0, Math.round(progress * LAST_FRAME)));
    const index = Math.floor(frame / PER_SHEET);
    const sheet = get(index);
    const next = index + (reverse ? -1 : 1);
    if (next >= 0 && next <= Math.floor(LAST_FRAME / PER_SHEET)) get(next);
    for (const key of cache.keys()) if (key !== index && key !== next) cache.delete(key);
    if (drawn === frame) {
      canvas.dataset.focusFrame = String(frame);
      canvas.hidden = false;
      return 'ready' as const;
    }
    if (sheet.complete && sheet.naturalWidth) {
      const cell = frame % PER_SHEET;
      context.drawImage(sheet, cell % COLUMNS * WIDTH, Math.floor(cell / COLUMNS) * HEIGHT,
        WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
      drawn = frame;
      canvas.dataset.focusFrame = String(frame);
    } else {
      return sheet.complete ? 'unavailable' as const : 'loading' as const;
    }
    canvas.hidden = false;
    return 'ready' as const;
  }

  return {
    render,
    gate(index: number, offset: number, enteringCamera = false) {
      const image = enteringCamera ? release : gates;
      if (!context || !image.complete || !image.naturalWidth) return false;
      const cell = index * (enteringCamera ? 9 : 11) + offset;
      context.drawImage(image, cell % COLUMNS * WIDTH, Math.floor(cell / COLUMNS) * HEIGHT,
        WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
      drawn = -1;
      if (enteringCamera) canvas.dataset.focusFrame = String(offset);
      else delete canvas.dataset.focusFrame;
      canvas.hidden = false;
      return true;
    },
    hide() {canvas.hidden = true; drawn = -1;},
    dispose() {alive = false; cache.clear(); canvas.hidden = true;},
  };
}
