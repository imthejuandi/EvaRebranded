'use client';

import type {RunnerScenePosition} from './runner-camera';

// Exact native RGB endpoint decoded from the approved original B02 film.
// This matches the playing decoder's colour values at its held final frame.
export const RUNNER_REFERENCE_PORTRAIT='/art/runner-scroll/review-b02/hold-native.png';
const APPROVED_POSITION:RunnerScenePosition='centered';
const APPROVED_SCENE={id:'centered',source:'B02',portrait:RUNNER_REFERENCE_PORTRAIT,composition:'centered'} as const;

// The owner selected the centred comparison on 5 December. One immutable
// selection covers SSR, animation, Skip and calm recovery; old review queries
// or saved comparison preferences cannot restore the rejected composition.
export function useRunnerSceneReview(){
  return {scenePosition:APPROVED_POSITION,sceneMetadata:APPROVED_SCENE};
}
