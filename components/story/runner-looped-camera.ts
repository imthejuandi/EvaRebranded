import {heroLayout} from '@/lib/hero-layout';
import optics from './runner-source-optics.json';
import {endpointAt,type SelectedACameraPose} from './runner-selected-a-camera';

export const LOOP_PREFIX_FRAMES = 397;
export const LOOP_LAST_FRAME = LOOP_PREFIX_FRAMES + 447;
export const LOOP_A_LAST_FRAME = LOOP_PREFIX_FRAMES + 299;
export const LOOP_A_ARRIVAL_FRAME = LOOP_PREFIX_FRAMES + 275;
// Exact original blurred-H fit, before the rejected sharp-H registration.
export const LOOP_H_FIT = {"scale": 1.0691615673266877, "x": 482.25122172254447, "y": -28.934818413758638} as const;
const HEAD_X=993.3670959248644,HEAD_Y=192.03647644110893;
const START_RAMP=.35,ARRIVAL_RAMP=1.2,BAKED_H_RATE=.331401614832527;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const ease5=(n:number)=>{const t=clamp(n);return t*t*t*(10+t*(-15+6*t));};
const rampIntegral=(t:number)=>t*t*t-.5*t*t*t*t;

/** Empirical native-photo magnification and smooth camera-anchor trend. The
 * first8 frames also account for the master's already-baked moving H blend.
 * This only controls one uniform camera; it never warps photographed anatomy.
 */
export function loopNativeOpticsAt(frame:number){
 const f=Math.max(0,Math.min(275,frame)),lo=Math.floor(f),hi=Math.min(275,lo+1),u=f-lo;
 const a=optics.rows[lo],b=optics.rows[hi];
 let g=a[0]+(b[0]-a[0])*u,qx=a[1]+(b[1]-a[1])*u,qy=a[2]+(b[2]-a[2])*u;
 if(f<7){
  const mix=ease(f/7),h=Math.exp(BAKED_H_RATE*f/60);
  g=h+(g-h)*mix;qx=HEAD_X+(qx-HEAD_X)*mix;qy=HEAD_Y+(qy-HEAD_Y)*mix;
 }
 return {g,qx,qy};
}

/** A short lens-focus bridge, confined to the moving H/A handoff. */
export function loopTransitionDefocusAt(rawFrame:number){
 const start=LOOP_PREFIX_FRAMES-12,peak=LOOP_PREFIX_FRAMES+4,end=LOOP_PREFIX_FRAMES+24;
 if(rawFrame<=start||rawFrame>=end)return 0;
 return rawFrame<=peak?5.5*ease5((rawFrame-start)/(peak-start)):
  5.5*(1-ease5((rawFrame-peak)/(end-peak)));
}

/** Original object-fit:cover, including the hidden crop. No modification of H. */
export function openingPoseAt(width:number,height:number):SelectedACameraPose{
 const h=heroLayout(width,height);
 const cover=Math.max(h.runnerWidth/864,h.runnerHeight/1080);
 const hx=(width-h.runnerWidth)/2+(h.runnerWidth-864*cover)/2;
 const hy=h.runnerTop+(h.runnerHeight-1080*cover)/2;
 const scale=cover/LOOP_H_FIT.scale;
 return {scale,x:hx-scale*LOOP_H_FIT.x,y:hy-scale*LOOP_H_FIT.y};
}

/** The original visible crop and radial feather, expressed on the film plane. */
export function loopHeroMaskRect(width:number,height:number){
 const h=heroLayout(width,height),cover=Math.max(h.runnerWidth/864,h.runnerHeight/1080);
 const w=h.runnerWidth/cover,hg=h.runnerHeight/cover;
 return {x:LOOP_H_FIT.x+LOOP_H_FIT.scale*(864-w)/2,
  y:512+LOOP_H_FIT.y+LOOP_H_FIT.scale*(1080-hg)/2,
  width:w*LOOP_H_FIT.scale,height:hg*LOOP_H_FIT.scale};
}

export function loopCameraPlan(entry:number,width:number,height:number){
 const start=openingPoseAt(width,height),end=endpointAt(width,height);
 const anchor={x:start.x+HEAD_X*start.scale,y:start.y+HEAD_Y*start.scale};
 const last=loopNativeOpticsAt(275);
 const endAnchor={x:end.x+last.qx*end.scale,y:end.y+last.qy*end.scale};
 const duration=(LOOP_PREFIX_FRAMES-entry)/60,totalDuration=duration+275/60;
 const finalPhysicalScale=end.scale*last.g;
 const physicalVelocity=(finalPhysicalScale-start.scale)/(totalDuration-(START_RAMP+ARRIVAL_RAMP)/2);
 return {start,end,anchor,endAnchor,duration,totalDuration,finalPhysicalScale,physicalVelocity};
}

/** One clock and one apparent-size rate for BOTH photographic portions.
 * Inverse native magnification cancels the clear clip's own changing zoom.
 */
export function loopZoomStateAt(rawFrame:number,entry:number,width:number,height:number){
 const p=loopCameraPlan(entry,width,height);
 const time=Math.max(0,Math.min(p.totalDuration,(rawFrame-entry)/60));
 let distance:number,velocity:number;
 if(time<START_RAMP){
  const u=time/START_RAMP;distance=p.physicalVelocity*START_RAMP*rampIntegral(u);
  velocity=p.physicalVelocity*ease(u);
 }else if(time<=p.totalDuration-ARRIVAL_RAMP){
  distance=p.physicalVelocity*(time-START_RAMP/2);velocity=p.physicalVelocity;
 }else{
  const tail=time-(p.totalDuration-ARRIVAL_RAMP),u=tail/ARRIVAL_RAMP;
  distance=p.physicalVelocity*(p.totalDuration-ARRIVAL_RAMP-START_RAMP/2)+
   p.physicalVelocity*tail-p.physicalVelocity*ARRIVAL_RAMP*rampIntegral(u);
  velocity=p.physicalVelocity*(1-ease(u));
 }
 const physicalScale=p.start.scale+distance;
 const f=rawFrame-LOOP_PREFIX_FRAMES,native=loopNativeOpticsAt(Math.max(0,f));
 const move=ease5(Math.max(0,f)/275);
 const anchorX=p.anchor.x+(p.endAnchor.x-p.anchor.x)*move;
 const anchorY=p.anchor.y+(p.endAnchor.y-p.anchor.y)*move;
 const scale=physicalScale/native.g;
 const camera=f>=275?p.end:{scale,x:anchorX-native.qx*scale,y:anchorY-native.qy*scale};
 return {camera,physicalScale,physicalVelocity:velocity,sourceMagnification:native.g,anchorX,anchorY};
}

export function loopCameraAt(rawFrame:number,entry:number,width:number,height:number):SelectedACameraPose{
 return loopZoomStateAt(rawFrame,entry,width,height).camera;
}
