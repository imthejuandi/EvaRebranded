import {BODY_MATERIAL_RATE} from './body-signal-playback.ts';
import {BODY_RESOLVE_END, BODY_SIGNAL_DURATION, bodySignalLayout} from './body-signal.ts';

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const progress = (frame: number, start: number, end: number) => clamp((frame - start) / (end - start));
const eased = (frame: number, start: number, end: number) => {
  const t = progress(frame, start, end);
  return t * t * (3 - 2 * t);
};

// The caption leads the fork. A chapter jump lands after its labels settle.
export const PANEL_CHOICE_DURATION = 556;
const chapterStarts = [0, 100, 200, 418, PANEL_CHOICE_DURATION - 1];
export const panelChoiceStops = [0, 126, 260, 476];
export function panelChoiceProgress(frame: number) {
  return chapterStarts.slice(0, -1).map((start, index) => progress(frame, start, chapterStarts[index + 1]));
}

export function panelChoicePlayback(frame: number) {
  const chapter = frame < chapterStarts[1] ? 0 : frame < chapterStarts[2] ? 1 : frame < chapterStarts[3] ? 2 : 3;
  // Resolve 13, then change to TÚ / YOU while the fork occupies the field.
  const narrative = progress(frame, 0, 48) * BODY_RESOLVE_END
    + progress(frame, 285, 365) * (BODY_SIGNAL_DURATION - 1 - BODY_RESOLVE_END);
  return {
    chapter, narrative, materialFrame: frame * BODY_MATERIAL_RATE,
    orb: eased(frame, 534, PANEL_CHOICE_DURATION - 1),
    fork: {
      mix: eased(frame, 200, 224) * (1 - eased(frame, 482, 508)),
      spread: eased(frame, 225, 251) * (1 - eased(frame, 447, 471)),
    },
    labels: eased(frame, 242, 260) * (1 - eased(frame, 426, 442)),
  };
}

export function panelChoiceLayout(width: number, height: number) {
  const {mobile, pitch} = bodySignalLayout(width, height);
  const titleBottom = height * .15 + 2.06 * Math.min(width * .117, height * .065);
  const mobileSpace = height - 288 - titleBottom;
  const startX = width * (mobile ? .065 : .48);
  const endX = width * (mobile ? .405 : .68);
  return {
    startX, endX,
    labelLeft: endX + Math.max(12, pitch * 1.8),
    centerY: mobile ? titleBottom + mobileSpace / 2 : height * .5,
    halfGap: mobile ? Math.max(26, Math.min(62, mobileSpace * .23)) : Math.min(height * .11, 94),
  };
}
