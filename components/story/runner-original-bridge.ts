import sourceManifest from './runner-original-source.json' with {type:'json'};

type BridgePose = {
  neutralScale:number;neutralX:number;neutralY:number;
  heroScale?:number;heroLeft?:number;heroTop?:number;
};
type BridgeLayout = {w:number;h:number;nativeScale:number;nativeLeft:number;nativeTop:number};
type BridgeImage = ImageBitmap | HTMLImageElement;
type AtlasGeometry = {
  frameCount:number;handoffFrame:number;framesPerSheet:number;columns:number;
  cellWidth:number;cellHeight:number;heroFrameCount:number;
  fadeStartFrame?:number;fadeEndFrame?:number;
  decodedSheetCount?:number;
};
type PackedVideoGeometry = {
  width:number;height:number;pictureWidth:number;stampLeft?:number;gateFrame:number;
  heroLeft?:number;heroWidth?:number;heroHeight?:number;
  composited?:boolean;kind?:string;pictureTop?:number;pictureHeight?:number;logicalHeight?:number;
};
export type OriginalRunnerBridgeOptions = {
  assetBase?:string;assetVersion?:string;assetFiles?:Record<string,string>;
  heroBridge?:Partial<AtlasGeometry>;
  packedVideo?:PackedVideoGeometry|null;
};
export type OriginalRunnerBridgeResult = {
  status:'ready'|'holding'|'loading'|'unavailable';alpha:number;
  expectedFrame:number;presentedFrame:number|null;phaseError:number|null;
};
type BridgeReadiness = 'ready'|'loading'|'unavailable';
type Sheet = {
  index:number;url:string;controller:AbortController;blob?:Blob;image?:BridgeImage;
  state:'loading'|'compressed'|'decoding'|'ready'|'failed';error?:string;
  fetchStartedAt:number;blobReadyAt?:number;decodeStartedAt?:number;decodeEndedAt?:number;
};

const DEFAULT_ATLAS:AtlasGeometry = {
  frameCount:60,handoffFrame:60,framesPerSheet:12,columns:4,
  cellWidth:864,cellHeight:1080,heroFrameCount:300,decodedSheetCount:2,
};
const MAX_DECODED_BYTES=89579520;
const imageWidth=(image:BridgeImage)=>'naturalWidth' in image?image.naturalWidth:image.width;
const imageHeight=(image:BridgeImage)=>'naturalHeight' in image?image.naturalHeight:image.height;
const releaseImage=(image:BridgeImage)=>{
  if('close' in image)image.close();
  else image.src='';
};
const decodeOriginalFrameBarcode=(pixels:Uint8ClampedArray):{frame:number}|{error:string}=>{
  let frame=0;
  for(let bit=0;bit<9;bit++){
    const a=bit*8,b=a+4;
    const first=(pixels[a]*54+pixels[a+1]*183+pixels[a+2]*19)/256;
    const second=(pixels[b]*54+pixels[b+1]*183+pixels[b+2]*19)/256;
    if(pixels[a+3]<250||pixels[b+3]<250||Math.abs(first-second)<96||Math.min(first,second)>96||Math.max(first,second)<160)
      return{error:`Packed primary barcode bit${bit} has invalid complement contrast`};
    if(first>second)frame|=1<<bit;
  }
  return frame>=0&&frame<=299?{frame}:{error:'Packed primary barcode is outside the original300-frame source'};
};

/** The source film already contains the registered hero, focus and reveal.
 * Its existing primary rVFC packet is the only motion clock. Tiny pixel reads
 * prove entry and terminal surfaces, never the moving presentation stream. */
