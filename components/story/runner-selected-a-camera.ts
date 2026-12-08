/** Selected Option A. Source plane is the approved 1920 × 1080 photograph.
 *
 * These are the sealed film's camera equations, not a second zoom applied to
 * its already-composited pixels. Use them on the text-free source plane only.
 * The positive top offset is filled by extending the source's genuine blank
 * first row, as in the reviewed final-bg export; never crop it with a mask.
 */
export type SelectedACameraPose = {scale: number; x: number; y: number};

export const SELECTED_A_SOURCE_WIDTH = 1920;
export const SELECTED_A_SOURCE_HEIGHT = 1080;
export const SELECTED_A_FPS = 60;
export const SELECTED_A_ARRIVAL_FRAME = 275;
export const SELECTED_A_LAST_FRAME = 299;

const ANCHOR_X = 993.3670959248644;
const ANCHOR_Y = 192.03647644110893;
const OPTICAL_LOG_RATE = .331401614832527;
const COUNTERZOOM_BOTTOM_DROP = 68.34260289871058;
const BOTTOM_MARGIN = 8.5;
// FULL_CLEAR_2_DESKTOP_A_LEFT_MARGIN, SHA e669805e4cc3b427…
const PHONE_HEAD_OFFSET_PER_SCALE = (242.9229760565074 - 393 / 2) / .6;
const DESKTOP_HEAD_OFFSET_PER_SCALE = (778.7658827467187 - 1440 / 2) / .85;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smoothstep = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};
const smooth5 = (value: number) => {
  const t = clamp01(value);
  return t * t * t * (10 + t * (-15 + 6 * t));
};
const dimension = (value: number) => Number.isFinite(value) ? Math.max(1, value) : 1;

/** Cancel the photographed optical enlargement through the clear run, then
 * integrate a 150 ms velocity pickup. The resulting offset stays constant
 * after frame19: there is no later compensation catch-up or gait retiming.
 */
function scaleRatio(frame: number) {
  const seconds = frame / SELECTED_A_FPS;
  const start = 10 / SELECTED_A_FPS;
  const duration = 9 / SELECTED_A_FPS;
  const u = clamp01((seconds - start) / duration);
  const counterSeconds = seconds <= start
    ? seconds
    : u < 1
      ? start + duration * (u - u * u * u + .5 * u * u * u * u)
      : start + duration * .5;
  return Math.exp(-OPTICAL_LOG_RATE * counterSeconds);
}

/** Same endpoint for A's held pose, Q, every B02 frame, E and static recovery. */
export function endpointAt(width: number, height: number): SelectedACameraPose {
  const w = dimension(width), h = dimension(height), mobile = w <= 720;
  const artWidth = mobile ? w : w * .517;
  const scale = mobile
    ? Math.min(.88 * (h + 24) / 1080, Math.max(1, w - 48) / 500)
    : Math.max((h + 24) / 1080, w / 1920);
  const x = Math.max(w - 1920 * scale,
    Math.min(0, artWidth / 2 - 530 * scale, artWidth - 24 - (mobile ? 790 : 775) * scale));
  const floor = h + 12 - 1080 * scale;
  const y = mobile
    ? w >= 360 && h >= 720 ? Math.max(floor, 230 - 170 * scale) : floor
    : Math.max(floor, Math.min(-12, h - 14 - 610 * scale));
  return {scale, x, y};
}

function firstPose(frame: number, w: number, h: number): SelectedACameraPose {
  const mobile = w <= 720;
  const baseScale = mobile
    ? .6 * Math.min(w / 393, h / 724)
    : .85 * Math.min(w / 1440, h / 900);
  const minimumRatio = scaleRatio(39);
  // Width support is solved once before first paint, never corrected at a
  // contact frame. Extreme wide/short windows may naturally frame a portrait;
  // they must not expose an internal source edge or stretch the anatomy.
  const initialScale = Math.max(baseScale, (w + 2) / (1920 * minimumRatio));
  const minimumScale = initialScale * minimumRatio;
  const preferredAnchorX = w / 2 + initialScale *
    (mobile ? PHONE_HEAD_OFFSET_PER_SCALE : DESKTOP_HEAD_OFFSET_PER_SCALE);
  const anchorX = Math.min(ANCHOR_X * minimumScale - .25,
    Math.max(w + .25 - (1920 - ANCHOR_X) * minimumScale, preferredAnchorX));
  const overscan = BOTTOM_MARGIN + COUNTERZOOM_BOTTOM_DROP * initialScale;
  const anchorY = h + overscan - (1080 - ANCHOR_Y) * initialScale;
  const scale = initialScale * scaleRatio(frame);
  return {scale, x: anchorX - ANCHOR_X * scale, y: anchorY - ANCHOR_Y * scale};
}

/** Frame0..3 focus; 4..9 clear running; 10..19 integrated pickup. The native
 * source continues at1× throughout. From39 to275, the sealed smooth5 affine
 * segment arrives exactly once. All later frames keep the same Q/E endpoint.
 * No rotation, separate x/y scaling, mesh, source seek or frame-local clamp.
 */
export function cameraAt(frame: number, width: number, height: number): SelectedACameraPose {
  const w = dimension(width), h = dimension(height);
  const f = Number.isFinite(frame) ? Math.max(0, Math.min(SELECTED_A_LAST_FRAME, frame)) : 0;
  if (f <= 39) return firstPose(f, w, h);
  const end = endpointAt(w, h);
  if (f >= SELECTED_A_ARRIVAL_FRAME) return end;
  const start = firstPose(39, w, h);
  const progress = smooth5((f - 39) / (SELECTED_A_ARRIVAL_FRAME - 39));
  return {
    scale: start.scale + (end.scale - start.scale) * progress,
    x: start.x + (end.x - start.x) * progress,
    y: start.y + (end.y - start.y) * progress,
  };
}

/** Source-pixel sigma used by the reviewed film; multiply by camera scale
 * only when expressing it as a CSS blur on a rendered source-sized plane.
 */
export function defocusAt(frame: number) {
  const f = Number.isFinite(frame) ? Math.max(0, frame) : 0;
  return f < 4 ? 8 * (1 - smoothstep(f / 4)) : 0;
}
