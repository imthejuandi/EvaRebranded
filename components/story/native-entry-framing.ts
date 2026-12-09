import {mobileOriginalHero} from './mobile-approved-framing';
import optics from './mobile-approved-handoff.json';
import {selectedAperture} from './mobile-selected-framing';

export type EntryGate=97|195|292;
export type NativePose={scale:number;x:number;y:number};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const q=(n:number)=>{const t=clamp(n);return t*t*t*(10+t*(-15+6*t));};
// Uniform fits to the actual H crown and heel centroids, with M0's incoming
// focus at8 native pixels. No independent x/y scale, shear or anatomical warp.
export const NATIVE_M0_TO_H={
 97:{scale:1.011557562271066,x:-75.83011401495548,y:-352.8483241179204},
 195:{scale:1.0075931597870147,x:-65.80641668440921,y:-344.5814521326569},
 292:{scale:1.0132225131659554,x:-74.26929097068295,y:-351.40574736471615},
} as const;
export const NATIVE_STOP_TO_VIRTUAL:NativePose={scale:1.516475463472483,x:-240.6104211930121,y:-532.4150218777382};
export function nativeEntryFromHero(hero:NativePose,gate:EntryGate):NativePose{
 const m=NATIVE_M0_TO_H[gate];return{scale:hero.scale*m.scale,x:hero.x+hero.scale*m.x,y:hero.y+hero.scale*m.y};
}
export function nativeEntryPose(width:number,height:number,gate:EntryGate):NativePose{
 return nativeEntryFromHero(mobileOriginalHero(width,height),gate);
}
function sourceOptics(f:number):NativePose{
 const n=Math.max(0,Math.min(12,f)),lo=Math.floor(n),hi=Math.min(12,lo+1),u=n-lo;
 const a=optics.rows[lo],b=optics.rows[hi],g=a[0]+(b[0]-a[0])*u;
 const x=a[1]+(b[1]-a[1])*u,y=a[2]+(b[2]-a[2])*u;
 return{scale:g,x:x-g*optics.anchor[0],y:y-g*optics.anchor[1]};
}
export const entryDefocus=(f:number)=>8*(1-q(f/4));
export const entryFieldMix=(f:number)=>1-q((f-4)/8);
/** The source keeps running at1x. Counter only its measured optical growth
 * during focus0..4, then release that counter smoothly4..12. Zoom is therefore
 * absent while the incoming picture resolves and begins only on the clear M. */
export function nativeMoviePose(width:number,height:number,frame:number,gate:EntryGate,visibleHeight=height,startOverride?:NativePose):NativePose{
 const f=Math.max(0,Math.min(112,frame)),u=clamp((f-4)/8);
 const counter=f<=4?f:f<12?4+8*(u-u*u*u+.5*u*u*u*u):8;
 const o=sourceOptics(counter),start=startOverride??nativeEntryPose(width,height,gate);
 const first={scale:start.scale/o.scale,x:start.x-start.scale*o.x/o.scale,y:start.y-start.scale*o.y/o.scale};
 const p=selectedAperture(width,height,visibleHeight),m=NATIVE_STOP_TO_VIRTUAL;
 const end={scale:p.scale*m.scale,x:p.x+p.scale*m.x,y:p.y+p.scale*m.y};
 const t=q((f-64)/48);
 return{scale:first.scale+(end.scale-first.scale)*t,x:first.x+(end.x-first.x)*t,y:first.y+(end.y-first.y)*t};
}
