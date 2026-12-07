import data from './runner-camera-data.json' with {type:'json'};
import {RUNNER_APPROACH_LAST_FRAME} from './runner-approach-clock.ts';

export const RUNNER_CAMERA_ARRIVAL_FRAME = 255;
const MOVE_SECONDS = RUNNER_CAMERA_ARRIVAL_FRAME / 60;
const RAMP_SECONDS = .35;
const SOURCE_ANCHOR = data.canonicalAnchor;
// Every native gate uses this same source-space registration. Its inverse
// restores the actual responsive native-video cover crop at the first paint.
const G = .960297372263512;
const EMBED_SCALE = (608 / 720) * G;
const EMBED_X = 577.2 * G + 39.11564669;
const EMBED_Y = 66 * G + 21.95357208;

export type RunnerScenePosition = 'reference' | 'centered';

export type RunnerCameraLayout = {
  width:number;height:number;mobile:boolean;
  nativeScale:number;nativeLeft:number;nativeTop:number;
  artTop?:number;artBottom?:number;copyLeft?:number;
  scenePosition?:RunnerScenePosition;
};

type RunnerSceneLayout = Pick<RunnerCameraLayout,'width'|'height'|'mobile'|'artTop'|'artBottom'|'copyLeft'|'scenePosition'>;

// B02 and A's native endpoint share the original 1920 × 1080 source plane.
// Choose the final composition here, before A travels: neither Q nor E adds
// another transform. Static recovery uses this same affine and the exact B02.
export function runnerSceneEndpoint(layout:RunnerSceneLayout) {
  const artTop=layout.artTop??64;
  const artBottom=layout.artBottom??(layout.mobile?layout.height*.57:layout.height-32);
  const sideGap=Math.max(35,Math.min(75,layout.width*.05));
  const artWidth=layout.mobile?layout.width:(layout.copyLeft??layout.width*.517)-sideGap-20;
  const artHeight=Math.max(80,artBottom-artTop);
  if(layout.scenePosition){
    const fittedScale=Math.min((artWidth-16)/780,artHeight/520);
    // Wide desktops can carry the full original picture height. Bound that
    // fill by the head's width on narrow desktop/tablet columns.
    const scale=layout.mobile?fittedScale:Math.min(artHeight/520,
      Math.max(fittedScale,Math.min(layout.height/1080,(artWidth-16)/520)));
    const offset=layout.scenePosition==='reference'?(layout.mobile?layout.width*.206:artWidth*.065):0;
    const headCenterX=(layout.mobile?layout.width:(layout.copyLeft??layout.width*.517))/2-offset;
    const x=headCenterX-530*scale;
    let y=Math.min(0,artTop-170*scale);
    if(!layout.mobile&&1080*scale>=layout.height)y=Math.max(layout.height-1080*scale,y);
    return {scale,x,y,artWidth,artTop,artBottom,headCenterX,
      anchorX:x+SOURCE_ANCHOR[0]*scale,anchorY:y+SOURCE_ANCHOR[1]*scale};
  }
  // Keep the published camera contract unchanged when no review is selected.
  const scale=Math.min((artWidth-32)/660,artHeight/690);
  const anchorX=artWidth/2+(SOURCE_ANCHOR[0]-475)*scale;
  const anchorY=artTop+(artHeight-650*scale)/2+(SOURCE_ANCHOR[1]-155)*scale;
  return {scale,x:anchorX-SOURCE_ANCHOR[0]*scale,y:anchorY-SOURCE_ANCHOR[1]*scale,
    artWidth,artTop,artBottom,headCenterX:anchorX+(530-SOURCE_ANCHOR[0])*scale,anchorX,anchorY};
}

export function runnerCameraTravel(seconds:number) {
  const t=Math.max(0,Math.min(MOVE_SECONDS,seconds)),r=RAMP_SECONDS;
  const distance=t<r?t*t/(2*r):t>MOVE_SECONDS-r
    ? MOVE_SECONDS-r-(MOVE_SECONDS-t)**2/(2*r):t-r/2;
  return distance/(MOVE_SECONDS-r);
}

export function runnerCameraPose(progress:number,layout:RunnerCameraLayout) {
  const frame=Math.max(0,Math.min(RUNNER_APPROACH_LAST_FRAME,Math.round(progress*RUNNER_APPROACH_LAST_FRAME)));
  // The approved original take stops before its authored late hand fade.
  // Its last 44 delivery frames repeat F255, so the inverse photographed
  // camera must hold that same frame instead of drifting toward old F299.
  const [scale,cx,cy]=data.delivery300[Math.min(frame,RUNNER_CAMERA_ARRIVAL_FRAME)];
  const [s0,cx0,cy0]=data.delivery300[0];
  // One wide photographed plane preserves the complete ponytail on narrow
  // displays. Compose the protected profile in the space above/beside copy.
  const cropX=0,sourceWidth=1920;
  const base=Math.max(layout.height/1080,layout.width/sourceWidth);
  const left=0,top=(layout.height-1080*base)/2;
  const native=layout.nativeScale/EMBED_SCALE;
  const ax=layout.nativeLeft-native*EMBED_X,ay=layout.nativeTop-native*EMBED_Y;
  const startScale=native*s0,startX=native*cx0+ax,startY=native*cy0+ay;
  const endpoint=runnerSceneEndpoint(layout);
  const endScale=endpoint.scale,endX=endpoint.anchorX,endY=endpoint.anchorY;
  const clock=runnerCameraTravel(frame/60);
  // Constant proportional enlargement feels steady as the face gets closer.
  // The anchor uses that same scale fraction, so its path stays straight.
  const desiredScale=clock===0?startScale:clock===1?endScale:
    Math.exp(Math.log(startScale)+(Math.log(endScale)-Math.log(startScale))*clock);
  const travel=Math.max(0,Math.min(1,(desiredScale-startScale)/(endScale-startScale)||clock));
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
