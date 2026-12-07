import assert from 'node:assert/strict';
import test from 'node:test';
import {runnerCameraPose,runnerCameraTravel,runnerSceneEndpoint,RUNNER_CAMERA_ARRIVAL_FRAME} from '../components/story/runner-camera.ts';
import sourceCamera from '../components/story/runner-camera-data.json' with {type:'json'};

const cases=[
 {width:390,height:844,mobile:true,nativeScale:.5474247685,nativeLeft:-41.4875,nativeTop:126.375},
 {width:1366,height:840,mobile:false,nativeScale:.6377748843,nativeLeft:407.48125,nativeTop:75.59375},
];
test('one camera follows a straight path with steady proportional enlargement, then holds during the real settling pose',()=>{
 for(const layout of cases){
  const start=runnerCameraPose(0,layout),end=runnerCameraPose(1,layout);
  let prior=0;
  for(let f=0;f<=299;f++){
   const p=runnerCameraPose(f/299,layout),u=p.travel;
   assert.ok(u>=prior);prior=u;
   for(const key of ['neutralScale','neutralX','neutralY'])assert.ok(Math.abs(p[key]-(start[key]+(end[key]-start[key])*u))<1e-8);
   if(f>=RUNNER_CAMERA_ARRIVAL_FRAME)for(const key of ['neutralScale','neutralX','neutralY'])assert.equal(p[key],end[key]);
   if(f>22&&f<232){const next=runnerCameraPose((f+1)/299,layout);const clockStep=runnerCameraTravel((f+1)/60)-runnerCameraTravel(f/60);assert.ok(Math.abs(Math.log(next.neutralScale/p.neutralScale)-Math.log(end.neutralScale/start.neutralScale)*clockStep)<1e-8);}
  }
 }
});

test('the first registered source transform exactly restores the native video projection on both layouts',()=>{
 const g=.960297372263512,n=.8444444444444444*g,nx=577.2*g+39.11564669,ny=66*g+21.95357208;
 for(const layout of cases){
  const pose=runnerCameraPose(0,layout),crop=0;
  for(const [x,y] of [[0,0],[432,540],[864,1080]]){
   assert.ok(Math.abs(pose.x+pose.rawScale*(n*x+nx-crop)-(layout.nativeLeft+layout.nativeScale*x))<1e-7);
   assert.ok(Math.abs(pose.y+pose.rawScale*(n*y+ny)-(layout.nativeTop+layout.nativeScale*y))<1e-7);
  }
 }
});

// The close-up must fit the actual picture space, even with short mobile copy.
test('protected profile fits the art rectangle and pickup avoids a sudden enlargement',()=>{
 for(const c of [{width:393,height:724,mobile:true,artBottom:365-52},
 {width:390,height:844,mobile:true,artBottom:504-52},
 {width:320,height:568,mobile:true,artTop:52,artBottom:255-40},
 {width:721,height:844,mobile:false,copyLeft:721*.517,artBottom:812}]){
  const layout={nativeScale:.5474247685,nativeLeft:-41.4875,nativeTop:126.375,artTop:64,...c};
  const a=runnerCameraPose(0,layout),b=runnerCameraPose(1,layout),half=runnerCameraPose(30/299,layout);
  const [s,cx,cy]=sourceCamera.delivery300[RUNNER_CAMERA_ARRIVAL_FRAME];
  const [ax,ay]=sourceCamera.canonicalAnchor;
  const point=(x,y)=>[b.x+b.rawScale*(cx+s*(x-ax)),b.y+b.rawScale*(cy+s*(y-ay))];
  const [left,top]=point(145,155),[right,bottom]=point(805,805);
  assert.ok(left>=15);assert.ok(right<=(layout.mobile?layout.width:layout.copyLeft-20)-15);
  assert.ok(top>=layout.artTop);assert.ok(bottom<=layout.artBottom);
  assert.ok(half.neutralScale/a.neutralScale<1.27);
 }
});

test('both B02 compositions are already reached in A and retain the same source affine after its final frame',()=>{
 for(const dimensions of [
  {width:393,height:724,mobile:true,artTop:64,artBottom:313},
  {width:320,height:568,mobile:true,artTop:52,artBottom:215},
  {width:1440,height:900,mobile:false,artTop:64,artBottom:868,copyLeft:1440*.517},
 ])for(const scenePosition of ['reference','centered']){
  const layout={nativeScale:.5474247685,nativeLeft:-41.4875,nativeTop:126.375,...dimensions,scenePosition};
  const endpoint=runnerSceneEndpoint(layout),held=runnerCameraPose(1,layout);
  const [s,cx,cy]=sourceCamera.delivery300[RUNNER_CAMERA_ARRIVAL_FRAME];
  assert.ok(Math.abs(held.rawScale*s-endpoint.scale)<1e-12);
  assert.ok(Math.abs(held.x+held.rawScale*cx-endpoint.anchorX)<1e-10);
  assert.ok(Math.abs(held.y+held.rawScale*cy-endpoint.anchorY)<1e-10);
  assert.ok(endpoint.y+170*endpoint.scale>=layout.artTop-1e-10);
  assert.ok(endpoint.y+690*endpoint.scale<=layout.artBottom+1e-10);
  for(const progress of [1,1.04,1.8,2])assert.deepEqual(runnerCameraPose(progress,layout),held);
 }
});

test('B02 review changes horizontal destination only and preserves native registration',()=>{
 for(const dimensions of [
  {width:393,height:724,mobile:true,artTop:64,artBottom:313},
  {width:1440,height:900,mobile:false,artTop:64,artBottom:868,copyLeft:1440*.517},
 ]){
  const layout={nativeScale:.5474247685,nativeLeft:-41.4875,nativeTop:126.375,...dimensions};
  const reference={...layout,scenePosition:'reference'},centered={...layout,scenePosition:'centered'};
  assert.deepEqual(runnerCameraPose(0,reference),runnerCameraPose(0,centered));
  const a=runnerSceneEndpoint(reference),b=runnerSceneEndpoint(centered);
  assert.equal(a.scale,b.scale);assert.equal(a.y,b.y);
  assert.ok(Math.abs((b.x-a.x)-(layout.mobile?layout.width*.206:b.artWidth*.065))<1e-10);
  assert.ok(Math.abs(b.headCenterX-(layout.mobile?layout.width:layout.copyLeft)/2)<1e-10);
 }
});


test('original stopped source keeps one exact affine from frame255 through299 and throughout both readings',()=>{
 for(const c of cases){
  const layout={...c,scenePosition:'centered'},start=runnerCameraPose(255/299,layout);
  for(let f=255;f<=299;f++){
   const pose=runnerCameraPose(f/299,layout);
   for(const key of ['rawScale','x','y','neutralScale','neutralX','neutralY'])assert.equal(pose[key],start[key],key+' must not drift after source stop');
  }
  for(const progress of [1,1.04,1.8,2]){
   const pose=runnerCameraPose(progress,layout);
   for(const key of ['rawScale','x','y'])assert.equal(pose[key],start[key]);
  }
 }
});
