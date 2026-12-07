type BridgePose = {
  neutralScale:number;neutralX:number;neutralY:number;
  heroScale?:number;heroLeft?:number;heroTop?:number;
};
type BridgeLayout = {w:number;h:number;nativeScale:number;nativeLeft:number;nativeTop:number};
type Snapshot = {frame:number;nativeFrame:number;time:number;image:HTMLCanvasElement};
type Track = {
  video:HTMLVideoElement;reverse:boolean;target:number;gate:number;
  callback:number;epoch:number;started:boolean;failed:boolean;pending:boolean;
  presentedTime?:number;
  primeTime?:number;
  frames:Snapshot[];lastNativeFrame:number;listeners:Array<[string,EventListener]>;
};
export type OriginalRunnerBridgeResult = {
  status:'ready'|'holding'|'loading'|'unavailable';alpha:number;
  expectedFrame:number;presentedFrame:number|null;phaseError:number|null;
};
type BridgeReadiness = 'ready'|'loading'|'unavailable';

const BRIDGE_HANDOFF_FRAME=60,BRIDGE_END_FRAME=66,HERO_LAST_FRAME=299,HERO_FPS=60;
const MAX_DUE_LAG_FRAMES=8;

/** A short original-photography bridge on the same camera as original A.
 * Native videos retain1× speed. A's actually presented frame is authoritative:
 * a small ring prefers that exact pose, or a genuine already-due pose no more
 * than eight native frames behind. It never seeks a visible shot, promotes a
 * future pose or invents a wall-time catch-up clock. */
