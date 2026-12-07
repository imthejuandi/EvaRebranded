import data from './runner-camera-data.json' with {type:'json'};
import support from './runner-original-support.json' with {type:'json'};
import type {RunnerCameraLayout} from './runner-camera';

export const RUNNER_ORIGINAL_CAMERA_ARRIVAL_FRAME = 255;
export const RUNNER_ORIGINAL_HERO_BRIDGE_FRAME = support.heroBridgeUntilFrame;
const LAST_FRAME = 299;
const SECONDS = RUNNER_ORIGINAL_CAMERA_ARRIVAL_FRAME / 60;
const RAMP_SECONDS = .35;
const DEGREE = 8;
const SOURCE_ANCHOR = data.canonicalAnchor;
const G = .960297372263512;
const EMBED_SCALE = (608 / 720) * G;
const EMBED_X = 577.2 * G + 39.11564669;
const EMBED_Y = 66 * G + 21.95357208;
const cache = new Map<string,Prepared>();

type SceneLayout = Pick<RunnerCameraLayout,'width'|'height'|'mobile'|'copyLeft'|'artTop'|'artBottom'|'scenePosition'>;
type Prepared = ReturnType<typeof prepare>;

/** Full-bleed original photograph; its lower authored edge is beyond the screen.
 * Face/nose protection takes priority over fitting the complete 16:9 rectangle.
 * The same endpoint is used by Q, E and the static original B02 portrait. */
export function runnerOriginalSceneEndpoint(layout:SceneLayout) {
  const width=Math.max(1,layout.width),height=Math.max(1,layout.height);
  const artWidth=layout.mobile?width:(layout.copyLeft??width*.517);
  // A wide, short viewport can expose the original photograph's authored
  // left shoulder edge even when its bottom is covered. Keep that edge at
  // least four pixels outside the art viewport before applying nose protection.
  const scale=Math.max((height+24)/1080,(artWidth/2+4)/530);
  const x=Math.min(artWidth/2-530*scale,artWidth-20-790*scale);
  const y=-12;
  return {scale,x,y,artWidth,artTop:0,artBottom:height+12,headCenterX:x+530*scale,
    anchorX:x+SOURCE_ANCHOR[0]*scale,anchorY:y+SOURCE_ANCHOR[1]*scale};
}

/** Integrating a smoothstep velocity gives C2 pickup/arrival with 350 ms ramps. */
function travel(frame:number) {
  const time=Math.max(0,Math.min(SECONDS,frame/60));
  let distance:number;
  if(time<RAMP_SECONDS){const u=time/RAMP_SECONDS;distance=RAMP_SECONDS*(u*u*u-.5*u*u*u*u);}
  else if(time>SECONDS-RAMP_SECONDS){const u=(SECONDS-time)/RAMP_SECONDS;distance=SECONDS-RAMP_SECONDS-RAMP_SECONDS*(u*u*u-.5*u*u*u*u);}
  else distance=time-RAMP_SECONDS/2;
  return distance/(SECONDS-RAMP_SECONDS);
}

function basis(t:number) {
  const weights:number[]=[];
  let coefficient=1;
  for(let i=0;i<=DEGREE;i++){
    if(i)coefficient=coefficient*(DEGREE-i+1)/i;
    weights.push(coefficient*t**i*(1-t)**(DEGREE-i));
  }
  return weights;
}
const value=(weights:number[],points:number[])=>weights.reduce((sum,w,i)=>sum+w*points[i],0);

function prepare(layout:RunnerCameraLayout) {
  const endpoint=runnerOriginalSceneEndpoint(layout);
  const [photoStart,cx0,cy0]=data.delivery300[0];
  const native=layout.nativeScale/EMBED_SCALE;
  const startScale=native*photoStart;
  const startX=native*cx0+layout.nativeLeft-native*EMBED_X;
  const startY=native*cy0+layout.nativeTop-native*EMBED_Y;
  const endScale=endpoint.scale,endX=endpoint.anchorX,endY=endpoint.anchorY;
  const difference=endScale-startScale;
  const bX=Math.abs(difference)>1e-12?(endX-startX)/difference:0;
  const bY=Math.abs(difference)>1e-12?(endY-startY)/difference:0;
  const aX=startX-bX*startScale,aY=startY-bY*startScale;
  const points=Array.from({length:DEGREE+1},(_,i)=>startScale+difference*i/DEGREE);
  const floors=data.delivery300.map(([photo,cx,cy],frame)=>{
    let floor=startScale;
    if(frame>=support.bottomContactFromFrame){
      const row=support.effectiveBottomRows[frame]-support.sourceMarginPX;
      const coefficient=bY+(row-cy)/photo;
      if(coefficient>1e-12)floor=Math.max(floor,(layout.height+support.viewportMarginPX-aY)/coefficient);
    }
    if(frame>=support.leftContactFromFrame){
      const coefficient=bX-cx/photo;
      if(coefficient< -1e-12)floor=Math.max(floor,(-support.viewportMarginPX-aX)/coefficient);
    }
    return floor;
  });
  let feasible=difference>1e-9;
  if(feasible){
    // Raise only the global monotonic Bezier controls, never a frame-local pose.
    // Each correction preserves all previous lower support constraints. The
    // resulting degree-eight curve is C2 and has no contact-frame snap.
    for(let frame=RUNNER_ORIGINAL_HERO_BRIDGE_FRAME;frame<RUNNER_ORIGINAL_CAMERA_ARRIVAL_FRAME;frame++){
      const weights=basis(travel(frame));
      let missing=floors[frame]-value(weights,points);
      if(missing<=1e-10)continue;
      const capacity=weights.reduce((sum,w,i)=>i>0&&i<DEGREE?sum+w*(endScale-points[i]):sum,0);
      if(capacity<missing-1e-8){feasible=false;break;}
      for(let pass=0;pass<=DEGREE&&missing>1e-10;pass++){
        let norm=0;
        for(let i=1;i<DEGREE;i++)if(endScale-points[i]>1e-12)norm+=weights[i]*weights[i];
        if(norm<1e-24){feasible=false;break;}
        for(let i=1;i<DEGREE;i++)if(endScale-points[i]>1e-12)points[i]=Math.min(endScale,points[i]+missing*weights[i]/norm);
        for(let i=1;i<DEGREE;i++)points[i]=Math.max(points[i],points[i-1]);
        missing=floors[frame]-value(weights,points);
      }
    }
  }
  const scales=data.delivery300.map((_,frame)=>frame>=RUNNER_ORIGINAL_CAMERA_ARRIVAL_FRAME?endScale:value(basis(travel(frame)),points));
  if(feasible)feasible=scales.every((s,f)=>f<RUNNER_ORIGINAL_HERO_BRIDGE_FRAME||s>=floors[f]-1e-7);
  return {endpoint,startScale,startX,startY,endScale,endX,endY,difference,points,scales,floors,feasible};
}