function createNativeCompositeRunnerBridge(
  canvas:HTMLCanvasElement,forward:HTMLVideoElement|undefined,reverse:HTMLVideoElement|undefined,
  options:OriginalRunnerBridgeOptions,
){
  const packed=options.packedVideo!,stampLeft=packed.stampLeft??0;
  const pictureTop=packed.pictureTop??0,pictureHeight=packed.pictureHeight??packed.logicalHeight??1080;
  const ownerConfigured=Boolean((sourceManifest as typeof sourceManifest&{ownerNativeZoom?:boolean}).ownerNativeZoom);
  const configuredGates=ownerConfigured?sourceManifest.gateFrames:[16];
  const validGate=(gate:number)=>Number.isInteger(gate)&&gate>=0&&gate<300&&configuredGates.includes(gate);
  const geometryValid=packed.width===2016&&packed.height===1280&&packed.pictureWidth===1920
    &&pictureTop===130&&pictureHeight===1080&&stampLeft===1984&&validGate(packed.gateFrame);
  const probe=document.createElement('canvas');probe.width=2;probe.height=9;
  const context=probe.getContext('2d',{alpha:false,willReadFrequently:true});
  type Receipt={source:string;epoch:number;frame:number;presentation:number|null;started:boolean;
    packetAt:number;wasPaused:boolean;resumedAt:number|null;rejected:number|null};
  const admissions=new Map<boolean,Receipt>(),epochs=[0,0];
  let disposed=false,preparedGate=-1,endpointSerial=0,admissionReads=0,activeDirection:boolean|null=null;
  let receipt:{reverse:boolean;source:string;epoch:number;frame:number;presentation:number|null;provenance:string}|null=null;
  const videoFor=(reversing:boolean)=>reversing?reverse:forward;
  const sourceOf=(video:HTMLVideoElement)=>String(video.currentSrc??'')+'\n'+String(video.src??'');
  const invalidatePresentation=(reversing=false)=>{
    ++epochs[reversing?1:0];admissions.delete(reversing);
    if(receipt?.reverse===reversing)receipt=null;
  };
  const status=(reversing=false):BridgeReadiness=>{
    if(disposed||!geometryValid||!context||preparedGate>=0&&!validGate(preparedGate))return'unavailable';
    if(preparedGate<0)return'loading';
    const video=videoFor(reversing);
    if(!video)return'loading';
    if(video.error){invalidatePresentation(reversing);return'unavailable';}
    if(video.seeking||video.readyState<2){invalidatePresentation(reversing);return'loading';}
    if(video.videoWidth!==packed.width||video.videoHeight!==packed.height){invalidatePresentation(reversing);return'unavailable';}
    const admitted=admissions.get(reversing);
    if(admitted&&admitted.source!==sourceOf(video))invalidatePresentation(reversing);
    return'ready';
  };
  const pixelFrame=(reversing:boolean):number|null=>{
    if(status(reversing)!=='ready')return null;
    try{
      context!.setTransform(1,0,0,1,0,0);context!.globalCompositeOperation='copy';context!.imageSmoothingEnabled=false;
      context!.drawImage(videoFor(reversing)!,stampLeft,0,32,144,0,0,2,9);
      const decoded=decodeOriginalFrameBarcode(context!.getImageData(0,0,2,9).data);
      return'frame'in decoded?decoded.frame:null;
    }catch{return null;}
  };
  const admit=(reversing:boolean)=>{
    const frame=pixelFrame(reversing),valid=frame!==null&&(reversing||frame===0);
    canvas.dataset.originalBridgeAdmissionReads=String(++admissionReads);
    canvas.dataset.originalBridgeAdmissionReady=String(valid);canvas.dataset.originalBridgeAdmissionFrame=frame===null?'':String(frame);
    canvas.dataset.originalBridgeAdmissionDirection=reversing?'reverse':'forward';
    if(valid){
      const video=videoFor(reversing)!;
      admissions.set(reversing,{source:sourceOf(video),epoch:epochs[reversing?1:0],frame,presentation:null,started:false,
        packetAt:performance.now(),wasPaused:video.paused,resumedAt:null,rejected:null});
    }else invalidatePresentation(reversing);
    return valid;
  };
  const fail=(reason:string)=>{
    receipt=null;canvas.dataset.originalBridgeError=reason;canvas.dataset.originalBridgeSourceFrame='';
    canvas.dataset.originalBridgeSourceProvenance='unavailable';return null;
  };
  const presentedFrame=(reversing=false,presentationSerial?:number,sourceFrameHint?:number,presentationAt?:number):number|null=>{
    if(status(reversing)!=='ready')return fail('Native composite primary decoder is not ready');
    if(activeDirection!==null&&activeDirection!==reversing)invalidatePresentation(reversing);
    activeDirection=reversing;
    let admitted=admissions.get(reversing);
    // Reverse has no separate cut-ready poll. Prove its decoder once after
    // its source/seek/direction epoch changes, then retain native provenance.
    if(!admitted&&reversing){if(!admit(true))return fail('Native reverse admission pixels are invalid');admitted=admissions.get(true);}
    if(!admitted)return fail('Native composite requires actual frame-zero admission');
    const video=videoFor(reversing)!,source=sourceOf(video),epoch=epochs[reversing?1:0];
    if(admitted.source!==source||admitted.epoch!==epoch)return fail('Native presentation admission belongs to a different source epoch');
    let frame=admitted.frame,presentation:number|null=null,provenance='pixel-admission';
    const now=performance.now();
    // currentTime is exclusively a starvation guard. It never supplies a
    // camera frame, advances a presentation, or substitutes for primary rVFC.
    const mediaAhead=(sourceFrame:number)=>{
      try{return video.currentTime-(reversing?299-sourceFrame:sourceFrame)/60>2/60+.001;}catch{return false;}
    };
    if(presentationSerial!==undefined||sourceFrameHint!==undefined){
      if(typeof presentationSerial!=='number'||!Number.isSafeInteger(presentationSerial)||presentationSerial<0
        ||typeof sourceFrameHint!=='number'||!Number.isInteger(sourceFrameHint)||sourceFrameHint<0||sourceFrameHint>299)
        return fail('Native presentation packet is invalid');
      presentation=presentationSerial;frame=sourceFrameHint;provenance='native-presentation';
      if(admitted.presentation!==null&&(presentation<admitted.presentation||presentation===admitted.presentation&&frame!==admitted.frame))
        return fail('Native presentation packet is stale or inconsistent');
      const fresh=presentation!==admitted.presentation;
      if(fresh){
        admitted.packetAt=typeof presentationAt==='number'&&Number.isFinite(presentationAt)&&presentationAt>=0&&presentationAt<=now+1?presentationAt:now;
        admitted.rejected=null;admitted.resumedAt=null;
      }else if(admitted.rejected===presentation)return fail('Native presentation packet was rejected for starvation');
      admitted.presentation=presentation;admitted.frame=frame;admitted.started=true;
      if(admitted.wasPaused&&!video.paused)admitted.resumedAt=now;
      admitted.wasPaused=video.paused;
      const resumeGrace=admitted.resumedAt!==null&&now-admitted.resumedAt<400;
      if(!video.paused&&!resumeGrace&&now-admitted.packetAt>=400&&mediaAhead(frame)){
        admitted.rejected=presentation;return fail('Native primary presentation packet stopped while its decoder advanced');
      }
    }else if(admitted.started)return fail('Native presentation packet is missing after motion began');
    else if(admitted.rejected===-1||mediaAhead(frame)){
      admitted.rejected=-1;return fail('Native decoder advanced beyond pixel admission without a primary presentation packet');
    }
    receipt={reverse:reversing,source,epoch,frame,presentation,provenance};
    Object.assign(canvas.dataset,{
      originalBridgeSourceFrame:String(frame),originalBridgeSourceProvenance:provenance,
      originalBridgePresentationSerial:presentation===null?'':String(presentation),originalBridgeStampValid:'not-sampled',
      originalBridgePrimaryDirection:reversing?'reverse':'forward',originalBridgePrimaryNativeFrame:String(reversing?299-frame:frame),
      originalBridgeSourceEpoch:String(epoch),originalBridgeError:'',
    });
    return frame;
  };
  const endpointFrame=(reversing=false):number|null=>{
    const frame=pixelFrame(reversing);
    Object.assign(canvas.dataset,{
      originalBridgeEndpointProbeSerial:String(++endpointSerial),originalBridgeEndpointProbeDirection:reversing?'reverse':'forward',
      originalBridgeEndpointProbeFrame:frame===null?'':String(frame),originalBridgeEndpointProbeValid:String(frame!==null),
      originalBridgeEndpointProbeError:frame===null?'Native endpoint barcode is unavailable or invalid':'',
    });
    return frame;
  };
  const hide=()=>{canvas.hidden=true;canvas.style.opacity='0';canvas.dataset.originalBridgeAlpha='0';};
  hide();Object.assign(canvas.dataset,{
    originalBridgeClock:'primary-a',originalBridgeSource:'native-precomposed',originalBridgeOwnership:'none',
    originalBridgePackedWidth:String(packed.width),originalBridgePackedHeight:String(packed.height),
    originalBridgePackedStampLeft:String(stampLeft),originalBridgePackedGuardWidth:String(stampLeft-packed.pictureWidth),
    originalBridgePackedSnapshotBytes:'0',originalBridgePackedProbeBytes:'72',originalBridgeDecodedBytes:'0',
    originalBridgeDecodedSheets:'',originalBridgeStripCopies:'0',originalBridgeSampleReads:'0',originalBridgeProjectionDraws:'0',
    originalBridgeSnapshotKind:'native-precomposed',originalBridgeSnapshotSerial:'',originalBridgePaintedSnapshotSerial:'',
    originalBridgeStampValid:'not-sampled',originalBridgeSourceProvenance:'unavailable',
  });
  return{
    mode:'native-composite' as const,status,presentedFrame,endpointFrame,invalidatePresentation,
    prepare(gate:number){preparedGate=Math.round(gate);invalidatePresentation(false);invalidatePresentation(true);activeDirection=null;hide();},
    ready(reversing=false){return admit(reversing);},
    project(_pose:BridgePose,_start:BridgePose,_layout:BridgeLayout,frame:number,reversing:boolean,gate:number,_field:string):OriginalRunnerBridgeResult{
      hide();const logical=Math.round(frame),readiness=status(reversing);
      const matching=receipt&&receipt.reverse===reversing&&receipt.frame===logical&&receipt.epoch===epochs[reversing?1:0]
        &&receipt.source===sourceOf(videoFor(reversing)!);
      const state=!validGate(Math.round(gate))?'unavailable':readiness!=='ready'?readiness:matching?'ready':'loading';
      Object.assign(canvas.dataset,{
        originalBridgeStatus:state,originalBridgeOwnership:state==='ready'?'original-a':'none',
        originalBridgeCameraFrame:String(logical),originalBridgeLogicalFrame:String(logical),originalBridgeExpectedFrame:String(logical),
        originalBridgePresentedFrame:state==='ready'?String(logical):'',originalBridgePhaseError:state==='ready'?'0':'',
        originalBridgeDirection:reversing?'reverse':'forward',originalBridgePlaybackRate:'1',
      });
      return{status:state,alpha:0,expectedFrame:logical,presentedFrame:state==='ready'?logical:null,phaseError:state==='ready'?0:null};
    },
    reset(){hide();receipt=null;canvas.dataset.originalBridgeOwnership='none';},
    dispose(){disposed=true;invalidatePresentation(false);invalidatePresentation(true);hide();probe.width=probe.height=1;canvas.width=canvas.height=1;},
  };
}

