import {heroLayout} from '@/lib/hero-layout';
import {endpointAt,type SelectedACameraPose} from './runner-selected-a-camera';

export const LOOP_PREFIX_FRAMES = 397;
export const LOOP_LAST_FRAME = LOOP_PREFIX_FRAMES + 447;
export const LOOP_A_LAST_FRAME = LOOP_PREFIX_FRAMES + 299;
export const LOOP_A_ARRIVAL_FRAME = LOOP_PREFIX_FRAMES + 275;
// Exact original blurred-H fit, before the rejected sharp-H registration.
export const LOOP_H_FIT = {"scale": 1.0691615673266877, "x": 482.25122172254447, "y": -28.934818413758638} as const;
const HEAD_X=993.3670959248644,HEAD_Y=192.03647644110893;
const BETA=.331401614832527,RAMP=.35;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease5=(n:number)=>{const t=clamp(n);return t*t*t*(10+t*(-15+6*t));};
const rampIntegral=(t:number)=>t*t*t-.5*t*t*t*t;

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
 const start=openingPoseAt(width,height);
 const anchor={x:start.x+HEAD_X*start.scale,y:start.y+HEAD_Y*start.scale};
 const duration=(LOOP_PREFIX_FRAMES-entry)/60;
 // H has full bottom padding. A's photographed edges are outside the viewport
 // BEFORE its first native frame, without adding a mask over the runner.
 const scale=Math.max(start.scale*Math.exp(BETA*RAMP/2+.035),
  (height+24-anchor.y)/(1080-HEAD_Y),
  (anchor.x+2)/HEAD_X,(width+2-anchor.x)/(1920-HEAD_X),
  (anchor.y+2)/(512+HEAD_Y));
 const incoming={scale,x:anchor.x-HEAD_X*scale,y:anchor.y-HEAD_Y*scale};
 const distance=Math.log(scale/start.scale);
 const ramp=Math.max(.02,Math.min(RAMP,duration/3,1.8*(duration-distance/BETA)));
 const middleVelocity=(distance-BETA*ramp/2)/(duration-ramp);
 return {start,incoming,anchor,duration,middleVelocity,ramp};
}

/** One positive camera velocity, carried across the loop/A handoff. Native
 * running stays1x; this only controls a uniform optical camera and its field.
 */
export function loopCameraAt(rawFrame:number,entry:number,width:number,height:number):SelectedACameraPose{
 const p=loopCameraPlan(entry,width,height);
 if(rawFrame<LOOP_PREFIX_FRAMES){
  const t=Math.max(0,Math.min(p.duration,(rawFrame-entry)/60)),ramp=p.ramp;
  let distance:number;
  if(t<ramp)distance=p.middleVelocity*ramp*rampIntegral(t/ramp);
  else if(t<=p.duration-ramp)distance=p.middleVelocity*(t-ramp/2);
  else{
   const tail=t-(p.duration-ramp),u=tail/ramp;
   distance=p.middleVelocity*(p.duration-1.5*ramp)+p.middleVelocity*tail+
    (BETA-p.middleVelocity)*ramp*rampIntegral(u);
  }
  const scale=p.start.scale*Math.exp(distance);
  return {scale,x:p.anchor.x-HEAD_X*scale,y:p.anchor.y-HEAD_Y*scale};
 }
 const f=rawFrame-LOOP_PREFIX_FRAMES,end=endpointAt(width,height);
 // Let the photographed camera continue its own zoom at the joining velocity.
 // The old inverse zoom / clear-frame pause is deliberately absent.
 if(f<=39)return p.incoming;
 if(f>=275)return end;
 const u=ease5((f-39)/(275-39));
 return {scale:p.incoming.scale+(end.scale-p.incoming.scale)*u,
  x:p.incoming.x+(end.x-p.incoming.x)*u,y:p.incoming.y+(end.y-p.incoming.y)*u};
}