function prepared(layout:RunnerCameraLayout) {
  const key=[layout.width,layout.height,layout.mobile,layout.nativeScale,layout.nativeLeft,layout.nativeTop,layout.copyLeft].join(':');
  let result=cache.get(key);
  if(!result){result=prepare(layout);cache.set(key,result);if(cache.size>12)cache.delete(cache.keys().next().value!);}
  return result;
}

/** One source clock, one straight camera and one actual original photograph.
 * IMPORTANT: the genuine full-body hero must own heroBridgeRequired frames.
 * A cropped original A frame must not be displayed before nativeSupported. */
export function runnerOriginalCameraPose(progress:number,layout:RunnerCameraLayout) {
  const frame=Math.max(0,Math.min(LAST_FRAME,Math.round(progress*LAST_FRAME)));
  const p=prepared(layout);
  const neutralScale=p.scales[frame];
  const fraction=Math.abs(p.difference)>1e-12?(neutralScale-p.startScale)/p.difference:travel(frame);
  const neutralX=p.startX+(p.endX-p.startX)*fraction;
  const neutralY=p.startY+(p.endY-p.startY)*fraction;
  // Unlike the previous stop255 derivative, the actual original continues to
  // A299. Cancel that actual frame's photographed camera, including its tail.
  const [photo,cx,cy]=data.delivery300[frame];
  const rawScale=neutralScale/photo,x=neutralX-rawScale*cx,y=neutralY-rawScale*cy;
  const base=Math.max(layout.height/1080,layout.width/1920);
  const left=0,top=(layout.height-1080*base)/2;
  const relative=neutralScale/p.startScale;
  const nativeSupported=frame>=RUNNER_ORIGINAL_HERO_BRIDGE_FRAME&&p.feasible&&neutralScale>=p.floors[frame]-1e-7;
  return {frame,travel:fraction,scale:rawScale/base,shiftX:x-left,shiftY:y-top,
    rawScale,x,y,base,left,top,width:1920*base,height:1080*base,
    neutralScale,neutralX,neutralY,sourceWidth:1920,cropX:0,
    nativeSupported,heroBridgeRequired:!nativeSupported,heroBridgeUntilFrame:RUNNER_ORIGINAL_HERO_BRIDGE_FRAME,
    // D(frame) * inverse(D0) * native hero placement. The source video itself
    // keeps playing; no frozen photo, generated extension or independent path.
    heroScale:relative*layout.nativeScale,
    heroLeft:neutralX-relative*p.startX+relative*layout.nativeLeft,
    heroTop:neutralY-relative*p.startY+relative*layout.nativeTop,
    supportBottom:y+rawScale*(support.effectiveBottomRows[frame]-support.sourceMarginPX),
    supportLeft:x,supportCurveFeasible:p.feasible};
}

export function runnerOriginalCameraDiagnostics(layout:RunnerCameraLayout) {
  const p=prepared(layout);
  return {sourceSHA256:support.sourceSHA256,arrivalFrame:RUNNER_ORIGINAL_CAMERA_ARRIVAL_FRAME,
    actualSourceLastFrame:LAST_FRAME,heroBridgeUntilFrame:RUNNER_ORIGINAL_HERO_BRIDGE_FRAME,
    degree:DEGREE,rampSeconds:RAMP_SECONDS,curve:p.points,feasible:p.feasible,
    samples:data.delivery300.map((_,frame)=>runnerOriginalCameraPose(frame/LAST_FRAME,layout))};
}