/** A and H are regions of one primary video frame. Visible H and its barcode
 * are captured in ONE immutable strip; hidden H needs only the tiny barcode.
 * Primary presentation tokens deduplicate already-proved pixels but cannot
 * supply a frame value. There are no media subscriptions, timers, seeks,
 * play calls, image fetches or bitmap decodes in this mode. */
function createPackedOriginalRunnerBridge(
  canvas:HTMLCanvasElement,
  forward:HTMLVideoElement|undefined,
  reverse:HTMLVideoElement|undefined,
  options:OriginalRunnerBridgeOptions,
) {
  const packed=options.packedVideo! as PackedVideoGeometry&{heroLeft:number;heroWidth:number;heroHeight:number};
  const stampLeft=packed.stampLeft??packed.pictureWidth;
  const fade={handoffFrame:78,fadeStartFrame:66,fadeEndFrame:78,...options.heroBridge};
  const fadeStart=fade.fadeStartFrame??fade.handoffFrame,fadeEnd=fade.fadeEndFrame??fade.handoffFrame;
  const geometryValid=[packed.width,packed.height,packed.pictureWidth,stampLeft,packed.heroLeft,packed.heroWidth,packed.heroHeight]
    .every(value=>Number.isInteger(value)&&value>0)&&Number.isInteger(packed.gateFrame)&&packed.gateFrame>=0&&packed.gateFrame<300
    &&packed.pictureWidth===1920&&packed.heroWidth===864&&packed.heroHeight===1080
    &&stampLeft-packed.pictureWidth>=64&&packed.heroLeft-stampLeft===32&&packed.width===packed.heroLeft+packed.heroWidth
    &&packed.height===packed.heroHeight&&Number.isInteger(fadeStart)&&Number.isInteger(fadeEnd)
    &&fadeStart>=0&&fadeEnd>0&&fadeEnd>=fadeStart&&fadeEnd<=78;
  const ctx=canvas.getContext('2d',{alpha:false});
  const strip=document.createElement('canvas'),probe=document.createElement('canvas');
  strip.width=geometryValid?packed.width-stampLeft:1;strip.height=geometryValid?packed.heroHeight:1;
  probe.width=2;probe.height=9;
  const stripContext=strip.getContext('2d',{alpha:false});
  const probeContext=probe.getContext('2d',{alpha:false,willReadFrequently:true});
  let disposed=false,preparedGate=-1,serial=0,endpointSerial=0,width=0,height=0;
  let snapshot:{frame:number;reverse:boolean;serial:number;video:HTMLVideoElement;hero:boolean}|null=null;
  let sampleCache:{presentation:number;reverse:boolean;video:HTMLVideoElement;source:string;gate:number;snapshotSerial:number}|null=null;
  let projectionKey:string|null=null,heroStripFrame:number|null=null;
  let sampleReads=0,stripCopies=0,cacheHits=0,projectionDraws=0,projectionSkips=0;
  let lastSampleError='',lastPaintedFrame:number|null=null;
  const alphaAt=(logical:number)=>{
    if(fadeEnd===fadeStart)return logical<fadeEnd?1:0;
    const t=Math.max(0,Math.min(1,(logical-fadeStart)/(fadeEnd-fadeStart)));
    return 1-t*t*(3-2*t);
  };
  const heroFrame=(logical:number)=>(packed.gateFrame+logical)%300;
  const videoFor=(isReverse:boolean)=>isReverse?reverse:forward;
  canvas.hidden=true;canvas.style.opacity='0';
  Object.assign(canvas.dataset,{
    originalBridgeClock:'primary-a',originalBridgeSource:'packed-video',originalBridgeOwnership:'none',originalBridgeAlpha:'0',
    originalBridgeHandoffFrame:String(fadeEnd),originalBridgeFadeStartFrame:String(fadeStart),originalBridgeFadeEndFrame:String(fadeEnd),
    originalBridgeGate:String(packed.gateFrame),originalBridgePackedWidth:String(packed.width),originalBridgePackedHeight:String(packed.height),
    originalBridgePackedHeroLeft:String(packed.heroLeft),originalBridgePackedHeroWidth:String(packed.heroWidth),
    originalBridgePackedStampLeft:String(stampLeft),originalBridgePackedGuardWidth:String(stampLeft-packed.pictureWidth),
    originalBridgePackedSnapshotBytes:String(strip.width*strip.height*4),originalBridgePackedProbeBytes:'72',
    originalBridgeDecodedSheets:'',originalBridgeDecodedBytes:'0',originalBridgeDesiredSheets:'',
    originalBridgeSampleReads:'0',originalBridgeStripCopies:'0',originalBridgeSampleCacheHits:'0',
    originalBridgeProjectionDraws:'0',originalBridgeProjectionSkips:'0',
  });
  const status=(isReverse=false):BridgeReadiness=>{
    if(disposed||!geometryValid||!ctx||!stripContext||!probeContext||preparedGate>=0&&preparedGate!==packed.gateFrame)return 'unavailable';
    if(preparedGate<0)return 'loading';
    const video=videoFor(isReverse);
    if(!video)return 'loading';
    if(video.error)return 'unavailable';
    if(video.seeking||video.readyState<2||video.videoWidth===0||video.videoHeight===0)return 'loading';
    return video.videoWidth===packed.width&&video.videoHeight===packed.height?'ready':'unavailable';
  };
  const sampleFailure=(reason:string)=>{
    snapshot=null;sampleCache=null;projectionKey=null;lastSampleError=reason;
    canvas.dataset.originalBridgeStampValid='false';canvas.dataset.originalBridgeSourceFrame='';
    canvas.dataset.originalBridgeSnapshotFrame='';canvas.dataset.originalBridgeError=reason;
    return null;
  };
  const readProbe=()=>{
    canvas.dataset.originalBridgeSampleReads=String(++sampleReads);
    return decodeOriginalFrameBarcode(probeContext!.getImageData(0,0,2,9).data);
  };
  const presentedFrame=(isReverse=false,presentationSerial?:number,sourceFrameHint?:number,_presentationAt?:number):number|null=>{
    if(status(isReverse)!=='ready')return sampleFailure('Packed primary decoder is not ready at the declared dimensions');
    const video=videoFor(isReverse)!;
    const presentation=typeof presentationSerial==='number'&&Number.isSafeInteger(presentationSerial)&&presentationSerial>=0?presentationSerial:null;
    const source=String(video.currentSrc??'')+'\n'+String(video.src??'');
    if(presentation!==null&&sampleCache&&snapshot&&sampleCache.presentation===presentation&&sampleCache.video===video
      &&sampleCache.reverse===isReverse&&sampleCache.source===source&&sampleCache.gate===preparedGate&&sampleCache.snapshotSerial===snapshot.serial){
      canvas.dataset.originalBridgeSampleCacheHits=String(++cacheHits);canvas.dataset.originalBridgeSampleWasCached='true';
      return snapshot.frame;
    }
    // Admission calls omit a presentation token and must always inspect actual
    // pixels. Tokens only deduplicate one already-proved primary rVFC event;
    // neither a serial nor its routing hint can supply a source-frame value.
    sampleCache=null;projectionKey=null;
    try{
      probeContext!.setTransform(1,0,0,1,0,0);probeContext!.globalCompositeOperation='copy';probeContext!.imageSmoothingEnabled=false;
      const hintedHidden=typeof sourceFrameHint==='number'&&Number.isInteger(sourceFrameHint)&&sourceFrameHint>=fadeEnd&&sourceFrameHint<=299;
      let decoded:{frame:number}|{error:string}|undefined;
      let hero=false;
      if(hintedHidden){
        probeContext!.drawImage(video,stampLeft,0,32,144,0,0,2,9);decoded=readProbe();
        if('error' in decoded)return sampleFailure(decoded.error);
      }
      if(!decoded||('frame' in decoded&&decoded.frame<fadeEnd)){
        // A visible H frame is copied WITH its barcode, not separately from
        // it. If a hidden routing hint crossed the reverse boundary, re-read
        // this immutable strip and let those actual pixels own the camera.
        stripContext!.setTransform(1,0,0,1,0,0);stripContext!.globalAlpha=1;stripContext!.globalCompositeOperation='copy';
        stripContext!.drawImage(video,stampLeft,0,strip.width,strip.height,0,0,strip.width,strip.height);
        canvas.dataset.originalBridgeStripCopies=String(++stripCopies);
        probeContext!.drawImage(strip,0,0,32,144,0,0,2,9);decoded=readProbe();hero=true;
      }
      if('error' in decoded)return sampleFailure(decoded.error);
      const frame=decoded.frame;
      snapshot={frame,reverse:isReverse,serial:++serial,video,hero};lastSampleError='';
      if(hero)heroStripFrame=frame;
      if(presentation!==null)sampleCache={presentation,reverse:isReverse,video,source,gate:preparedGate,snapshotSerial:serial};
      canvas.dataset.originalBridgeStampValid='true';canvas.dataset.originalBridgeSourceFrame=String(frame);
      canvas.dataset.originalBridgeSnapshotFrame=String(frame);canvas.dataset.originalBridgeSnapshotSerial=String(serial);
      canvas.dataset.originalBridgeSnapshotKind=hero?'hero-strip':'barcode-only';
      canvas.dataset.originalBridgeHeroStripFrame=heroStripFrame===null?'':String(heroStripFrame);
      canvas.dataset.originalBridgePresentationSerial=presentation===null?'':String(presentation);
      canvas.dataset.originalBridgeSampleWasCached='false';
      canvas.dataset.originalBridgePrimaryDirection=isReverse?'reverse':'forward';
      canvas.dataset.originalBridgePrimaryNativeFrame=String(isReverse?299-frame:frame);
      canvas.dataset.originalBridgeError='';
      return frame;
    }catch(error){return sampleFailure(error instanceof Error?error.message:String(error));}
  };
  const endpointFrame=(isReverse=false):number|null=>{
    // Completion inspects only the native barcode. It must not replace the
    // immutable H picture or the source/camera serial of the current paint.
    canvas.dataset.originalBridgeEndpointProbeSerial=String(++endpointSerial);
    canvas.dataset.originalBridgeEndpointProbeDirection=isReverse?'reverse':'forward';
    canvas.dataset.originalBridgeEndpointProbeFrame='';canvas.dataset.originalBridgeEndpointProbeValid='false';
    if(status(isReverse)!=='ready'){
      canvas.dataset.originalBridgeEndpointProbeError='Packed endpoint decoder is not ready at the declared dimensions';return null;
    }
    try{
      probeContext!.setTransform(1,0,0,1,0,0);probeContext!.globalCompositeOperation='copy';probeContext!.imageSmoothingEnabled=false;
      probeContext!.drawImage(videoFor(isReverse)!,stampLeft,0,32,144,0,0,2,9);
      const decoded=decodeOriginalFrameBarcode(probeContext!.getImageData(0,0,2,9).data);
      if('error' in decoded){canvas.dataset.originalBridgeEndpointProbeError=decoded.error;return null;}
      canvas.dataset.originalBridgeEndpointProbeFrame=String(decoded.frame);canvas.dataset.originalBridgeEndpointProbeValid='true';
      canvas.dataset.originalBridgeEndpointProbeError='';return decoded.frame;
    }catch(error){canvas.dataset.originalBridgeEndpointProbeError=error instanceof Error?error.message:String(error);return null;}
  };
  const prepare=(gateFrame:number)=>{
    if(disposed)return;
    preparedGate=Math.round(gateFrame);snapshot=null;sampleCache=null;projectionKey=null;lastSampleError='';
    canvas.hidden=true;canvas.style.opacity='0';canvas.dataset.originalBridgeOwnership='none';canvas.dataset.originalBridgeAlpha='0';
    canvas.dataset.originalBridgePresentedFrame='';canvas.dataset.originalBridgePhaseError='';
    canvas.dataset.originalBridgeAdmissionReady='false';canvas.dataset.originalBridgeAdmissionFrame='';
  };
  const tracePosition=(logical:number,isReverse:boolean,alpha:number)=>{
    canvas.dataset.originalBridgeDirection=isReverse?'reverse':'forward';
    canvas.dataset.originalBridgeCameraFrame=String(logical);canvas.dataset.originalBridgeLogicalFrame=String(logical);
    canvas.dataset.originalBridgeExpectedFrame=String(heroFrame(logical));canvas.dataset.originalBridgeExpectedUnwrappedFrame=String(packed.gateFrame+logical);
    canvas.dataset.originalBridgeAlpha=String(alpha);
  };
  return {
    mode:'packed' as const,prepare,status,presentedFrame,endpointFrame,invalidatePresentation(_reverse=false){snapshot=null;sampleCache=null;projectionKey=null;},
    ready(isReverse=false){
      // Metadata/currentData alone cannot admit a black GPU surface. Prove
      // the actual source barcode and immutable H pixels before the cut.
      // Forward admission is specifically source0; a parked299 is not a
      // replay entry. The owner of the primary decoder performs its rewind.
      const frame=status(isReverse)==='ready'?presentedFrame(isReverse):null;
      const admitted=frame!==null&&(isReverse||frame===0);
      canvas.dataset.originalBridgeAdmissionReady=String(admitted);
      canvas.dataset.originalBridgeAdmissionFrame=frame===null?'':String(frame);
      canvas.dataset.originalBridgeAdmissionDirection=isReverse?'reverse':'forward';
      return admitted;
    },
    project(pose:BridgePose,startPose:BridgePose,layout:BridgeLayout,frame:number,isReverse:boolean,gateFrame:number,field:string):OriginalRunnerBridgeResult {
      const logical=Math.max(0,Math.min(299,Math.round(frame))),alpha=alphaAt(logical),expected=heroFrame(logical);
      const fail=(state:OriginalRunnerBridgeResult['status'],reason:string):OriginalRunnerBridgeResult=>{
        projectionKey=null;
        canvas.dataset.originalBridgeStatus=state;canvas.dataset.originalBridgeError=reason;
        const actual=!canvas.hidden?lastPaintedFrame:null;
        canvas.dataset.originalBridgePresentedFrame=actual===null?'':String(heroFrame(actual));
        canvas.dataset.originalBridgePhaseError=actual===null?'':String(actual-logical);
        return{status:state,alpha,expectedFrame:expected,presentedFrame:actual===null?null:heroFrame(actual),phaseError:actual===null?null:actual-logical};
      };
      tracePosition(logical,isReverse,alpha);
      if(Math.round(gateFrame)!==packed.gateFrame)return fail('unavailable','Packed source was authored for a different hero gate');
      const readiness=status(isReverse);
      if(readiness!=='ready')return fail(readiness,'Packed primary decoder is not ready at the declared dimensions');
      if(!snapshot||snapshot.reverse!==isReverse||snapshot.video!==videoFor(isReverse))
        return fail(lastSampleError?'unavailable':'loading',lastSampleError||'Packed frame must be sampled before projection');
      if(snapshot.frame!==logical)return fail('unavailable',`Packed snapshot frame${snapshot.frame} differs from requested camera frame${logical}`);
      if(!ctx||layout.w<=0||layout.h<=0)return fail('unavailable','Packed bridge has no usable projection surface');
      if(alpha===0){
        const hiddenKey=`hidden:${snapshot.serial}:${isReverse}`;
        if(projectionKey===hiddenKey){
          canvas.dataset.originalBridgeProjectionSkips=String(++projectionSkips);
          return{status:'ready',alpha:0,expectedFrame:expected,presentedFrame:null,phaseError:null};
        }
        projectionKey=hiddenKey;
        canvas.hidden=true;canvas.style.opacity='0';canvas.dataset.originalBridgeStatus='ready';
        canvas.dataset.originalBridgeOwnership='original-a';canvas.dataset.originalBridgePresentedFrame='';
        canvas.dataset.originalBridgePhaseError='';canvas.dataset.originalBridgeLagFrames='';
        return{status:'ready',alpha:0,expectedFrame:expected,presentedFrame:null,phaseError:null};
      }
      if(!snapshot.hero||heroStripFrame!==snapshot.frame)return fail('unavailable','Visible hero requires its own immutable same-frame strip');
      const relative=pose.neutralScale/startPose.neutralScale;
      const scale=pose.heroScale??relative*layout.nativeScale;
      const left=pose.heroLeft??pose.neutralX-relative*startPose.neutralX+relative*layout.nativeLeft;
      const top=pose.heroTop??pose.neutralY-relative*startPose.neutralY+relative*layout.nativeTop;
      const ratio=Math.max(1,Math.min(devicePixelRatio||1,2160/layout.w,3840/layout.h));
      const nextWidth=Math.round(layout.w*ratio),nextHeight=Math.round(layout.h*ratio);
      if(width!==nextWidth||height!==nextHeight||canvas.width!==nextWidth||canvas.height!==nextHeight){
        canvas.width=width=nextWidth;canvas.height=height=nextHeight;projectionKey=null;
      }
      const nextProjectionKey=[snapshot.serial,scale,left,top,ratio,nextWidth,nextHeight,alpha,field].join('|');
      if(projectionKey===nextProjectionKey){
        canvas.dataset.originalBridgeProjectionSkips=String(++projectionSkips);
        return{status:'ready',alpha,expectedFrame:expected,presentedFrame:heroFrame(snapshot.frame),phaseError:0};
      }
      try{
        ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);
        ctx.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
        ctx.drawImage(strip,packed.heroLeft-stampLeft,0,packed.heroWidth,packed.heroHeight,0,0,packed.heroWidth,packed.heroHeight);
        ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighten';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);ctx.globalCompositeOperation='source-over';
      }catch(error){return fail('unavailable',error instanceof Error?error.message:String(error));}
      lastPaintedFrame=snapshot.frame;canvas.hidden=false;canvas.style.opacity=String(alpha);
      projectionKey=nextProjectionKey;canvas.dataset.originalBridgeProjectionDraws=String(++projectionDraws);
      Object.assign(canvas.dataset,{
        originalBridgeStatus:'ready',originalBridgeOwnership:'hero',originalBridgePresentedFrame:String(heroFrame(snapshot.frame)),
        originalBridgeNativeFrame:String(heroFrame(snapshot.frame)),originalBridgePhaseError:'0',originalBridgeLagFrames:'0',
        originalBridgeLastPaintedFrame:String(heroFrame(snapshot.frame)),originalBridgeLastPaintedLogicalFrame:String(snapshot.frame),
        originalBridgePaintedSnapshotSerial:String(snapshot.serial),originalBridgeProjection:[scale,left,top].map(value=>value.toFixed(8)).join(','),
        originalBridgePlaybackRate:'1',originalBridgeError:'',
      });
      return{status:'ready',alpha,expectedFrame:expected,presentedFrame:heroFrame(snapshot.frame),phaseError:0};
    },
    reset(){
      snapshot=null;sampleCache=null;projectionKey=null;
      canvas.hidden=true;canvas.style.opacity='0';canvas.dataset.originalBridgeOwnership='none';canvas.dataset.originalBridgeAlpha='0';
      canvas.dataset.originalBridgePresentedFrame='';canvas.dataset.originalBridgePhaseError='';canvas.dataset.originalBridgeLagFrames='';
    },
    dispose(){
      disposed=true;snapshot=null;sampleCache=null;projectionKey=null;lastPaintedFrame=null;canvas.hidden=true;canvas.width=canvas.height=1;
      strip.width=strip.height=probe.width=probe.height=1;
      canvas.dataset.originalBridgeStatus='unavailable';canvas.dataset.originalBridgeOwnership='none';canvas.dataset.originalBridgeAlpha='0';
      canvas.dataset.originalBridgePresentedFrame='';canvas.dataset.originalBridgePhaseError='';
    },
  };
}

