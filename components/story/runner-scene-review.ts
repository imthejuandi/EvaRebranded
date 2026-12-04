'use client';

import {useLayoutEffect,useState} from 'react';
import type {RunnerScenePosition} from './runner-camera';

// Exact native RGB endpoint decoded from the approved original B02 film.
// This matches the playing decoder's colour values at its held final frame.
export const RUNNER_REFERENCE_PORTRAIT='/art/runner-scroll/review-b02/hold-native.png';
const STORAGE_KEY='eva.runnerScene.review';

export const RUNNER_SCENE_REVIEW_METADATA={
  reference:{id:'reference',source:'B02',portrait:RUNNER_REFERENCE_PORTRAIT,composition:'off-centre-left'},
  centered:{id:'centered',source:'B02',portrait:RUNNER_REFERENCE_PORTRAIT,composition:'centered'},
} as const;

const isPosition=(value:string|null):value is RunnerScenePosition=>value==='reference'||value==='centered';

// A query chooses only the composition of the approved original photograph.
// Session storage carries that choice across the existing language navigation.
export function useRunnerSceneReview(){
  const [scenePosition,setScenePosition]=useState<RunnerScenePosition>('reference');
  useLayoutEffect(()=>{
    const update=()=>{
      const requested=new URLSearchParams(location.search).get('runnerScene');
      let saved:string|null=null;
      try {saved=sessionStorage.getItem(STORAGE_KEY);} catch {/* Private browsing can deny storage. */}
      const selected=isPosition(requested)?requested:isPosition(saved)?saved:'reference';
      if(isPosition(requested))try {sessionStorage.setItem(STORAGE_KEY,requested);} catch {/* URL still selects the review. */}
      setScenePosition(selected);
    };
    update();
    window.addEventListener('popstate',update);
    return ()=>window.removeEventListener('popstate',update);
  },[]);
  return {scenePosition,sceneMetadata:RUNNER_SCENE_REVIEW_METADATA[scenePosition]};
}
