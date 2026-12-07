import data from './runner-camera-data.json' with {type:'json'};
import {runnerCameraTravel,type runnerCameraPose} from './runner-camera';

type Affine=readonly number[];
type Pose=ReturnType<typeof runnerCameraPose>;
export type RunnerTopazSource={enabled:boolean;nativeWidth:number;nativeHeight:number;sourceToB:Affine;entryToHero?:Affine;gateFrames?:number[];assetBase:string;assetVersion:string;assetFiles?:Record<string,string>;cellWidth:number;cellHeight:number;field:number[]};
const multiply=(a:Affine,b:Affine)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const inverse=(a:Affine)=>{const d=a[0]*a[3]-a[1]*a[2];if(!Number.isFinite(d)||Math.abs(d)<1e-12)throw new Error('Invalid runner source registration');return[a[3]/d,-a[1]/d,-a[2]/d,a[0]/d,(a[2]*a[5]-a[3]*a[4])/d,(a[1]*a[4]-a[0]*a[5])/d];};

/** One full-body photographic plane, projected into a bounded viewport raster.
 * The existing desired camera is authoritative. D*C255^-1*M is equivalent to
 * the original parent P acting on C(t)*C255^-1*M, without a huge source canvas.
 * No reading mask, anatomy warp, independent animation clock or image hold. */
export function createRunnerTopazRenderer(canvas:HTMLCanvasElement,source:RunnerTopazSource,bToA:Affine){
  const ctx=canvas.getContext('2d',{alpha:false});
  const [scale,cx,cy]=data.delivery300[255],anchor=data.canonicalAnchor;
  const endpointCamera=[scale,0,0,scale,cx-scale*anchor[0],cy-scale*anchor[1]];
  const neutral=multiply(inverse(endpointCamera),multiply(bToA,source.sourceToB));
  let image:CanvasImageSource|undefined,endpoint:HTMLCanvasElement|undefined,disposed=false,field='rgb('+source.field.join(' ')+')';
  let width=0,height=0;
  const dimensions=(value:CanvasImageSource)=>value instanceof HTMLVideoElement?[value.videoWidth,value.videoHeight]:value instanceof HTMLCanvasElement?[value.width,value.height]:[0,0];
  return {
    use(value:CanvasImageSource|undefined){if(!disposed&&value)image=value;},
    endpoint(value:HTMLCanvasElement){if(!disposed)endpoint=value;},
    field(value:string){field=value;},
    project(pose:Pose,w:number,h:number,gain=1,entry?:{nativeScale:number;nativeLeft:number;nativeTop:number},endpointPose?:Pose){
      if(disposed||!ctx||!image||w<=0||h<=0)return false;
      let selected=image;
      if(selected instanceof HTMLVideoElement&&(selected.readyState<2||selected.error)){if(endpoint?.width&&endpoint.height)selected=endpoint;else return false;}
      const [sw,sh]=dimensions(selected);if(!sw||!sh)return false;
      // Native detail is retained up to a 2160px-wide viewport. The raster is
      // bounded by the device viewport rather than the 4K full-body plane.
      const ratio=Math.max(1,Math.min(devicePixelRatio||1,2160/w,3840/h));
      const rw=Math.round(w*ratio),rh=Math.round(h*ratio);
      if(rw!==width||rh!==height){canvas.width=width=rw;canvas.height=height=rh;}
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle=field;ctx.fillRect(0,0,width,height);
      const camera=(value:Pose)=>[value.neutralScale,0,0,value.neutralScale,value.neutralX-value.neutralScale*anchor[0],value.neutralY-value.neutralScale*anchor[1]];
      let transform=multiply(camera(pose),neutral);
      if(entry&&endpointPose&&source.entryToHero){
        const first=multiply([entry.nativeScale,0,0,entry.nativeScale,entry.nativeLeft,entry.nativeTop],source.entryToHero);
        const last=multiply(camera(endpointPose),neutral);
        const initialScale=Math.hypot(first[0],first[1]),finalScale=Math.hypot(last[0],last[1]);
        const clock=runnerCameraTravel(pose.frame/60);
        const scale=clock===0?initialScale:clock===1?finalScale:Math.exp(Math.log(initialScale)+(Math.log(finalScale)-Math.log(initialScale))*clock);
        const travel=initialScale===finalScale?clock:Math.max(0,Math.min(1,(scale-initialScale)/(finalScale-initialScale)));
        // One source anchor follows a straight line. This adapts only the
        // measured new-source entry size; the final approved B02 plane is exact.
        const ax=source.nativeWidth*430/834,ay=source.nativeHeight*180/1112;
        const firstX=first[0]*ax+first[2]*ay+first[4],firstY=first[1]*ax+first[3]*ay+first[5];
        const lastX=last[0]*ax+last[2]*ay+last[4],lastY=last[1]*ax+last[3]*ay+last[5];
        const startAngle=Math.atan2(first[1],first[0]),endAngle=Math.atan2(last[1],last[0]);
        const angle=startAngle+(endAngle-startAngle)*travel,a=Math.cos(angle)*scale,b=Math.sin(angle)*scale;
        const x=firstX+(lastX-firstX)*travel,y=firstY+(lastY-firstY)*travel;
        transform=[a,b,-b,a,x-a*ax+b*ay,y-b*ax-a*ay];
      }
      ctx.setTransform(transform[0]*ratio,transform[1]*ratio,transform[2]*ratio,transform[3]*ratio,transform[4]*ratio,transform[5]*ratio);
      ctx.globalAlpha=Math.max(0,Math.min(1,gain));ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      try{ctx.drawImage(selected,0,0,sw,sh,0,0,source.nativeWidth,source.nativeHeight);}catch{return false;}
      ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);
      // Match only deep near-black scene levels to the canonical field. The
      // owner photograph keeps its geometry and hair; no alpha trim or mask.
      ctx.globalCompositeOperation='lighten';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);ctx.globalCompositeOperation='source-over';
      canvas.dataset.topazCameraFrame=String(pose.frame);canvas.dataset.topazSource=selected instanceof HTMLVideoElement?'video':selected===endpoint?'actual-held-frame':'frames';
      canvas.dataset.topazProjection=transform.map(v=>v.toFixed(8)).join(',');
      for(const [trace,key] of [['topazFocusSource','focusSource'],['topazFocusGate','focusGate'],['topazFocusOffset','focusOffset'],['topazFocusFrame','focusFrame']]){
        if(selected instanceof HTMLCanvasElement&&selected.dataset[key]!==undefined)canvas.dataset[trace]=selected.dataset[key];
        else delete canvas.dataset[trace];
      }
      return true;
    },
    dispose(){disposed=true;image=undefined;endpoint=undefined;canvas.width=canvas.height=1;}
  };
}
