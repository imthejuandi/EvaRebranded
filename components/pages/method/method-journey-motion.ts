/** Shared deterministic timeline for the scroll composition and its static chapters. */
export const METHOD_FRAMES = 361;
export const METHOD_CHAPTER_FRAMES = [0, 120, 240, 360] as const;
export function methodTween(frame: number, stops: readonly number[], values: readonly number[]) {
  if (frame <= stops[0]) return values[0];
  if (frame >= stops[stops.length - 1]) return values[values.length - 1];
  const index = stops.findIndex((stop, i) => i > 0 && frame <= stop);
  const t = (frame - stops[index - 1]) / (stops[index] - stops[index - 1]);
  const smooth = t * t * (3 - 2 * t);
  return values[index - 1] + (values[index] - values[index - 1]) * smooth;
}
export function methodSceneState(frame: number) {
  const f = Math.max(0, Math.min(METHOD_FRAMES - 1, frame));
  return {
    morning: methodTween(f, [0, 42, 66], [1, 1, 0]),
    sample: methodTween(f, [30, 62, 147, 176], [0, 1, 1, 0]),
    lab: methodTween(f, [145, 172, 265, 301], [0, 1, 1, 0]),
    result: methodTween(f, [266, 294, 360], [0, 1, 1]),
    progress: f / (METHOD_FRAMES - 1),
  };
}

/** The caption changes on the very frame that the next artwork becomes dominant.
 * Navigation still lands on each full chapter's original 0/120/240/360 frame. */
export function methodChapterAt(frame: number) {
  const {morning, sample, lab, result} = methodSceneState(frame);
  const layers = [morning, sample, lab, result];
  return layers.indexOf(Math.max(...layers));
}


// Budget more distance for the opening explanation while preserving every artwork
// frame and slowing, rather than accelerating, the remaining three beats.
const FIRST_SAMPLE_FRAME = 51;
const OPENING_SCROLL_SHARE = .22;
const LAST_FRAME = METHOD_FRAMES - 1;
export function methodFrameAtProgress(progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  return Math.round(p <= OPENING_SCROLL_SHARE
    ? p / OPENING_SCROLL_SHARE * FIRST_SAMPLE_FRAME
    : FIRST_SAMPLE_FRAME + (p - OPENING_SCROLL_SHARE) / (1 - OPENING_SCROLL_SHARE) * (LAST_FRAME - FIRST_SAMPLE_FRAME));
}
export function methodProgressAtFrame(frame: number) {
  const f = Math.max(0, Math.min(LAST_FRAME, frame));
  return f <= FIRST_SAMPLE_FRAME
    ? OPENING_SCROLL_SHARE * f / FIRST_SAMPLE_FRAME
    : OPENING_SCROLL_SHARE + (1 - OPENING_SCROLL_SHARE) * (f - FIRST_SAMPLE_FRAME) / (LAST_FRAME - FIRST_SAMPLE_FRAME);
}
