import test from 'node:test';
import assert from 'node:assert/strict';
import {scrollArcSample,scrollArcTrack,RUNNER_VIEWPORTS_PER_SECOND as rate,RUNNER_APPROACH_SECONDS as a,RUNNER_LIGHT_SECONDS as b} from '../components/story/runner-scroll-clock.ts';
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
test('equal scroll distance advances equal footage time in both beats',()=>{
 for (const cut of [.24,.42,.68]) {
  const lightStart=cut+rate*a+.21;
  const delta=.09;
  close((scrollArcSample(cut+.14+delta,cut).approach-scrollArcSample(cut+.14,cut).approach)*a,delta/rate);
  close((scrollArcSample(lightStart+.14+delta,cut).light-scrollArcSample(lightStart+.14,cut).light)*b,delta/rate);
  close(scrollArcSample(lightStart-.1,cut).visual,.91);
  close(scrollArcSample(lightStart+rate*b+.01,cut).visual,1.88);
  close(scrollArcTrack(cut),lightStart+rate*b+1.20);
 }
});
test('scrubbing is reversible and does not jump on a matching-stride cut',()=>{
 for (const cut of [.24,.57,.68]) {
  close(scrollArcSample(cut,cut).approach,0);
  assert.ok(scrollArcSample(cut+.80,cut).approach>scrollArcSample(cut+.40,cut).approach);
 }
});
