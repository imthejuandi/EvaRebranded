import {heroLayout} from '@/lib/hero-layout';
import handoff from './mobile-approved-handoff.json';
export const MOBILE_SOURCE_WIDTH=1080,MOBILE_SOURCE_HEIGHT=1920;
export const MOBILE_HANDOFF_FRAMES=12;
export const MOBILE_H_FITS={
 97: {
  "scale": 1.0336163061788264,
  "x": 46.0862555597991,
  "y": 317.24623197063863
 },
 195: {
  "scale": 1.0263999305895912,
  "x": 44.41897940160453,
  "y": 313.21773261116965
 },
 292: {
  "scale": 1.0454537342576082,
  "x": 41.74227150424156,
  "y": 303.1554720792628
 }
} as const;
export function mobileOriginalHero(width:number,height:number){
 const h=heroLayout(width,height),scale=Math.max(h.runnerWidth/864,h.runnerHeight/1080);
 return {scale,x:(width-h.runnerWidth)/2+(h.runnerWidth-864*scale)/2,
  y:h.runnerTop+(h.runnerHeight-1080*scale)/2};
}
/** One constant source projection. The movie owns every optical camera move. */
export function mobileApprovedPose(width:number,height:number){
 const h=mobileOriginalHero(width,height),fit=MOBILE_H_FITS[97];
 const baseScale=h.scale/fit.scale,baseX=h.x-baseScale*fit.x,baseY=h.y-baseScale*fit.y;
 const anchorX=baseX+540*baseScale,anchorY=baseY+531*baseScale;
 const scale=Math.max(baseScale,width/1080);
 const x=Math.max(width-1080*scale,Math.min(0,anchorX-540*scale));
 const y=Math.max(height-1920*scale,anchorY-531*scale);
 return {scale,x,y};
}
export function mobileEntryRegistration(width:number,height:number,gate:97|195|292,phoneHeight=height){
 const h=mobileOriginalHero(width,height),p=mobileApprovedPose(width,phoneHeight),fit=MOBILE_H_FITS[gate];
 const scale=p.scale*fit.scale/h.scale;
 return {scale,x:p.x+p.scale*fit.x-h.x*scale,y:p.y+p.scale*fit.y-h.y*scale};
}

/** The outgoing blurred film follows the incoming film's measured optical
 * camera while both are visible. Gait remains native on both players; only
 * one uniform stage matrix is applied, without rotation or anatomical warp.
 */
export function mobileHandoffRegistration(width:number,height:number,gate:97|195|292,frame:number,phoneHeight=height){
 const f=Math.max(0,Math.min(MOBILE_HANDOFF_FRAMES,frame)),lo=Math.floor(f),hi=Math.min(MOBILE_HANDOFF_FRAMES,lo+1),u=f-lo;
 const a=handoff.rows[lo],b=handoff.rows[hi];
 const g=a[0]+(b[0]-a[0])*u,qx=a[1]+(b[1]-a[1])*u,qy=a[2]+(b[2]-a[2])*u;
 const tx=qx-g*handoff.anchor[0],ty=qy-g*handoff.anchor[1];
 const h=mobileOriginalHero(width,height),p=mobileApprovedPose(width,phoneHeight),fit=MOBILE_H_FITS[gate];
 const scale=p.scale*g*fit.scale/h.scale;
 return {scale,x:p.x+p.scale*(g*fit.x+tx)-h.x*scale,y:p.y+p.scale*(g*fit.y+ty)-h.y*scale};
}
