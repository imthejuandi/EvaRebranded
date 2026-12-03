import assert from 'node:assert/strict';
import test from 'node:test';
import {runnerCameraPose,runnerCameraTravel,RUNNER_CAMERA_ARRIVAL_FRAME} from '../components/story/runner-camera.ts';

const cases=[
 {width:390,height:844,mobile:true,nativeScale:.5474247685,nativeLeft:-41.4875,nativeTop:126.375},
 {width:1366,height:840,mobile:false,nativeScale:.6377748843,nativeLeft:407.48125,nativeTop:75.59375},
];
test('one camera follows a straight line at constant middle velocity, then holds through the remaining real pose',()=>{
 for(const layout of cases){
  const start=runnerCameraPose(0,layout),end=runnerCameraPose(1,layout);
  let prior=0;
  for(let f=0;f<=299;f++){
   const p=runnerCameraPose(f/299,layout),u=runnerCameraTravel(f/60);
   assert.ok(u>=prior);prior=u;
   for(const key of ['neutralScale','neutralX','neutralY'])assert.ok(Math.abs(p[key]-(start[key]+(end[key]-start[key])*u))<1e-8);
   if(f>=RUNNER_CAMERA_ARRIVAL_FRAME)for(const key of ['neutralScale','neutralX','neutralY'])assert.equal(p[key],end[key]);
   if(f>8&&f<225){const next=runnerCameraPose((f+1)/299,layout);assert.ok(Math.abs((next.travel-p.travel)-1/(60*(3.9-.12)))<1e-8);}
  }
 }
});

test('the first registered source transform exactly restores the native video projection on both layouts',()=>{
 const g=.960297372263512,n=.8444444444444444*g,nx=577.2*g+39.11564669,ny=66*g+21.95357208;
 for(const layout of cases){
  const pose=runnerCameraPose(0,layout),crop=layout.mobile?224:0;
  for(const [x,y] of [[0,0],[432,540],[864,1080]]){
   assert.ok(Math.abs(pose.x+pose.rawScale*(n*x+nx-crop)-(layout.nativeLeft+layout.nativeScale*x))<1e-7);
   assert.ok(Math.abs(pose.y+pose.rawScale*(n*y+ny)-(layout.nativeTop+layout.nativeScale*y))<1e-7);
  }
 }
});