/** One photograph clock: the primary A frame selects one exact hero cell.
 * The legacy video arguments remain accepted for the existing caller, but are
 * never read, played, sought or subscribed to. Reverse selects the same cells
 * in reverse order; no second decoder can run ahead and deadlock A.
 *
 * Compressed sheets are prefetched for the selected gate. The active sheet
 * and a bounded directional lookahead are decoded. A missing exact sheet
 * holds honestly while its finite decode completes; no stale or future cell
 * is promoted to a ready frame. Actual pose continuity is a separate gate.
 */
export function createOriginalRunnerBridge(
  canvas:HTMLCanvasElement,
  _forward?:HTMLVideoElement,
  _reverse?:HTMLVideoElement,
  configuration?:OriginalRunnerBridgeOptions,
  manifest?:OriginalRunnerBridgeOptions,
) {
  const options:OriginalRunnerBridgeOptions={...sourceManifest,...configuration,...manifest};
  if(options.packedVideo?.composited||options.packedVideo?.kind==='precomposed')return createNativeCompositeRunnerBridge(canvas,_forward,_reverse,options);
  if(options.packedVideo)return createPackedOriginalRunnerBridge(canvas,_forward,_reverse,options);
  const atlas={...DEFAULT_ATLAS,...options.heroBridge};
  const decodedSheetCount=atlas.decodedSheetCount??2;
  const fadeStart=atlas.fadeStartFrame??atlas.handoffFrame,fadeEnd=atlas.fadeEndFrame??atlas.handoffFrame;
  const lastBridgeFrame=Math.min(atlas.frameCount,fadeEnd)-1;
  const validGeometry=[atlas.frameCount,atlas.handoffFrame,atlas.framesPerSheet,atlas.columns,
    atlas.cellWidth,atlas.cellHeight,atlas.heroFrameCount].every(value=>Number.isInteger(value)&&value>0)
    &&Number.isInteger(fadeStart)&&Number.isInteger(fadeEnd)&&fadeStart>=0&&fadeEnd>0&&fadeEnd>=fadeStart
    &&fadeEnd<=atlas.handoffFrame&&atlas.frameCount>=atlas.handoffFrame&&atlas.frameCount<=300&&atlas.framesPerSheet%atlas.columns===0
    &&Number.isInteger(decodedSheetCount)&&decodedSheetCount>=2
    &&atlas.cellWidth*atlas.cellHeight*atlas.framesPerSheet*decodedSheetCount*4<=MAX_DECODED_BYTES;
  const alphaAt=(logical:number)=>{
    if(fadeEnd===fadeStart)return logical<fadeEnd?1:0;
    const t=Math.max(0,Math.min(1,(logical-fadeStart)/(fadeEnd-fadeStart)));
    return 1-t*t*(3-2*t);
  };
  const ctx=canvas.getContext('2d',{alpha:false});
  const sheets=new Map<number,Sheet>();
  const sheetCount=Math.ceil(atlas.frameCount/atlas.framesPerSheet);
  let disposed=false,gate=-1,epoch=0,width=0,height=0;
  let desired:number[]=[],decodeBusy=false;
  let paintedLogical:number|null=null;
  canvas.hidden=true;canvas.style.opacity='0';
  canvas.dataset.originalBridgeClock='primary-a';
  canvas.dataset.originalBridgeSource='atlas';
  canvas.dataset.originalBridgeOwnership='none';
  canvas.dataset.originalBridgeAlpha='0';
  canvas.dataset.originalBridgeHandoffFrame=String(atlas.handoffFrame);
  canvas.dataset.originalBridgeFadeStartFrame=String(fadeStart);
  canvas.dataset.originalBridgeFadeEndFrame=String(fadeEnd);
  canvas.dataset.originalBridgeFramesPerSheet=String(atlas.framesPerSheet);
  canvas.dataset.originalBridgeDecodedSheetLimit=String(decodedSheetCount);
  canvas.dataset.originalBridgeDecodedByteLimit=String(MAX_DECODED_BYTES);

  const nativeFrame=(logical:number)=>((gate+logical)%atlas.heroFrameCount+atlas.heroFrameCount)%atlas.heroFrameCount;
  const safeGate=(value:number)=>((Math.round(value)%atlas.heroFrameCount)+atlas.heroFrameCount)%atlas.heroFrameCount;
  const traceCache=()=>{
    const decoded=[...sheets.values()].filter(sheet=>sheet.image);
    canvas.dataset.originalBridgeDecodedSheets=decoded.map(sheet=>sheet.index).join(',');
    canvas.dataset.originalBridgeDecodedBytes=String(decoded.reduce((sum,sheet)=>sum+imageWidth(sheet.image!)*imageHeight(sheet.image!)*4,0));
    canvas.dataset.originalBridgeDesiredSheets=desired.join(',');
  };
  // Event timestamps distinguish unavailable bytes from a slow decode. Keep
  // these diagnostics off the projection path: no per-paint JSON or timers.
  const traceSheet=(sheet:Sheet)=>{
    const prefix=`originalBridgeSheet${sheet.index}`;
    canvas.dataset[prefix+'State']=sheet.state;
    for(const key of ['fetchStartedAt','blobReadyAt','decodeStartedAt','decodeEndedAt'] as const){
      const value=sheet[key];
      canvas.dataset[prefix+key[0].toUpperCase()+key.slice(1)]=value===undefined?'':value.toFixed(3);
    }
    canvas.dataset.originalBridgeCompressedSheetCount=String([...sheets.values()].filter(item=>item.blob).length);
    canvas.dataset.originalBridgeDecodedSheetCount=String([...sheets.values()].filter(item=>item.image).length);
    canvas.dataset.originalBridgeDecodingSheets=[...sheets.values()].filter(item=>item.state==='decoding').map(item=>item.index).join(',');
  };
  const pathFor=(index:number)=>{
    const path=`hero-bridge/gate-${String(gate).padStart(3,'0')}-${String(index).padStart(2,'0')}.webp`;
    const mapped=options.assetFiles?.[path];
    if(mapped)return mapped;
    const base=options.assetBase??'/art/runner-scroll/original-continuity-20261207/';
    return `${base.endsWith('/')?base:base+'/'}${path}${options.assetVersion?'?v='+encodeURIComponent(options.assetVersion):''}`;
  };
  const decodeBlob=async(blob:Blob):Promise<BridgeImage>=>{
    if(typeof createImageBitmap==='function')return createImageBitmap(blob);
    const image=new Image();image.decoding='async';
    const url=URL.createObjectURL(blob);
    try{
      if(typeof image.decode==='function'){image.src=url;await image.decode();}
      else await new Promise<void>((resolve,reject)=>{
        image.onload=()=>resolve();image.onerror=()=>reject(new Error('Hero atlas decode failed'));image.src=url;
      });
      return image;
    }finally{URL.revokeObjectURL(url);}
  };
  const pumpDecode=()=>{
    if(disposed||decodeBusy)return;
    const sheet=desired.map(index=>sheets.get(index)).find(item=>item?.state==='compressed'&&item.blob);
    if(!sheet?.blob)return;
    const requestEpoch=epoch;
    sheet.state='decoding';sheet.decodeStartedAt=performance.now();sheet.decodeEndedAt=undefined;decodeBusy=true;traceSheet(sheet);
    void decodeBlob(sheet.blob).then(image=>{
      sheet.decodeEndedAt=performance.now();
      if(disposed||requestEpoch!==epoch||!desired.includes(sheet.index)){
        releaseImage(image);
        if(!disposed&&requestEpoch===epoch){sheet.state='compressed';traceSheet(sheet);}
        return;
      }
      const count=Math.min(atlas.framesPerSheet,atlas.frameCount-sheet.index*atlas.framesPerSheet);
      if(imageWidth(image)<Math.min(atlas.columns,count)*atlas.cellWidth
        ||imageHeight(image)<Math.ceil(count/atlas.columns)*atlas.cellHeight
        ||imageWidth(image)>atlas.columns*atlas.cellWidth
        ||imageHeight(image)>Math.ceil(atlas.framesPerSheet/atlas.columns)*atlas.cellHeight){
        releaseImage(image);sheet.state='failed';sheet.error='Hero atlas dimensions do not match its manifest';traceSheet(sheet);return;
      }
      sheet.image=image;sheet.state='ready';traceSheet(sheet);
    }).catch(error=>{
      if(disposed||requestEpoch!==epoch)return;
      sheet.decodeEndedAt=performance.now();sheet.state='failed';sheet.error=error instanceof Error?error.message:String(error);traceSheet(sheet);
    }).finally(()=>{decodeBusy=false;traceCache();pumpDecode();});
  };
  const want=(logical:number,isReverse:boolean)=>{
    const current=Math.max(0,Math.min(sheetCount-1,Math.floor(logical/atlas.framesPerSheet)));
    const direction=isReverse?-1:1;
    desired=Array.from({length:decodedSheetCount},(_,offset)=>current+offset*direction)
      .filter(index=>index>=0&&index<sheetCount);
    for(const sheet of sheets.values())if(sheet.image&&!desired.includes(sheet.index)){
      releaseImage(sheet.image);sheet.image=undefined;sheet.state='compressed';traceSheet(sheet);
    }
    traceCache();pumpDecode();
  };
  const clear=()=>{
    for(const sheet of sheets.values()){
      sheet.controller.abort();
      if(sheet.image)releaseImage(sheet.image);
      sheet.image=undefined;sheet.blob=undefined;
    }
    sheets.clear();desired=[];paintedLogical=null;traceCache();
    canvas.dataset.originalBridgeCompressedSheetCount='0';
    canvas.dataset.originalBridgeDecodedSheetCount='0';
    canvas.dataset.originalBridgeDecodingSheets='';
  };
  const prepare=(gateFrame:number)=>{
    if(disposed||!validGeometry)return;
    const requestedGate=safeGate(gateFrame);
    if(gate===requestedGate&&sheets.size){want(0,false);return;}
    ++epoch;clear();gate=requestedGate;
    canvas.hidden=true;canvas.style.opacity='0';
    canvas.dataset.originalBridgeOwnership='none';canvas.dataset.originalBridgeAlpha='0';
    canvas.dataset.originalBridgeGate=String(gate);
    canvas.dataset.originalBridgePresentedFrame='';
    canvas.dataset.originalBridgePhaseError='';
    const requestEpoch=epoch;
    for(let index=0;index<sheetCount;index++){
      const sheet:Sheet={index,url:pathFor(index),controller:new AbortController(),state:'loading',fetchStartedAt:performance.now()};
      sheets.set(index,sheet);traceSheet(sheet);
      void fetch(sheet.url,{mode:'cors',credentials:'omit',cache:'force-cache',priority:index<decodedSheetCount?'high':'low',signal:sheet.controller.signal})
        .then(response=>{if(!response.ok)throw new Error(`Hero atlas HTTP${response.status}`);return response.blob();})
        .then(blob=>{
          if(disposed||requestEpoch!==epoch)return;
          sheet.blob=blob;sheet.blobReadyAt=performance.now();sheet.state='compressed';traceSheet(sheet);pumpDecode();
        }).catch(error=>{
          if(disposed||requestEpoch!==epoch||sheet.controller.signal.aborted)return;
          sheet.state='failed';sheet.error=error instanceof Error?error.message:String(error);traceSheet(sheet);
        });
    }
    want(0,false);
  };
  const status=(isReverse=false):BridgeReadiness=>{
    if(disposed||!ctx||!validGeometry)return 'unavailable';
    if(gate<0)return 'loading';
    // Admit the moving bridge only after every compressed sheet is local.
    // A ready first pair cannot promise that a low-priority tail fetch will
    // finish during a 1.3-second shot. Decoding remains bounded separately.
    if([...sheets.values()].some(sheet=>sheet.state==='failed'))return 'unavailable';
    if(sheets.size!==sheetCount||[...sheets.values()].some(sheet=>!sheet.blob))return 'loading';
    const current=isReverse?Math.floor(lastBridgeFrame/atlas.framesPerSheet):0;
    const needed=Array.from({length:decodedSheetCount},(_,offset)=>current+offset*(isReverse?-1:1))
      .filter(index=>index>=0&&index<sheetCount);
    return needed.every(index=>Boolean(sheets.get(index)?.image))?'ready':'loading';
  };
  const tracePosition=(logical:number,isReverse:boolean,alpha:number)=>{
    canvas.dataset.originalBridgeDirection=isReverse?'reverse':'forward';
    canvas.dataset.originalBridgeCameraFrame=String(logical);
    canvas.dataset.originalBridgeLogicalFrame=String(logical);
    canvas.dataset.originalBridgeExpectedFrame=String(nativeFrame(logical));
    canvas.dataset.originalBridgeExpectedUnwrappedFrame=String(gate+logical);
    canvas.dataset.originalBridgeAlpha=String(alpha);
  };
  const hidden=(logical:number,isReverse:boolean):OriginalRunnerBridgeResult=>{
    tracePosition(logical,isReverse,0);
    canvas.hidden=true;canvas.style.opacity='0';canvas.dataset.originalBridgeStatus='ready';
    canvas.dataset.originalBridgeOwnership='original-a';canvas.dataset.originalBridgePresentedFrame='';
    canvas.dataset.originalBridgePhaseError='';canvas.dataset.originalBridgeLagFrames='';
    return{status:'ready',alpha:0,expectedFrame:nativeFrame(logical),presentedFrame:null,phaseError:null};
  };

  return {
    mode:'atlas' as const,prepare,status,
    invalidatePresentation(_isReverse=false){},
    presentedFrame(_isReverse=false,_presentationSerial?:number,_sourceFrameHint?:number,_presentationAt?:number):number|null{return null;},
    endpointFrame(_isReverse=false):number|null{return null;},
    ready(isReverse=false){return status(isReverse)==='ready';},
    project(pose:BridgePose,startPose:BridgePose,layout:BridgeLayout,frame:number,isReverse:boolean,gateFrame:number,field:string):OriginalRunnerBridgeResult {
      const logical=Math.max(0,Math.min(299,Math.round(frame)));
      if(gate!==safeGate(gateFrame))prepare(gateFrame);
      const expected=nativeFrame(logical),alpha=alphaAt(logical);
      if(disposed||!ctx||!validGeometry||layout.w<=0||layout.h<=0)return{status:'unavailable',alpha,expectedFrame:expected,presentedFrame:null,phaseError:null};
      if(alpha===0){
        // Keep the last bridge sheets decoded while A owns the picture. They
        // are the exact first visible cells when a genuine reverse reaches it.
        want(lastBridgeFrame,true);
        return hidden(logical,isReverse);
      }
      want(logical,isReverse);
      const sheetIndex=Math.floor(logical/atlas.framesPerSheet),cell=logical%atlas.framesPerSheet;
      const sheet=sheets.get(sheetIndex);
      tracePosition(logical,isReverse,alpha);
      canvas.dataset.originalBridgeAtlasSheet=String(sheetIndex);
      canvas.dataset.originalBridgeAtlasCell=String(cell);
      canvas.dataset.originalBridgeAtlasURL=sheet?.url??'';
      if(!sheet?.image){
        const state=sheet?.state==='failed'?'unavailable':paintedLogical===null?'loading':'holding';
        canvas.dataset.originalBridgeStatus=state;
        canvas.dataset.originalBridgeOwnership=paintedLogical===null?'none':'hero';
        canvas.dataset.originalBridgePresentedFrame=paintedLogical===null?'':String(nativeFrame(paintedLogical));
        canvas.dataset.originalBridgePhaseError=paintedLogical===null?'':String(paintedLogical-logical);
        canvas.dataset.originalBridgeLagFrames=paintedLogical===null?'':String(Math.abs(paintedLogical-logical));
        canvas.dataset.originalBridgeError=sheet?.error??'';
        if(paintedLogical!==null)canvas.style.opacity=String(alpha);
        return{status:state,alpha,expectedFrame:expected,presentedFrame:paintedLogical===null?null:nativeFrame(paintedLogical),phaseError:paintedLogical===null?null:paintedLogical-logical};
      }
      const relative=pose.neutralScale/startPose.neutralScale;
      const scale=pose.heroScale??relative*layout.nativeScale;
      const left=pose.heroLeft??pose.neutralX-relative*startPose.neutralX+relative*layout.nativeLeft;
      const top=pose.heroTop??pose.neutralY-relative*startPose.neutralY+relative*layout.nativeTop;
      const ratio=Math.max(1,Math.min(devicePixelRatio||1,2160/layout.w,3840/layout.h));
      const nextWidth=Math.round(layout.w*ratio),nextHeight=Math.round(layout.h*ratio);
      if(width!==nextWidth||height!==nextHeight){canvas.width=width=nextWidth;canvas.height=height=nextHeight;}
      try{
        ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);
        ctx.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
        ctx.drawImage(sheet.image,(cell%atlas.columns)*atlas.cellWidth,Math.floor(cell/atlas.columns)*atlas.cellHeight,
          atlas.cellWidth,atlas.cellHeight,0,0,atlas.cellWidth,atlas.cellHeight);
        ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighten';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);ctx.globalCompositeOperation='source-over';
      }catch(error){
        canvas.dataset.originalBridgeStatus='unavailable';canvas.dataset.originalBridgeError=error instanceof Error?error.message:String(error);
        return{status:'unavailable',alpha,expectedFrame:expected,presentedFrame:paintedLogical===null?null:nativeFrame(paintedLogical),phaseError:paintedLogical===null?null:paintedLogical-logical};
      }
      paintedLogical=logical;canvas.hidden=false;canvas.style.opacity=String(alpha);
      canvas.dataset.originalBridgeStatus='ready';canvas.dataset.originalBridgeOwnership='hero';
      canvas.dataset.originalBridgePresentedFrame=String(expected);canvas.dataset.originalBridgeNativeFrame=String(expected);
      canvas.dataset.originalBridgePhaseError='0';canvas.dataset.originalBridgeLagFrames='0';canvas.dataset.originalBridgeError='';
      canvas.dataset.originalBridgeLastPaintedFrame=String(expected);canvas.dataset.originalBridgeLastPaintedLogicalFrame=String(logical);
      canvas.dataset.originalBridgeProjection=[scale,left,top].map(value=>value.toFixed(8)).join(',');
      canvas.dataset.originalBridgePlaybackRate='1';
      return{status:'ready',alpha,expectedFrame:expected,presentedFrame:expected,phaseError:0};
    },
    reset(){
      canvas.hidden=true;canvas.style.opacity='0';canvas.dataset.originalBridgeOwnership='none';
      canvas.dataset.originalBridgeAlpha='0';
      canvas.dataset.originalBridgePresentedFrame='';canvas.dataset.originalBridgePhaseError='';canvas.dataset.originalBridgeLagFrames='';
      // A completed reverse has reached the original hero. Refill its entry
      // lookahead now, rather than leaving only sheet0 and stalling replay.
      // Reading-stage resets retain the final reverse lookahead instead.
      if(paintedLogical===0)want(0,false);
    },
    dispose(){
      disposed=true;++epoch;clear();canvas.hidden=true;canvas.width=canvas.height=1;
      canvas.dataset.originalBridgeStatus='unavailable';canvas.dataset.originalBridgeOwnership='none';
      canvas.dataset.originalBridgeAlpha='0';
      canvas.dataset.originalBridgePresentedFrame='';canvas.dataset.originalBridgePhaseError='';
    },
  };
}
