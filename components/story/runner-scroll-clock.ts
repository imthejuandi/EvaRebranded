/** Scroll distance is measured in viewport heights, independently of native scroll velocity. */
export const RUNNER_VIEWPORTS_PER_SECOND = .31;
export const RUNNER_APPROACH_SECONDS = 118/24;
export const RUNNER_LIGHT_SECONDS = 58/24;
const QUESTION_READ = .21;
const EVIDENCE_READ = .20;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export const scrollArcTrack = (start = .24) =>
  1 + start + RUNNER_VIEWPORTS_PER_SECOND * (RUNNER_APPROACH_SECONDS + RUNNER_LIGHT_SECONDS) +
  QUESTION_READ + EVIDENCE_READ;

export function scrollArcSample(p: number, start: number) {
  const approachSpan = RUNNER_APPROACH_SECONDS * RUNNER_VIEWPORTS_PER_SECOND;
  const lightSpan = RUNNER_LIGHT_SECONDS * RUNNER_VIEWPORTS_PER_SECOND;
  const approachEnd = start + approachSpan;
  const lightStart = approachEnd + QUESTION_READ;
  const approach = clamp((p - start) / approachSpan);
  const light = clamp((p - lightStart) / lightSpan);
  const visual = p < approachEnd ? .24 + approach * .65
    : p < lightStart ? .91
    : light < 1 ? 1.04 + light * .77 : 1.88;
  return {visual, approach, light};
}
