export const RUNNER_QUESTION_REVEAL_MS = 650;

const ease = (value: number, from: number, to: number) => {
  const progress = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return progress * progress * (3 - 2 * progress);
};

/** The hero leaves on the biomarker clock, before the camera owns the picture. */
export function runnerForegroundOpacity(signalExit: number) {
  return signalExit < 0 ? 1 : 1 - ease(signalExit, 0, 1);
}

/** Reading starts only after the actual presented camera endpoint is held. */
export function runnerQuestionReading(elapsedMs: number) {
  return {
    progress: Math.max(0, Math.min(1, elapsedMs / RUNNER_QUESTION_REVEAL_MS)),
    first: ease(elapsedMs, 0, 350),
    second: ease(elapsedMs, 90, 480),
    emphasis: ease(elapsedMs, 210, RUNNER_QUESTION_REVEAL_MS),
  };
}

/** Retract only words that were actually painted before the camera reversed. */
export function runnerQuestionReturn(progress: number, shown: ReturnType<typeof runnerQuestionReading>) {
  return {
    progress: 1,
    first: shown.first * ease(progress, .715, .823),
    second: shown.second * ease(progress, .741, .855),
    emphasis: shown.emphasis * ease(progress, .772, .881),
  };
}