export function createOriginalRunnerBridge(canvas:HTMLCanvasElement,forward:HTMLVideoElement,reverse:HTMLVideoElement) {
  const ctx=canvas.getContext('2d',{alpha:false});
  let disposed=false,gate=-1,painted=false,width=0,height=0;
  const tracks:Track[]=[forward,reverse].map((video,index)=>({video,reverse:index===1,target:0,gate:-1,
    callback:0,epoch:0,started:false,failed:false,pending:false,frames:[],lastNativeFrame:-1,listeners:[]}));
  canvas.hidden=true;canvas.style.opacity='0';

  const pause=(track:Track)=>{if(!track.video.paused)track.video.pause();};
  const cancel=(track:Track)=>{if(track.callback)track.video.cancelVideoFrameCallback?.(track.callback);track.callback=0;};
  const clear=(track:Track)=>{for(const frame of track.frames)frame.image.width=frame.image.height=1;track.frames=[];};
  const trace=(track:Track)=>{
    const name=track.reverse?'originalBridgeReverse':'originalBridgeForward';
    canvas.dataset[name+'PrimeTarget']=String(track.target);
    canvas.dataset[name+'LastPresentedFrame']=track.presentedTime===undefined?'':String(Math.round(track.presentedTime*HERO_FPS));
    canvas.dataset[name+'CurrentTime']=track.video.currentTime.toFixed(6);
    canvas.dataset[name+'ReadyState']=String(track.video.readyState);
    canvas.dataset[name+'Seeking']=String(track.video.seeking);
  };
  const remember=(track:Track,time:number)=>{
    const video=track.video;
    if(disposed||video.readyState<2||video.seeking||!video.videoWidth||!video.videoHeight)return;
    const nativeFrame=Math.max(0,Math.min(HERO_LAST_FRAME,Math.round(time*HERO_FPS)));
    if(track.lastNativeFrame===nativeFrame&&track.frames.length)return;
    const image=track.frames.length>=8?track.frames.shift()!.image:document.createElement('canvas');
    if(image.width!==video.videoWidth||image.height!==video.videoHeight){image.width=video.videoWidth;image.height=video.videoHeight;}
    const buffer=image.getContext('2d',{alpha:false});
    if(!buffer)return;
    try{buffer.drawImage(video,0,0);}catch{return;}
    track.lastNativeFrame=nativeFrame;
    track.frames.push({frame:track.reverse?HERO_LAST_FRAME-nativeFrame:nativeFrame,nativeFrame,time,image});
  };
  const watch=(track:Track)=>{
    if(disposed||track.callback||typeof track.video.requestVideoFrameCallback!=='function')return;
    const epoch=track.epoch;
    track.callback=track.video.requestVideoFrameCallback((_,metadata)=>{
      if(disposed||epoch!==track.epoch)return;
      track.callback=0;track.presentedTime=metadata.mediaTime;
      remember(track,metadata.mediaTime);trace(track);watch(track);
    });
  };
  const captureCompletedSeek=(track:Track)=>{
    // Chromium may deliver the actual rVFC metadata while readyState is1 and
    // seeking is still true. Keep that metadata, then capture the decoded
    // picture at seeked, only if it is still that same confirmed source frame.
    if(track.presentedTime!==undefined&&!track.video.seeking&&track.video.readyState>=2
      &&Math.floor(track.video.currentTime*HERO_FPS+1e-5)===Math.round(track.presentedTime*HERO_FPS)){
      remember(track,track.presentedTime);
    }
  };
  const prime=(track:Track)=>{
    const video=track.video;
    if(disposed||track.gate<0||track.started||video.readyState<1||!Number.isFinite(video.duration)||video.duration<=0)return;
    const time=Math.min(track.primeTime??(track.target+.25)/HERO_FPS,video.duration-1/HERO_FPS);
    pause(track);watch(track);
    captureCompletedSeek(track);
    if(track.frames.some(item=>item.nativeFrame===track.target)&&!video.seeking
      &&Math.floor(video.currentTime*HERO_FPS+1e-5)===track.target){trace(track);return;}
    // Seeking is confined to this hidden, paused preparation phase.
    if(Math.abs(video.currentTime-time)>1/600){try{video.currentTime=time;}catch{track.failed=true;}}
    else if(typeof video.requestVideoFrameCallback!=='function')remember(track,video.currentTime);
    trace(track);
  };
  const play=(track:Track)=>{
    const video=track.video;
    if(disposed||track.pending||track.failed||video.error||video.seeking||video.readyState<2||!video.paused)return;
    const epoch=track.epoch;track.pending=true;watch(track);
    try{
      void video.play().then(()=>{if(epoch===track.epoch)track.pending=false;},error=>{
        if(epoch!==track.epoch)return;
        track.pending=false;
        if(!(error instanceof DOMException&&error.name==='AbortError'))track.failed=true;
      });
    }catch{track.pending=false;track.failed=true;}
  };
  for(const track of tracks){
    const video=track.video;
    video.defaultMuted=true;video.muted=true;video.playsInline=true;
    video.defaultPlaybackRate=video.playbackRate=1;video.loop=false;video.preload='auto';
    for(const name of ['loadedmetadata','loadeddata','seeked']){
      const listener:EventListener=()=>{
        if(name==='loadedmetadata')track.failed=false;
        if(name==='seeked'||name==='loadeddata')captureCompletedSeek(track);
        if(!track.started)prime(track);
        if(name==='seeked'&&typeof video.requestVideoFrameCallback!=='function')remember(track,video.currentTime);
        watch(track);
      };
      track.listeners.push([name,listener]);video.addEventListener(name,listener);
    }
    const fail:EventListener=()=>{track.failed=true;};
    track.listeners.push(['error',fail]);video.addEventListener('error',fail);
  }

  const prepare=(gateFrame:number)=>{
    if(disposed)return;
    const requestedGate=Math.max(0,Math.min(HERO_LAST_FRAME-BRIDGE_END_FRAME,Math.round(gateFrame)));
    // Rechecking the same pending gate cannot discard its only paused
    // compositor frame: there may be no second rVFC without another seek.
    if(gate===requestedGate&&tracks.every(track=>!track.started)){
      for(const track of tracks)prime(track);
      return;
    }
    gate=requestedGate;
    painted=false;canvas.hidden=true;canvas.style.opacity='0';
    for(const track of tracks){
      pause(track);cancel(track);clear(track);track.epoch++;track.pending=false;track.started=false;
      track.failed=Boolean(track.video.error);track.gate=gate;track.lastNativeFrame=-1;
      track.target=track.reverse?HERO_LAST_FRAME-(gate+BRIDGE_END_FRAME):gate;
      const quarter=(track.target+.25)/HERO_FPS;
      // A fresh helper can inherit a video already parked at this exact
      // target. A different in-frame seek requests its actual compositor
      // callback again; keep that chosen time stable across seeked events.
      track.primeTime=(track.target+(Math.abs(track.video.currentTime-quarter)<=1/600?.5:.25))/HERO_FPS;
      prime(track);
    }
    canvas.dataset.originalBridgeGate=String(gate);
  };
  // Read-only preparation state, not a playback clock or an autoplay request.
  const status=(isReverse=false):BridgeReadiness=>{
    const track=tracks[isReverse?1:0];
    if(disposed||!ctx||track.failed||track.video.error)return 'unavailable';
    return track.gate>=0&&!track.video.seeking&&track.video.readyState>=2
      &&track.frames.some(item=>item.nativeFrame===track.target)?'ready':'loading';
  };

  return {
    prepare,
    status,
    ready(isReverse=false){return status(isReverse)==='ready';},
    project(pose:BridgePose,startPose:BridgePose,layout:BridgeLayout,frame:number,isReverse:boolean,gateFrame:number,field:string):OriginalRunnerBridgeResult {
      const logical=Math.max(0,Math.min(HERO_LAST_FRAME,Math.round(frame)));
      const requestedGate=Math.max(0,Math.min(HERO_LAST_FRAME-BRIDGE_END_FRAME,Math.round(gateFrame)));
      if(gate!==requestedGate)prepare(requestedGate);
      // One photographic owner at a time: the two motion sources must never
      // double-expose different face or limb poses during the handoff.
      const alpha=logical<BRIDGE_HANDOFF_FRAME?1:0;
      const expected=gate+logical,track=tracks[isReverse?1:0],other=tracks[isReverse?0:1];
      pause(other);
      if(disposed||!ctx||layout.w<=0||layout.h<=0)return {status:'unavailable',alpha,expectedFrame:expected,presentedFrame:null,phaseError:null};
      const hiddenResult=(presented=track.frames.at(-1)):OriginalRunnerBridgeResult=>{
        canvas.hidden=true;canvas.style.opacity='0';canvas.dataset.originalBridgeStatus='ready';
        canvas.dataset.originalBridgeOwnership='original-a';canvas.dataset.originalBridgeAlpha='0';
        canvas.dataset.originalBridgeDirection=isReverse?'reverse':'forward';
        canvas.dataset.originalBridgeCameraFrame=String(logical);canvas.dataset.originalBridgeExpectedFrame=String(expected);
        canvas.dataset.originalBridgePresentedFrame=presented?String(presented.frame):'';
        canvas.dataset.originalBridgePhaseError=presented?String(presented.frame-expected):'';
        return {status:'ready',alpha:0,expectedFrame:expected,presentedFrame:presented?.frame??null,phaseError:presented?presented.frame-expected:null};
      };
      if(!isReverse&&logical>=BRIDGE_HANDOFF_FRAME){
        pause(track);
        return hiddenResult();
      }
      if(logical>BRIDGE_END_FRAME){
        // Keep the reverse decoder parked at original gate+66. reset() may
        // hide this canvas repeatedly without invalidating that prepared pose.
        pause(track);prime(track);
        return hiddenResult();
      }
      if(!track.started){
        prime(track);
        // An initial project can precede loadedmetadata. Do not disable the
        // later hidden seek or start playing an unrelated frame-zero pose.
        track.started=track.frames.some(item=>item.nativeFrame===track.target);
      }
      const selected=track.frames.find(item=>item.frame===expected)
        ??track.frames.filter(item=>{
          const due=isReverse?item.frame-expected:expected-item.frame;
          return due>=0&&due<=MAX_DUE_LAG_FRAMES;
        }).sort((a,b)=>Math.abs(a.frame-expected)-Math.abs(b.frame-expected))[0];
      const latest=track.frames.at(-1);
      // A decoder that is briefly ahead waits for A's actual source clock.
      // The snapshot ring keeps the exact visible pose available during that wait.
      if(latest&&(isReverse?latest.frame<expected-2:latest.frame>expected+2))pause(track);
      else if(track.started)play(track);
      // Reverse keeps six hidden native frames to warm and align its decoder
      // before frame59 becomes the first visible hero frame. Missing hidden
      // poses do not block the independently supported original A photograph.
      if(isReverse&&logical>=BRIDGE_HANDOFF_FRAME)return hiddenResult(selected??latest);
      if(!selected){
        const status=track.failed||track.video.error?'unavailable':painted?'holding':'loading';
        canvas.dataset.originalBridgeStatus=status;
        canvas.dataset.originalBridgeExpectedFrame=String(expected);
        canvas.dataset.originalBridgePresentedFrame=latest?String(latest.frame):'';
        canvas.dataset.originalBridgePhaseError=latest?String(latest.frame-expected):'';
        return {status,alpha,expectedFrame:expected,presentedFrame:latest?.frame??null,phaseError:latest?latest.frame-expected:null};
      }
      const relative=pose.neutralScale/startPose.neutralScale;
      const scale=pose.heroScale??relative*layout.nativeScale;
      const left=pose.heroLeft??pose.neutralX-relative*startPose.neutralX+relative*layout.nativeLeft;
      const top=pose.heroTop??pose.neutralY-relative*startPose.neutralY+relative*layout.nativeTop;
      const ratio=Math.max(1,Math.min(devicePixelRatio||1,2160/layout.w,3840/layout.h));
      const nextWidth=Math.round(layout.w*ratio),nextHeight=Math.round(layout.h*ratio);
      if(width!==nextWidth||height!==nextHeight){canvas.width=width=nextWidth;canvas.height=height=nextHeight;}
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);
      ctx.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.drawImage(selected.image,0,0);
      ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighten';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);ctx.globalCompositeOperation='source-over';
      painted=true;canvas.hidden=alpha===0;canvas.style.opacity=String(alpha);
      canvas.dataset.originalBridgeStatus='ready';canvas.dataset.originalBridgeDirection=isReverse?'reverse':'forward';
      canvas.dataset.originalBridgeOwnership='hero';
      canvas.dataset.originalBridgeCameraFrame=String(logical);canvas.dataset.originalBridgeExpectedFrame=String(expected);
      canvas.dataset.originalBridgePresentedFrame=String(selected.frame);canvas.dataset.originalBridgeNativeFrame=String(selected.nativeFrame);
      const phaseError=selected.frame-expected;
      canvas.dataset.originalBridgeNativeTime=selected.time.toFixed(6);canvas.dataset.originalBridgePhaseError=String(phaseError);
      canvas.dataset.originalBridgeLagFrames=String(isReverse?phaseError:-phaseError);
      canvas.dataset.originalBridgeProjection=[scale,left,top].map(value=>value.toFixed(8)).join(',');
      canvas.dataset.originalBridgeAlpha=alpha.toFixed(8);canvas.dataset.originalBridgePlaybackRate=String(track.video.playbackRate);
      return {status:'ready',alpha,expectedFrame:expected,presentedFrame:selected.frame,phaseError};
    },
    reset(){
      canvas.hidden=true;canvas.style.opacity='0';for(const track of tracks)pause(track);
      // Retain the preprimed reverse frame, gate and actual native snapshots.
    },
    dispose(){
      disposed=true;for(const track of tracks){pause(track);cancel(track);track.epoch++;clear(track);for(const [name,listener]of track.listeners)track.video.removeEventListener(name,listener);}
      canvas.hidden=true;canvas.width=canvas.height=1;
    },
  };
}
