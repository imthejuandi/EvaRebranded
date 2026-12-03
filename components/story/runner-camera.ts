import data from './runner-camera-data.json' with {type:'json'};
import {RUNNER_APPROACH_LAST_FRAME} from './runner-approach-clock.ts';

export const RUNNER_CAMERA_ARRIVAL_FRAME = 234;
const MOVE_SECONDS = RUNNER_CAMERA_ARRIVAL_FRAME / 60;
const RAMP_SECONDS = .12;
const SOURCE_ANCHOR = data.canonicalAnchor;
// Every native gate uses this same source-space registration. Its inverse
// restores the actual responsive native-video cover crop at the first paint.
const G = .960297372263512;
const EMBED_SCALE = (608 / 720) * G;
const EMBED_X = 577.2 * G + 39.11564669;
const EMBED_Y = 66 * G + 21.95357208;

export type RunnerCameraLayout = {
  width:number;height:number;mobile:boolean;
  nativeScale:number;nativeLeft:number;nativeTop:number;
};

export function runnerCameraTravel(seconds:number) {
  const t=Math.max(0,Math.min(MOVE_SECONDS,seconds)),r=RAMP_SECONDS;
  const distance=t<r?t*t/(2*r):t>MOVE_SECONDS-r
    ? MOVE_SECONDS-r-(MOVE_SECONDS-t)**2/(2*r):t-r/2;
  return distance/(MOVE_SECONDS-r);
}

export function runnerCameraPose(progress:number,layout:RunnerCameraLayout) {
  const frame=Math.max(0,Math.min(RUNNER_APPROACH_LAST_FRAME,Math.round(progress*RUNNER_APPROACH_LAST_FRAME)));
  const [scale,cx,cy]=data.delivery300[frame];
  const [s0,cx0,cy0]=data.delivery300[0];
  const cropX=layout.mobile?224:0,sourceWidth=layout.mobile?976:1920;
  const base=Math.max(layout.height/1080,layout.width/sourceWidth);
  const left=layout.mobile?(layout.width-sourceWidth*base)/2:0;
  const top=(layout.height-1080*base)*(layout.mobile?.4:.5);
  const native=layout.nativeScale/EMBED_SCALE;
  const ax=layout.nativeLeft-native*EMBED_X,ay=layout.nativeTop-native*EMBED_Y;
  const startScale=native*s0,startX=native*cx0+ax,startY=native*cy0+ay;
  const endScale=base*1.05;
  const endX=left+(SOURCE_ANCHOR[0]-cropX)*base
    +(layout.mobile?0:Math.min(0,layout.width*.48-layout.height*.73));
  const endY=top+SOURCE_ANCHOR[1]*base;
  const travel=runnerCameraTravel(frame/60);
  const desiredScale=startScale+(endScale-startScale)*travel;
  const desiredX=startX+(endX-startX)*travel,desiredY=startY+(endY-startY)*travel;
  // A single affine cancels only the photographed neutral camera. The real
  // arm pump, head bob and anatomical roll stay in the picture.
  const rawScale=desiredScale/scale;
  const x=desiredX-rawScale*(cx-cropX),y=desiredY-rawScale*cy;
  return {frame,travel,scale:rawScale/base,shiftX:x-left,shiftY:y-top,
    rawScale,x,y,base,left,top,width:sourceWidth*base,height:1080*base,
    neutralScale:desiredScale,neutralX:desiredX,neutralY:desiredY,
    sourceWidth,cropX};
}
