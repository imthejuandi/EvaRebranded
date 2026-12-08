'use client';

import {useEffect, useRef, useState,type CSSProperties} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {RUNNER_APPROACH_LAST_FRAME} from './runner-approach-clock';
import {runnerCameraPose,RUNNER_CAMERA_ARRIVAL_FRAME} from './runner-camera';
import type {RunnerRegistrationMask} from './runner-registration-mask';
import {runnerForegroundOpacity,runnerQuestionReading,runnerQuestionReturn,RUNNER_QUESTION_REVEAL_MS} from './runner-reading-clock';
import {createRunnerFocusFrames} from './runner-focus-frames';
import {createRunnerBacklight} from './runner-backlight';
import {useRunnerSceneReview} from './runner-scene-review';
import {signalTravelMs} from './runner-signal-clock';
import {HERO_ENTRANCE_RATE} from '@/lib/story-scroll-timing';
import {signalStart,runnerPoint} from '@/lib/runner-signals';
import supportLayout from './runner-support-layout.json' with {type:'json'};
import originalHandoff from './runner-original-handoff.json' with {type:'json'};
import {scrollArcSample, scrollArcTrack} from './runner-scroll-clock';
import {createRunnerVideoScrubber} from './runner-video-scrubber';
import {createRunnerTriggerPlayer, RUNNER_APPROACH_PLAYBACK_RATE, type RunnerTriggerState} from './runner-trigger-player';
import {useRunnerVideoSource} from './use-runner-video-source';
import {createRunnerTopazRenderer,type RunnerTopazSource} from './runner-topaz-renderer';
import topazSource from './runner-topaz-source.json' with {type:'json'};
import originalSource from './runner-original-source.json' with {type:'json'};
import clearHero from './runner-clear-hero.json' with {type:'json'};
import {useRunnerOriginalReview} from './runner-original-review';
import {runnerOriginalCameraPose,runnerOriginalSceneEndpoint} from './runner-original-camera';
import {createOriginalRunnerBridge} from './runner-original-bridge';
import './runner-scroll-arc.css';

const base = '/art/runner-scroll';
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const step = (n: number, start: number, end: number) => {
  const t = clamp((n - start) / (end - start));
  return t * t * (3 - 2 * t);
};

function seek(video: HTMLVideoElement, progress: number) {
  if (video.readyState < 2 || video.seeking || !Number.isFinite(video.duration)) return;
  const target = progress * Math.max(0, video.duration - 1 / 24);
  if (Math.abs(video.currentTime - target) >= 1 / 36) video.currentTime = target;
}

export type RunnerMotionMode = 'legacy' | 'scroll' | 'trigger';

export function RunnerScrollArc({mode='legacy',onBypass}: {mode?: RunnerMotionMode;onBypass?:(jump:boolean)=>void}) {
  const {locale} = useSiteLanguage();
  const {scenePosition}=useRunnerSceneReview();
  const originalReview=useRunnerOriginalReview();
  const originalActive=mode==='trigger'&&originalReview;
  const ownerSource=originalSource as typeof originalSource&{ownerNativeZoom?:boolean;ownerHeroFits?:Record<string,{scale:number;x:number;y:number}>;ownerHeroPreludeMs?:number;ownerLighting?:{bankURL:string;sheetBase:string;endpoint:string;forward?:string;reverse?:string;exposures?:number[];mixEndFrame?:number}};
  const ownerNativeZoom=originalActive&&Boolean(ownerSource.ownerNativeZoom);
  const originalPacked=originalActive&&Boolean(originalSource.packedVideo);
  const originalTransport=originalSource.packedVideo as typeof originalSource.packedVideo&{
    composited?:boolean;kind?:string;pictureTop?:number;pictureHeight?:number;logicalHeight?:number;
  };
  const originalComposited=originalPacked&&(originalTransport.composited===true||originalTransport.kind==='precomposed');
  const copy = reportUnderstanding[locale];
  const layer = useRef<HTMLDivElement>(null);
  const topazViewport=useRef<HTMLCanvasElement>(null);
  const originalBridgeViewport=useRef<HTMLCanvasElement>(null);
  const topazActive=mode==='trigger'&&topazSource.enabled&&!originalActive;
  const hiddenTopazSource=topazActive?{visibility:'hidden' as const}:undefined;
  const topazLightingStyle=topazActive?{opacity:'var(--arc-topaz-b-mix,0)'}:originalActive?{opacity:'var(--arc-original-b-mix,0)'}:undefined;
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);
  const forwardLight = useRef<HTMLVideoElement>(null);
  const reverseLight = useRef<HTMLVideoElement>(null);
  const litPortrait = useRef<HTMLCanvasElement>(null);
  const litTopEdge = useRef<HTMLCanvasElement>(null);
  const litEndpoint = useRef<HTMLImageElement>(null);
  const originalHand = useRef<HTMLImageElement>(null);
  const reverseA = useRef<HTMLVideoElement>(null);
  const finalPlate = useRef<HTMLImageElement>(null);
  const approachHold=useRef<HTMLCanvasElement>(null);
  const entryPlate = useRef<HTMLCanvasElement>(null);
  const heroReturnViewport=useRef<HTMLCanvasElement>(null);
  const ownerEntryViewport=useRef<HTMLCanvasElement>(null);
  const cancelHeroReturn=useRef<()=>void>(()=>{});
  const focusFrames = useRef<HTMLCanvasElement>(null);
  const stalledCover = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const report = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [scrubUnavailable,setScrubUnavailable] = useState(false);
  const [format, setFormat] = useState<'desktop' | 'mobile' | null>(null);
  const file = (name: string, extension = 'webp') => format ? `${base}/${name}-${format}.${extension}` : undefined;
  const [returnFormat,setReturnFormat] = useState<string|null>(null);
  const [lightingFormat,setLightingFormat] = useState<string|null>(null);
  const [lightingReturnFormat,setLightingReturnFormat] = useState<string|null>(null);
  const [needsApproachPlate,setNeedsApproachPlate] = useState(false);
  const cameraFile=(name:string,extension='mp4')=>{
    if(!format)return undefined;
    if(!name.includes('approach-complete')){
      if(ownerNativeZoom){
        if(name==='light-60')return ownerSource.ownerLighting?.forward??`${base}/light-60-desktop.mp4`;
        if(name==='light-reverse-60')return ownerSource.ownerLighting?.reverse??`${base}/light-reverse-60-desktop.mp4`;
        const filename=`${name.split('/').pop()}-desktop.${extension}`;
        return (originalSource.assetFiles as Record<string,string>)[filename]??`${originalSource.assetBase}${filename}?v=${originalSource.assetVersion}`;
      }
      return `${base}/${name}-desktop.${extension}`;
    }
    const filename=`${name.split('/').pop()}-desktop.${extension}`;
    if(originalActive)return (originalSource.assetFiles as Record<string,string>)[filename]??`${originalSource.assetBase}${filename}?v=${originalSource.assetVersion}`;
    if(topazActive)return (topazSource as RunnerTopazSource).assetFiles?.[filename]??`${topazSource.assetBase}${filename}?v=${topazSource.assetVersion}`;
    return `${supportLayout.assetBase}${filename}?v=${supportLayout.assetVersion}`;
  };
  const approachPath=mode!=='scroll'?(mode==='trigger'?cameraFile('final-20261204/approach-complete-60'):file('approach','mp4')):undefined;
  const lightPath=mode==='legacy'?file('light','mp4'):undefined;
  const returnPath=(name:string)=>mode==='trigger'&&returnFormat===format
    ? cameraFile(name.replace('approach-unpaced','final-20261204/approach-complete')) : undefined;
  const mobileTrigger = mode === 'trigger' && format === 'mobile';
  // The lens move begins only after its whole native film is local. This keeps
  // a cold connection from starving the moving camera and avoids relying on
  // mobile Safari honouring preload="auto" for a paused secondary video.
  const approachSrc=useRunnerVideoSource(approachPath,mode==='trigger');
  const lightSrc=useRunnerVideoSource(lightPath);
  const returnASrc=useRunnerVideoSource(returnPath('approach-unpaced-reverse-60'),originalActive);
  useEffect(() => {
    const breakpoint = matchMedia('(max-width: 720px)');
    const update = () => setFormat(breakpoint.matches ? 'mobile' : 'desktop');
    update();
    breakpoint.addEventListener('change', update);
    return () => breakpoint.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!format || !layer.current || !a.current || !report.current) return;
    const el = layer.current, approach = a.current, light = b.current, evidence = report.current;
    const root = el.closest<HTMLElement>('.opening-runner');
    const stage = el.parentElement;
    if (!root || !stage) return;
    const inputSurface=root.parentElement??stage;
    let registrationMask:RunnerRegistrationMask|undefined;
    let cameraPresentedProgress=0;
    // These packets come from the existing primary rVFC presentation clock.
    // Precomposed films use its mediaTime; legacy packed mode additionally
    // proves pixels and uses the serial only to deduplicate one presentation.
    const packedPresentations=new WeakMap<HTMLVideoElement,{serial:number;sourceFrameHint:number;presentedAt:number}>();
    const packedSourceEpochs=new WeakMap<HTMLVideoElement,number>();
    const originalBridge=originalActive&&originalBridgeViewport.current
      ?createOriginalRunnerBridge(originalBridgeViewport.current,approach,reverseA.current??undefined):undefined;
    let originalPreparedGate=-1,originalBridgeBlocked=false,originalBridgeWaitAt=0;
    const topazRenderer=topazActive&&topazViewport.current?createRunnerTopazRenderer(topazViewport.current,topazSource,originalHandoff.bToA):undefined;
    const bankLayout=originalActive?{...supportLayout,...originalSource,originalWidth:1920,originalHeight:1080,sourceLeft:0}:topazActive?{...supportLayout,sourceWidth:topazSource.nativeWidth,sourceHeight:topazSource.nativeHeight,sourceLeft:0,originalWidth:topazSource.nativeWidth,originalHeight:topazSource.nativeHeight,cellWidth:topazSource.cellWidth,cellHeight:topazSource.cellHeight,field:topazSource.field,assetBase:topazSource.assetBase,assetVersion:topazSource.assetVersion,assetFiles:(topazSource as RunnerTopazSource).assetFiles}:supportLayout;
    // This owner path requires proven native frames; a sampled-bank fallback
    // is already rejected into bounded static recovery. Do not decode unused
    // moving atlases alongside the full-HD primary movie.
    const decodedFrames = mode === 'trigger' && !ownerNativeZoom && focusFrames.current ? createRunnerFocusFrames(focusFrames.current,'desktop',topazActive?undefined:()=>registrationMask,true,bankLayout) : null;
    const cameraFrames=decodedFrames&&topazRenderer?{
      ...decodedFrames,
      render(progress:number,reverse:boolean){const status=decodedFrames.render(progress,reverse);if(status==='ready')topazRenderer.use(focusFrames.current??undefined);return status;},
      gate(index:number,offset:number,entering=false){const ready=decodedFrames.gate(index,offset,entering);if(ready){topazRenderer.use(focusFrames.current??undefined);paintCameraAt(cameraPresentedProgress,false);}return ready;},
      hide(){decodedFrames.hide();topazRenderer.use(nativeState.direction==='reverse'?reverseA.current??approach:approach);}
    }:decodedFrames;
    const mobileFocus = format === 'mobile' ? cameraFrames : null;
    const backlight = mode==='trigger' && litPortrait.current && forwardLight.current && reverseLight.current && litEndpoint.current
      ? createRunnerBacklight(litPortrait.current,forwardLight.current,reverseLight.current,litEndpoint.current,'desktop',{bankURL:ownerNativeZoom?ownerSource.ownerLighting?.bankURL??`${originalSource.assetBase}lighting-hd.pack`:`${base}/review-b02/lighting-hd.pack`,sheetBase:ownerNativeZoom?ownerSource.ownerLighting?.sheetBase??`${originalSource.assetBase}backlight-frames/desktop`:`${base}/backlight-frames/desktop`,supportExposure:ownerNativeZoom?ownerSource.ownerLighting?.exposures:originalHandoff.exposures,edgeCanvas:litTopEdge.current??undefined,entryRepair:!topazActive&&!originalActive&&originalHand.current?{image:originalHand.current,exposures:originalHandoff.exposures}:undefined}) : undefined;
    let warmedBacklight=false;
    let prefetchedBacklight=false;
    let preparedLighting=false, preparedLightingReturn=false, preparedApproachReturn=false;
    const visual = el.querySelector<HTMLElement>('.runner-arc-visual');
    let staticTransfer = false;
    const gateFrames = originalActive?originalSource.gateFrames:topazActive?('gateFrames' in topazSource?topazSource.gateFrames as number[]:[35,143,238]):[3,111,207];
    let gateRun: {index:number;offset:number;start:number;backFrom?:number;backAt?:number} | null = null;
    let activeGate = -1, lastNativeSample = -1, lastNativeAt = 0, closingShutterAt = 0;
    let leadSeconds = 0, leadStart = 0, leadReturnStart = 0, leadReturnFrom = 0;

    const masthead=inputSurface.querySelector<HTMLElement>(':scope > .masthead');
    let raf = 0, last = -1, lastReading = -1, lastAccessible = false, lastQuestion = false;
    let missedA = false, missedB = false, cut = false, nativeCb = 0, cutAt = .26;
    let prevExit = -1, triggerAt = 0;
    let desired: 0|1|2 = 0, stageInView = true, leftEarly = false;
    let returningToRun=false, rearmAfter=0, signalReturnAt=0;
    let heroReturnCover=false,heroReturnAt=0,heroReturnCallback=0,heroReturnEpoch=0,heroReturnSeekAt=-Infinity;
    let heroReturnVideo:HTMLVideoElement|null=null;
    let heroReturnStage:'idle'|'cover-paint'|'native'|'settling'|'fading'='idle',heroReturnCacheKey='';
    let heroReturnFadeTimer:ReturnType<typeof setTimeout>|undefined,heroReturnFadeAt=0;
    let heroReturnPendingIntent:{amount:number;began:number}|null=null;
    type HeroPoseReceipt={mediaTime:number;pausedTime:number;proof:string;pixelFrame?:number;pixelSource?:string};
    type HeroPoseLock={video:HTMLVideoElement;source:string;epoch:number;ownedPause:boolean;pausedTime:number;receipt:HeroPoseReceipt|null;holdPlay:()=>void;canonicalSeekCount?:number;canonicalSeekSettled?:boolean;canonicalHintFrame?:number;canonicalFrameCandidate?:number;stopCanonicalSeek?:()=>void};
    let heroReturnPoseLock:HeroPoseLock|null=null;
    const heroReturnPaints=new Set<number>();
    // One real gate photograph, never a moving-frame canvas compositor.
    const ownerHeroPlate=ownerNativeZoom?document.createElement('canvas'):null;
    let ownerHeroCapture=0,ownerHeroCapturedFrame:number|null=null,ownerHeroVerifiedFrame:number|null=null;
    // This tiny fingerprint is sampled only at entry and a paused return pose.
    // It proves an unchanged decoded texture when a redundant same-frame seek
    // produces no new rVFC; the ordinary moving movie is never canvas-rendered.
    const ownerRasterProbe=ownerNativeZoom?document.createElement('canvas'):null;
    if(ownerRasterProbe){ownerRasterProbe.width=64;ownerRasterProbe.height=80;}
    const ownerRasterContext=ownerRasterProbe?.getContext('2d',{alpha:false,willReadFrequently:true});
    const ownerRasterFrame=ownerNativeZoom?document.createElement('canvas'):null;
    let ownerHeroFingerprint:{pixels:Uint8ClampedArray;source:string;width:number;height:number;frame:number}|null=null;
    let ownerRasterAttemptKey='',ownerRasterReads=0;
    function readOwnerRaster(video:HTMLVideoElement,entryBitmap?:HTMLCanvasElement){
      if(!ownerRasterContext||(!entryBitmap&&!video.paused)||video.seeking||video.readyState<2||!video.videoWidth||!video.videoHeight)return null;
      try{
        let bitmap=entryBitmap;
        if(!bitmap){
          if(!ownerRasterFrame)return null;
          const context=ownerRasterFrame.getContext('2d');if(!context)return null;
          ownerRasterFrame.width=video.videoWidth;ownerRasterFrame.height=video.videoHeight;
          context.drawImage(video,0,0);bitmap=ownerRasterFrame;
        }
        ownerRasterContext.imageSmoothingEnabled=false;
        ownerRasterContext.drawImage(bitmap,0,0,64,80);
        const pixels=ownerRasterContext.getImageData(0,0,64,80).data;
        el.dataset.ownerHeroRasterReads=String(++ownerRasterReads);
        return pixels;
      }catch(error){el.dataset.ownerHeroRasterError=error instanceof Error?`${error.name}: ${error.message}`:'native-raster-read-failed';return null;}
    }
    function captureOwnerFingerprint(video:HTMLVideoElement,entryBitmap:HTMLCanvasElement,frame:number){
      ownerHeroFingerprint=null;ownerHeroVerifiedFrame=null;ownerRasterAttemptKey='';
      const pixels=readOwnerRaster(video,entryBitmap);if(!pixels)return;
      let subjectPixels=0;
      for(let i=0;i<pixels.length;i+=4)if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>48)++subjectPixels;
      if(subjectPixels<32){el.dataset.ownerHeroRasterError='fingerprint-has-no-photographed-subject';return;}
      ownerHeroFingerprint={pixels:new Uint8ClampedArray(pixels),source:heroSourceIdentity(video),width:video.videoWidth,height:video.videoHeight,frame};
      el.dataset.ownerHeroRasterCapturedFrame=String(frame);el.dataset.ownerHeroRasterHintFrame=String(frame);el.dataset.ownerHeroRasterVerifiedFrame='';el.dataset.ownerHeroRasterSubjectPixels=String(subjectPixels);
    }
    let ownerPrimaryAdmission=false,ownerAdmissionAttemptKey='';
    let ownerCapturePending:{at:number;start:number}|null=null,ownerCaptureCallback=0;
    let ownerCaptureVideo:HTMLVideoElement|null=null;
    const ownerHeroVisual=ownerNativeZoom?stage.querySelector<HTMLElement>('[data-tracked-runner]'):null;
    const ownerHeroStyle={transform:ownerHeroVisual?.style.transform??'',origin:ownerHeroVisual?.style.transformOrigin??''};
    const ownerFilm=ownerNativeZoom?stage.querySelector<HTMLElement>(':scope > .film'):null;
    const ownerFilmStyle={zIndex:ownerFilm?.style.zIndex??'',opacity:ownerFilm?.style.opacity??''};
    let ownerLiveHandoff=false;
    let ownerLiveCallback=0,ownerLiveVideo:HTMLVideoElement|null=null,ownerLiveStartMedia=0,ownerLiveMedia=0;
    // Measured from the photographed A0..12, rather than a playback-rate flag.
    const ownerOpticalVelocity=.38,ownerPickupSeconds=.35,ownerOverlapFrames=4;
    function finishOwnerLiveHandoff(){
      if(!ownerLiveHandoff)return;
      if(ownerLiveCallback)ownerLiveVideo?.cancelVideoFrameCallback?.(ownerLiveCallback);
      ownerLiveCallback=0;ownerLiveVideo=null;
      ownerLiveHandoff=false;el.dataset.ownerLiveHandoff='false';
      if(ownerFilm){ownerFilm.style.zIndex=ownerFilmStyle.zIndex;ownerFilm.style.opacity=ownerFilmStyle.opacity;}
      stage!.dispatchEvent(new Event('eva-arc-cut'));
    }
    const ownerPreludeEnabled=ownerNativeZoom&&Boolean(ownerSource.ownerHeroFits);
    type HeroProjection={scale:number;left:number;top:number};
    let ownerHeroProjection:HeroProjection|null=null;
    let ownerHeroBox={left:0,top:0,parentScale:1};
    let ownerHeroLocalVideoWidth=864,ownerFocusFraction=0,ownerFocusCompletions=0;
    const ownerFocusFrames=clearHero.focusFrames,ownerClearFrames=clearHero.clearFramesBeforeZoom;
    function paintOwnerFocus(fraction:number,phase?:string){
      const value=clamp(fraction),sourcePixels=clearHero.defocusSourcePixels*(1-value);
      if(value===1&&ownerFocusFraction<1)++ownerFocusCompletions;
      ownerFocusFraction=value;
      const filterValue=`${(sourcePixels*ownerHeroLocalVideoWidth/864).toFixed(6)}px`;
      if(ownerHeroVisual&&ownerHeroVisual.style.getPropertyValue('--owner-hero-defocus')!==filterValue)ownerHeroVisual.style.setProperty('--owner-hero-defocus',filterValue);
      el.dataset.ownerHeroFocusSourcePixels=sourcePixels.toFixed(6);
      el.dataset.ownerHeroFocusPhase=phase??ownerPrelude?.phase??(value===1?'clear':'blurred');
      el.dataset.ownerHeroFocusComplete=String(value===1);el.dataset.ownerHeroFocusCompletions=String(ownerFocusCompletions);
    }
    let ownerPrelude:{index:number;phase:'waiting'|'focusing'|'clear'|'growing'|'grown'|'returning'|'refocusing';startFrame:number;span:number;fraction:number;returnAt:number;returnFrom?:number;focusReturnFrom?:number;returnToTop?:boolean}|null=null;
    let ownerPreludeIntent:{amount:number;began:number}|null=null;
    function clearOwnerPrelude(){
      finishOwnerLiveHandoff();
      ownerPrelude=null;ownerHeroProjection=null;ownerPreludeIntent=null;
      if(ownerHeroVisual){ownerHeroVisual.style.transform=ownerHeroStyle.transform;ownerHeroVisual.style.transformOrigin=ownerHeroStyle.origin;}
      el.dataset.ownerHeroPrelude='idle';el.dataset.ownerHeroPreludeMix='0';paintOwnerFocus(0,'blurred');
    }
    function baseHeroProjection():HeroProjection{return {scale:layout.nativeScale,left:layout.nativeLeft,top:layout.nativeTop};}
    function targetHeroProjection(index:number):HeroProjection|null{
      const fit=ownerSource.ownerHeroFits?.[String(gateFrames[index])];if(!fit)return null;
      const pose=runnerOriginalCameraPose(0,cameraLayout());
      return {scale:pose.rawScale*fit.scale,left:pose.x+pose.rawScale*fit.x,top:pose.y+pose.rawScale*fit.y};
    }
    function projectOwnerHero(projection:HeroProjection){
      if(!ownerHeroVisual)return;
      const start=baseHeroProjection();ownerHeroProjection=projection;
      const k=ownerHeroProjection.scale/start.scale;
      const dx=(ownerHeroProjection.left-k*start.left+(k-1)*ownerHeroBox.left)/ownerHeroBox.parentScale;
      const dy=(ownerHeroProjection.top-k*start.top+(k-1)*ownerHeroBox.top)/ownerHeroBox.parentScale;
      ownerHeroVisual.style.transformOrigin='0 0';
      ownerHeroVisual.style.transform=`matrix(${k.toFixed(8)},0,0,${k.toFixed(8)},${dx.toFixed(5)},${dy.toFixed(5)})`;
      el.dataset.ownerHeroProjection=JSON.stringify(ownerHeroProjection);
    }
    function paintOwnerPrelude(fraction:number){
      if(!ownerPrelude||!ownerHeroVisual)return;
      const target=targetHeroProjection(ownerPrelude.index);if(!target)return;
      const start=baseHeroProjection(),u=clamp(fraction);
      projectOwnerHero({scale:start.scale+(target.scale-start.scale)*u,left:start.left+(target.left-start.left)*u,top:start.top+(target.top-start.top)*u});
      ownerPrelude.fraction=u;el.dataset.ownerHeroPrelude=ownerPrelude.phase;el.dataset.ownerHeroPreludeMix=u.toFixed(6);
      el.dataset.ownerHeroPreludeGate=String(gateFrames[ownerPrelude.index]);
    }
    function advanceOwnerPrelude(time:number,takePose:(time:number)=>void){
      const frame=((Math.round(time*60)%300)+300)%300;
      const leadFor=(index:number)=>{
        const target=targetHeroProjection(index),start=baseHeroProjection();
        const distance=Math.max(0,Math.log((target?.scale??start.scale)/start.scale));
        return ownerFocusFrames+ownerClearFrames+Math.max(24,Math.min(240,Math.ceil((distance/ownerOpticalVelocity+ownerPickupSeconds/2)*60)));
      };
      if(!ownerPrelude){
        const choices=gateFrames.map((gate,index)=>({index,remaining:(gate-frame+300)%300,leadFrames:leadFor(index)}))
          .filter(choice=>choice.remaining>=choice.leadFrames
            &&gateFrames[choice.index]-choice.leadFrames>=15
            &&gateFrames[choice.index]+ownerOverlapFrames+6<300
            &&ownerSource.ownerHeroFits?.[String(gateFrames[choice.index])])
          .sort((a,b)=>a.remaining-b.remaining);
        const choice=choices[0];if(!choice)return;
        ownerPrelude={index:choice.index,phase:'waiting',startFrame:frame,span:choice.remaining,fraction:0,returnAt:0};
        activeGate=choice.index;
        if(originalBridge&&originalPreparedGate!==choice.index){
          originalPreparedGate=choice.index;originalBridge.prepare(gateFrames[choice.index]);ownerPrimaryAdmission=false;ownerAdmissionAttemptKey='';primeOwnerAdmission();
        }
      }
      if(ownerPrelude.phase==='grown'){takePose(time);return;}
      if(ownerPrelude.phase==='returning'||ownerPrelude.phase==='refocusing')return;
      const leadFrames=leadFor(ownerPrelude.index);
      const remaining=(gateFrames[ownerPrelude.index]-frame+300)%300;
      if(ownerPrelude.phase==='waiting'){
        if(remaining>leadFrames+2)return;
        ownerPrelude.phase='focusing';ownerPrelude.startFrame=frame;ownerPrelude.span=Math.max(ownerFocusFrames+ownerClearFrames+1,remaining);
      }
      const elapsed=(frame-ownerPrelude.startFrame+300)%300;
      if(elapsed<ownerFocusFrames){
        ownerPrelude.phase='focusing';paintOwnerFocus(step(elapsed,0,ownerFocusFrames),'focusing');paintOwnerPrelude(0);return;
      }
      if(elapsed<ownerFocusFrames+ownerClearFrames){
        ownerPrelude.phase='clear';paintOwnerFocus(1,'clear');paintOwnerPrelude(0);return;
      }
      ownerPrelude.phase='growing';paintOwnerFocus(1,'growing');
      const zoomElapsed=elapsed-ownerFocusFrames-ownerClearFrames,zoomSpan=ownerPrelude.span-ownerFocusFrames-ownerClearFrames;
      const target=targetHeroProjection(ownerPrelude.index),start=baseHeroProjection();
      const ratio=(target?.scale??start.scale)/start.scale,distance=Math.log(ratio);
      const seconds=zoomSpan/60,t=Math.min(seconds,zoomElapsed/60),ramp=Math.min(ownerPickupSeconds,seconds/2);
      const velocity=distance/Math.max(.001,seconds-ramp/2);
      const u=Math.min(1,t/ramp);
      const traveled=t<ramp?velocity*ramp*(u*u*u-.5*u*u*u*u):velocity*(t-ramp/2);
      // Ramp into the measured optical speed, then carry that speed THROUGH
      // the handoff. Easing to rest here created the reported stop/start.
      const fraction=Math.abs(ratio-1)<1e-6?clamp(zoomElapsed/zoomSpan):(Math.exp(traveled)-1)/(ratio-1);
      el.dataset.ownerPreludeLogVelocity=velocity.toFixed(6);
      el.dataset.ownerPreludeSeconds=seconds.toFixed(4);
      paintOwnerPrelude(fraction);
      if(elapsed>=ownerPrelude.span){
        ownerPrelude.phase='grown';paintOwnerPrelude(1);takePose(time);
      }
    }
    function clearOwnerCapturePending(){
      if(ownerCaptureCallback)ownerCaptureVideo?.cancelVideoFrameCallback?.(ownerCaptureCallback);
      ownerCaptureCallback=0;ownerCaptureVideo=null;ownerCapturePending=null;
    }
    const captureOwnerHero=(video:HTMLVideoElement,time=video.currentTime)=>{
      el.dataset.ownerHeroCaptureState=JSON.stringify({width:video.videoWidth,height:video.videoHeight,ready:video.readyState,seeking:video.seeking,paused:video.paused,time:video.currentTime});
      if(!ownerHeroPlate||!video.videoWidth||!video.videoHeight||video.readyState<2||video.seeking){
        el.dataset.ownerHeroCaptureFailure=!ownerHeroPlate?'missing-canvas':video.seeking?'native-seeking':video.readyState<2?'native-data-pending':'native-dimensions-pending';return false;
      }
      const ctx=ownerHeroPlate.getContext('2d');if(!ctx){el.dataset.ownerHeroCaptureFailure='native-canvas-context-unavailable';return false;}
      try{
      // Copy one genuine presented gate, then fingerprint this SAME immutable
      // bitmap. The visible H movie keeps playing: pause/play at this point
      // flushed its presentation queue and caused the reported tiny stop.
      ownerHeroPlate.width=video.videoWidth;ownerHeroPlate.height=video.videoHeight;
      ctx.drawImage(video,0,0);
      captureOwnerFingerprint(video,ownerHeroPlate,((Math.round(time*60)%300)+300)%300);
      // Match GlowMotion's existing radial feather, not a rectangular poster.
      ctx.save();ctx.globalCompositeOperation='destination-in';
      ctx.translate(video.videoWidth/2,video.videoHeight/2);
      ctx.scale(video.videoWidth/Math.SQRT2,video.videoHeight/Math.SQRT2);
      const mask=ctx.createRadialGradient(0,0,0,0,0,1);
      mask.addColorStop(0,'#000');mask.addColorStop(.36,'#000');mask.addColorStop(.73,'transparent');
      ctx.fillStyle=mask;ctx.fillRect(-1,-1,2,2);ctx.restore();
      ownerHeroCapturedFrame=((Math.round(time*60)%300)+300)%300;
      ++ownerHeroCapture;heroReturnCacheKey='';
      el.dataset.ownerHeroCaptureFrame=String(ownerHeroCapturedFrame);
      el.dataset.ownerHeroCaptureProof='actual-native-video-raster';
      // Full-viewport reverse covers are prepared by their actual transaction.
      // Rasterizing two invisible covers at this gate delayed the native play.
      el.dataset.ownerHeroCaptureFailure='';
      return true;
      }catch(error){el.dataset.ownerHeroCaptureFailure=error instanceof Error?`${error.name}: ${error.message}`:'native-canvas-capture-exception';return false;}
    };
    let internalTopScroll = false;
    let lastDocumentY = scrollY, lastVerticalInput = 0, systemTopHold = false, systemTopTimer = 0;
    const clearSystemTopHold = () => {systemTopHold=false;clearTimeout(systemTopTimer);};
    const guardSystemTop = () => {
      systemTopHold=true;clearTimeout(systemTopTimer);
      systemTopTimer=window.setTimeout(()=>{systemTopHold=false;},180);
    };
    const openingHeight = root.style.getPropertyValue('height');
    const openingHeightPriority = root.style.getPropertyPriority('height');
    let releasedOffset: number | null = null;
    let questionAt = 0, readingAt = 0, evidenceAt = 0, transitionAt = 0, wheelAt = -Infinity, wheelStart = 0, wheelAccum = 0;
    let touch: {x:number;y:number;started:number;used:boolean;captured:boolean} | null = null;
    let lastInput = 0, visualScroll = 0;
    let nativeState: RunnerTriggerState = {phase:'hero',progress:0};
    let presentedReading=runnerQuestionReading(-1), reverseReading=presentedReading;
    let framePlayer: ReturnType<typeof createRunnerVideoScrubber> | undefined;
    let trigger: ReturnType<typeof createRunnerTriggerPlayer> | undefined;
    // In these phases the original narrow running source matches the incoming stride.
    const matchPhases = topazActive||originalActive?gateFrames.map(frame=>frame/60):[1/24, 44/24, 83/24];
    const matched = (time: number) => matchPhases.some(t => Math.abs(time-t) <= 1.15/24);
    const poseFrames = new Set(topazActive||originalActive?gateFrames.flatMap(frame=>[frame,frame+1]):[3,4,111,112,207,208]);
    const nativeRun=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
    // Warm one complete photographic gate during the ordinary hero entrance.
    // Keep it while loading: replacing an almost-ready gate at every stride
    // discarded late sheets and let the lens outrun its own photographs.
    if(originalBridge){originalPreparedGate=0;originalBridge.prepare(gateFrames[0]);}
    const fullyBuffered=(video:HTMLVideoElement|null)=>{
      if(!video||video.error||!Number.isFinite(video.duration)||video.duration<=0)return false;
      // These URLs are created only after the complete successful response
      // has become a Blob. Safari may still report a partial decoder range.
      if(video.readyState>=2&&video.currentSrc.startsWith('blob:'))return true;
      const ranges=video.buffered;
      for(let index=0;index<ranges.length;index++){
        if(ranges.start(index)<1/60&&ranges.end(index)>=video.duration-1/60)return true;
      }
      return false;
    };
    const prefetchLightingWhenSafe=()=>{
      if(!backlight)return;
      // Prepare the next native shot before the reading gesture. The primary
      // film owns the connection until it is completely buffered; hidden hold
      // images, return tracks and the fallback bank must not compete with it.
      const afterApproach=nativeState.phase==='question'||nativeState.phase==='backlight'||nativeState.phase==='evidence';
      if(originalActive&&!preparedApproachReturn&&fullyBuffered(approach)){
        // A user may reverse directly from the first question. Its small
        // return film need not wait for both later lighting films to download.
        preparedApproachReturn=true;setReturnFormat(format);
        if(reverseA.current)reverseA.current.preload='auto';
      }
      const ready=afterApproach||(!ownerNativeZoom&&
        (fullyBuffered(approach)&&(nativeState.phase==='approach'||
          (nativeState.phase==='hero'&&fullyBuffered(nativeRun)))));
      if(!ready)return;
      if(!preparedLighting){preparedLighting=true;setLightingFormat(format);}
      const forward=forwardLight.current, backward=reverseLight.current;
      if(forward&&fullyBuffered(forward)&&!preparedLightingReturn){
        preparedLightingReturn=true;setLightingReturnFormat(format);
        if(backward)backward.preload='auto';
      }
      const failed=Boolean(forward?.error||backward?.error);
      const lightingBuffered=fullyBuffered(forward)&&fullyBuffered(backward);
      if(!prefetchedBacklight&&failed){
        prefetchedBacklight=true;backlight.prefetch();
      }
      // The large return film is useful only after the next visible shot has
      // its bytes. It is not a prerequisite for the first question or B move.
      if(afterApproach&&(lightingBuffered||(failed&&backlight.isReady()))){
        setReturnFormat(format);
        if(reverseA.current)reverseA.current.preload='auto';
      }
    };
    const restoreStride = () => {
      if(nativeRun&&nativeRun.playbackRate!==RUNNER_APPROACH_PLAYBACK_RATE)nativeRun.playbackRate=RUNNER_APPROACH_PLAYBACK_RATE;
    };
    const foregroundControls=Array.from(stage.querySelectorAll<HTMLElement>('.hero-kit-slot,.chapter-nav,.stage-note'));
    let focusOpacity=-1, signalDuration=1, field='#0b1010';
    const watchEndpoint=(video:HTMLVideoElement,canvas:HTMLCanvasElement|null,key:string)=>{
      delete el.dataset[key];
      if(mode!=='trigger'||!canvas||typeof video.requestVideoFrameCallback!=='function')return ()=>{};
      let callback=0;
      const sample=(_:number,meta:VideoFrameCallbackMetadata)=>{
        if(meta.mediaTime>=video.duration-1/60-.002){
          const ctx=canvas.getContext('2d',{alpha:false});
          if(ctx){
            canvas.width=originalPacked?originalTransport.pictureWidth:video.videoWidth;
            canvas.height=originalComposited?(originalTransport.pictureHeight??originalTransport.logicalHeight??1080):video.videoHeight;
            if(originalPacked)ctx.drawImage(video,0,originalComposited?(originalTransport.pictureTop??0):0,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
            else ctx.drawImage(video,0,0);
            el.dataset[key]='true';
            if(key==='heldApproach')topazRenderer?.endpoint(canvas);
            return;
          }
        }
        callback=video.requestVideoFrameCallback(sample);
      };
      callback=video.requestVideoFrameCallback(sample);
      return ()=>video.cancelVideoFrameCallback(callback);
    };
    const stopHoldA=watchEndpoint(approach,approachHold.current,'heldApproach');
    // A healthy endpoint remains on the surface that actually presented F299.
    // Avoid promoting a differently sampled PNG/canvas at the instant of rest.
    const retainEndpoint = (sampled:boolean) => {
      el.dataset.endpointSurface=sampled?'frames':'video';
      el.style.setProperty('--arc-still','0');
      // An ended event can prove actual299 before a lagging terminal rVFC
      // reaches watchEndpoint. Capture that proved, paused final surface once
      // for the safety underlay; it never replaces the healthy video owner.
      if(originalComposited&&!sampled&&el.dataset.heldApproach!=='true'
        &&el.dataset.arcPixelVerifiedEndpoint==='forward:299'&&!approach.seeking&&originalBridge?.endpointFrame(false)===299){
        const hold=approachHold.current,ctx=hold?.getContext('2d',{alpha:false});
        if(hold&&ctx)try{
          hold.width=originalTransport.pictureWidth;hold.height=originalTransport.pictureHeight??originalTransport.logicalHeight??1080;
          ctx.drawImage(approach,0,originalTransport.pictureTop??0,hold.width,hold.height,0,0,hold.width,hold.height);
          el.dataset.heldApproach='true';el.dataset.heldApproachSourceFrame='299';
        }catch{/* A failed safety copy cannot replace or invalidate the native endpoint. */}
      }
    };
    const paintForeground=(signalExit:number)=>{
      const opacity=runnerForegroundOpacity(signalExit);
      if(opacity===focusOpacity)return;
      stage.style.setProperty('--run-foreground',String(opacity));
      if((opacity===0)!==(focusOpacity===0)){
        foregroundControls.forEach(node=>{node.inert=opacity===0;node.setAttribute('aria-hidden',String(opacity===0));});
      }
      focusOpacity=opacity;
    };
    const returnLead = (now:number) => {
      if (!mobileFocus || !leadSeconds) return false;
      if (!leadReturnStart) {leadReturnStart=now;leadReturnFrom=leadSeconds;}
      leadSeconds = Math.max(0, leadReturnFrom - (now-leadReturnStart)/1000);
      if (leadSeconds) {schedule();return true;}
      leadStart=0; leadReturnStart=0;
      return false;
    };
    const watchFocus=(video:HTMLVideoElement,reversing:boolean)=>{
      if(mode!=='trigger'||typeof video.requestVideoFrameCallback!=='function')return ()=>{};
      let callback=0,active=true;
      const request=()=>{
        const sourceEpoch=packedSourceEpochs.get(video)??0;
        callback=video.requestVideoFrameCallback((_:number,meta:VideoFrameCallbackMetadata)=>{
          if(!active)return;
          if(originalComposited&&sourceEpoch!==(packedSourceEpochs.get(video)??0)){request();return;}
          if(originalPacked){
            const previous=packedPresentations.get(video);
            const nativeFrame=Math.max(0,Math.min(RUNNER_APPROACH_LAST_FRAME,Math.round(meta.mediaTime*60)));
            packedPresentations.set(video,{serial:(previous?.serial??0)+1,
              sourceFrameHint:reversing?RUNNER_APPROACH_LAST_FRAME-nativeFrame:nativeFrame,presentedAt:performance.now()});
          }
          if(cut && !nativeState.sampled && (nativeState.direction==='reverse')===reversing && (nativeState.phase==='hero'||nativeState.phase==='approach')){
            const time = reversing ? Math.max(0,video.duration-1/60-meta.mediaTime) : meta.mediaTime;
            if(focusFrames.current?.hidden!==false)topazRenderer?.use(video);
            paintCameraAt(time/(RUNNER_APPROACH_LAST_FRAME/60),!reversing);
          }
          request();
        });
      };
      request();
      return ()=>{active=false;video.cancelVideoFrameCallback(callback);};
    };
    const startSignals=(now:number)=>{
      const tracked=stage.querySelector<HTMLElement>('[data-tracked-runner]');
      const start=Math.min(Number(tracked?.dataset.signalReveal)||0,Number(tracked?.dataset.signalEnd)||0);
      const resuming=prevExit>0&&(prevExit<1||originalComposited&&prevExit===1);
      if(!resuming)signalDuration=signalTravelMs(start,signalStart.head/24,HERO_ENTRANCE_RATE);
      triggerAt=now-(resuming?prevExit*signalDuration:0);
      returnStart=0;desired=1;leadReturnStart=0;activeGate=-1;lastNativeSample=-1;
      restoreStride();
      // Freeze exactly what is visible on an early gesture, even mid-entrance.
      signalAt(resuming ? prevExit : 0);
    };
    const restoredFocus=watchFocus(approach,false);
    const restoredReverseFocus=reverseA.current?watchFocus(reverseA.current,true):()=>{};
    // A seek/load invalidates a native presentation epoch. These lifecycle
    // listeners never advance the camera or add a media clock; the existing
    // primary rVFC callback supplies the first fresh packet after the change.
    const stopPresentationEpochs=originalComposited?[approach,reverseA.current].flatMap((video,index)=>{
      if(!video)return[];
      const invalidate=()=>{
        packedSourceEpochs.set(video,(packedSourceEpochs.get(video)??0)+1);
        packedPresentations.delete(video);originalBridge?.invalidatePresentation(index===1);
        if(ownerNativeZoom&&index===0){ownerPrimaryAdmission=false;ownerAdmissionAttemptKey='';}
      };
      video.addEventListener('seeking',invalidate);video.addEventListener('loadstart',invalidate);
      return[()=>{video.removeEventListener('seeking',invalidate);video.removeEventListener('loadstart',invalidate);}];
    }):[];

    let entryPresented=false, waitingSince=0, entryBypassed=false;
    let primedDecodeSource='', stopPrimingDecode=()=>{};
    let returnStart=0, returnAmount=0;
    const primeEntry=()=>{
      if(mode!=='trigger'||entryBypassed||entryPresented||approach.readyState<2||approach.seeking)return;
      // A paused decoder can already have presented frame zero before our listeners mount.
      // Reading its decoded image needs no seek or second presentation of the same frame.
      if(approach.currentTime>1/120)return;
      const plate=entryPlate.current;
      const ctx=plate?.getContext('2d',{alpha:false});
      if(!plate||!ctx||!approach.videoWidth||!approach.videoHeight)return;
      plate.width=originalPacked?originalTransport.pictureWidth:approach.videoWidth;
      plate.height=originalComposited?(originalTransport.pictureHeight??originalTransport.logicalHeight??1080):approach.videoHeight;
      try{
        if(originalPacked)ctx.drawImage(approach,0,originalComposited?(originalTransport.pictureTop??0):0,plate.width,plate.height,0,0,plate.width,plate.height);
        else ctx.drawImage(approach,0,0);
      }catch{return;}
      topazRenderer?.use(plate);
      if(topazActive){
        field='rgb('+topazSource.field.join(' ')+')';stage.style.setProperty('--runner-field',field);topazRenderer?.field(field);
        if(registrationMask)registrationMask.field=field;
      }
      if(!topazActive)try{
        const pixel=ctx.getImageData(plate.width-4,3,1,1).data;
        if(Math.max(pixel[0],pixel[1],pixel[2])<35){
          field='rgb('+pixel[0]+' '+pixel[1]+' '+pixel[2]+')';
          stage.style.setProperty('--runner-field',field);
          if(registrationMask)registrationMask.field=field;
          topazRenderer?.field(field);
        }
      }catch{/* The authored ink also works when readback is restricted. */}
      entryPresented=true;primeOwnerAdmission();prepareHeroReturnCover();
      schedule();
    };
    function primeOwnerAdmission(){
      if(!ownerNativeZoom||!originalBridge)return false;
      if(ownerPrimaryAdmission)return true;
      if(cut||approach.seeking||approach.readyState<2||!approach.paused)return false;
      const key=[approach.currentSrc,packedSourceEpochs.get(approach)??0,approach.currentTime,approach.readyState].join('|');
      if(key===ownerAdmissionAttemptKey)return false;
      ownerAdmissionAttemptKey=key;
      ownerPrimaryAdmission=originalBridge.ready(false);
      el.dataset.ownerPrimaryEntryPixelReady=String(ownerPrimaryAdmission);
      return ownerPrimaryAdmission;
    }
    const wakeEntryDecoder=()=>{
      // iOS may preload only metadata for a hidden, paused video. Local Blob
      // bytes do not imply a decoded first frame; ask for playback before
      // testing readiness, then park the hidden decoder back at frame zero.
      const source=approach.currentSrc||approach.getAttribute('src');
      if(!source||approach.error||approach.readyState>=2||primedDecodeSource===source)return;
      primedDecodeSource=source;
      let active=true;
      const settled=()=>{
        if(!active)return;
        active=false;
        approach.removeEventListener('loadeddata',settled);
        if(!cut){
          approach.pause();
          if(approach.currentTime>1/120)try{approach.currentTime=0;}catch{}
          primeEntry();
        }
        schedule();
      };
      stopPrimingDecode();
      stopPrimingDecode=()=>{active=false;approach.removeEventListener('loadeddata',settled);};
      approach.addEventListener('loadeddata',settled,{once:true});
      try{void approach.play().then(settled,settled);}catch{settled();}
    };
    const bypassUnreadyEntry=(reason='entry-unready')=>{
      // reset() synchronously emits hero. Close the return transaction first
      // so a missing cover cannot recurse through reset/bypass/reset.
      if(entryBypassed)return;
      entryBypassed=true;returningToRun=false;desired=0;clearOwnerCapturePending();clearOwnerPrelude();
      nativeState={phase:'hero',progress:0};
      cancelHeroReturnCover(false);
      if(originalPacked){
        el.dataset.arcRecoveryReason=reason;
        el.dataset.arcRecoveryTrace=(new Error('Packed runner recovery').stack??'').slice(0,1800);
      }
      restoreOpeningRunway();
      stopPrimingDecode();
      approach.pause();
      touch=null;
      trigger?.reset();
      cameraFrames?.dispose();
      setCut(false);
      signalAt(-1);
      el.dataset.arcBeat='hero';el.dataset.arcEntryRecovery='static';
      if(masthead){masthead.inert=false;masthead.removeAttribute('data-runner-hidden');}
      if(controls.current){controls.current.dataset.active='false';controls.current.inert=true;}
      onBypass?.(true);
    };
    const signalAt = (requestedAmount:number) => {
      const amount=ownerPrelude&&ownerPrelude.phase!=='waiting'?1:requestedAmount;
      if(mode==='trigger')paintForeground(amount);
      if (amount===prevExit || (amount!==1 && Math.abs(amount-prevExit)<.0001)) return;
      const target = stage.querySelector('[data-tracked-runner]');
      if (!target) return;
      target.dispatchEvent(new CustomEvent('eva-runner-reverse', {detail: amount < 0 ? null : amount}));
      prevExit=amount;
    };
    const signal = (p:number) => signalAt(p < .015 ? -1 : step(p, .025, .24));
    function prepareHeroReturnCover(){
      const cover=heroReturnViewport.current,plate=ownerNativeZoom?ownerHeroPlate:entryPlate.current;
      if(!originalComposited||!cover||!plate||(!ownerNativeZoom&&!entryPresented)||!plate.width||!plate.height||ownerNativeZoom&&!ownerHeroCapture)return false;
      const pose=runnerOriginalCameraPose(0,cameraLayout());
      const ratio=Math.max(1,Math.min(devicePixelRatio||1,2,2160/layout.w,3840/layout.h));
      const key=[layout.w,layout.h,pose.x,pose.y,pose.rawScale,ratio,plate.width,plate.height,ownerHeroCapture,ownerHeroProjection?.scale,ownerHeroProjection?.left,ownerHeroProjection?.top].join('|');
      if(key===heroReturnCacheKey)return true;
      const draw=(target:HTMLCanvasElement)=>{
        const ctx=target.getContext('2d',{alpha:false});if(!ctx)return false;
        target.width=Math.round(layout.w*ratio);target.height=Math.round(layout.h*ratio);
        ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='rgb('+originalSource.field.join(' ')+')';ctx.fillRect(0,0,layout.w,layout.h);
        const heroProjection=ownerHeroProjection??baseHeroProjection();
        const scale=ownerNativeZoom?heroProjection.scale:pose.rawScale;
        const x=ownerNativeZoom?heroProjection.left:pose.x,y=ownerNativeZoom?heroProjection.top:pose.y;
        ctx.setTransform(ratio*scale,0,0,ratio*scale,ratio*x,ratio*y);
        ctx.drawImage(plate,0,0);ctx.setTransform(1,0,0,1,0,0);
        target.dataset.source=ownerNativeZoom?`actual-hero-frame-${ownerHeroCapturedFrame}`:'entry-a0-gate-16';
        target.dataset.projection=[x,y,scale].join(',');
        target.dataset.backingBytes=String(target.width*target.height*4);target.dataset.prepared='true';
        return true;
      };
      if(!draw(cover))return false;
      if(ownerNativeZoom&&ownerEntryViewport.current)draw(ownerEntryViewport.current);
      heroReturnCacheKey=key;return true;
    }
    const heroSourceIdentity=(video:HTMLVideoElement)=>String(video.currentSrc??'')+'\n'+String(video.src??'');
    function requestOwnerCanonicalSeek(lock:HeroPoseLock){
      const video=lock.video,fingerprint=ownerHeroFingerprint;
      if(!ownerNativeZoom||!heroReturnCover||!fingerprint||lock!==heroReturnPoseLock
        ||lock.epoch!==heroReturnEpoch||heroSourceIdentity(video)!==lock.source||fingerprint.source!==lock.source
        ||!video.paused||performance.now()-heroReturnAt>=1600||(lock.canonicalSeekCount??0)>=3)return false;
      const hint=lock.canonicalHintFrame??fingerprint.frame;
      lock.canonicalHintFrame=hint;
      const offset=[0,1,-1][lock.canonicalSeekCount??0];
      const candidate=ownerHeroVerifiedFrame??(hint+offset+300)%300;
      lock.canonicalFrameCandidate=candidate;
      lock.canonicalSeekCount=(lock.canonicalSeekCount??0)+1;
      el.dataset.ownerHeroCanonicalSeekCycles=String(lock.canonicalSeekCount);el.dataset.ownerHeroCanonicalCandidateFrame=String(candidate);
      const cover=heroReturnViewport.current;if(cover){cover.style.transition='none';cover.style.opacity='.999';}
      const source=lock.source,current=((Math.round(video.currentTime*60)%300)+300)%300;
      let away=(candidate+15)%300;
      const distance=Math.min((away-current+300)%300,(current-away+300)%300);
      if(distance<4)away=(candidate+30)%300;
      const seekHop=(frame:number,final:boolean):boolean=>{
        if(heroReturnPoseLock!==lock||heroSourceIdentity(video)!==source||!video.paused
          ||performance.now()-heroReturnAt>=1600)return false;
        if(heroReturnCallback)video.cancelVideoFrameCallback?.(heroReturnCallback);heroReturnCallback=0;
        lock.stopCanonicalSeek?.();
        lock.epoch=++heroReturnEpoch;lock.receipt=null;lock.canonicalSeekSettled=false;ownerRasterAttemptKey='';
        heroReturnSeekAt=performance.now();heroReturnStage='native';
        el.dataset.nativeHeroReturnStatus=final?'canonical-paused-seek':'canonical-away-seek';
        el.dataset.ownerHeroCanonicalSeeks=String(Number(el.dataset.ownerHeroCanonicalSeeks??0)+1);
        el.dataset.ownerHeroCanonicalSeekSettled='false';
        const epoch=lock.epoch;
        const settled=()=>{
          const state={epoch,lockEpoch:lock.epoch,currentEpoch:heroReturnEpoch,sameLock:heroReturnPoseLock===lock,
            sourceSame:heroSourceIdentity(video)===source,pausedBefore:video.paused,paused:video.paused,seeking:video.seeking,currentTime:video.currentTime,requestedFrame:frame,final,reclaimedPause:false};
          if(state.sameLock&&state.lockEpoch===epoch&&state.currentEpoch===epoch&&state.sourceSame&&!state.seeking&&!state.paused){
            // play() can win the property race before its queued play event
            // reaches holdPlay. This genuine owned seeked receipt may reclaim
            // the pause synchronously instead of waiting for another event.
            lock.ownedPause=true;video.pause();state.reclaimedPause=true;
            state.paused=video.paused;state.seeking=video.seeking;
            el.dataset.ownerHeroSeekReclaimedPause=String(Number(el.dataset.ownerHeroSeekReclaimedPause??0)+1);
          }
          el.dataset.ownerHeroSeekEventCount=String(Number(el.dataset.ownerHeroSeekEventCount??0)+1);
          el.dataset.ownerHeroSeekEventState=JSON.stringify(state);
          const ignored=!state.sameLock?'lock-replaced':state.lockEpoch!==epoch?'lock-epoch-changed':state.currentEpoch!==epoch?'return-epoch-changed':!state.sourceSame?'source-changed':!state.paused?'native-playing':state.seeking?'native-still-seeking':'';
          el.dataset.ownerHeroSeekEventIgnoredReason=ignored;
          if(ignored)return;
          // A queued older seeked can arrive while this owned hop is still
          // seeking. Keep listening until the valid event actually settles.
          video.removeEventListener('seeked',settled);lock.stopCanonicalSeek=undefined;
          if(!final){
            el.dataset.ownerHeroCanonicalAwaySettled='true';
            if(!seekHop(candidate,true))bypassUnreadyEntry('native-hero-canonical-seek-unavailable');
            return;
          }
          lock.canonicalSeekSettled=true;el.dataset.ownerHeroCanonicalSeekSettled='true';schedule();
        };
        // A genuine different-frame hop ensures this is a real decoder seek,
        // rather than waiting for an event from a redundant same-frame setter.
        video.addEventListener('seeked',settled);
        lock.stopCanonicalSeek=()=>video.removeEventListener('seeked',settled);
        try{video.currentTime=(frame+.25)/60;}catch{lock.stopCanonicalSeek();lock.stopCanonicalSeek=undefined;return false;}
        schedule();return true;
      };
      return seekHop(away,false);
    }
    function releaseHeroPoseLock(restorePlayback:boolean){
      const lock=heroReturnPoseLock;if(!lock)return;
      heroReturnPoseLock=null;lock.stopCanonicalSeek?.();lock.video.removeEventListener('play',lock.holdPlay);
      el.dataset.nativeHeroReturnPoseLocked='false';
      const latest=stage?.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
      const ownerPaused=Boolean(stage?.querySelector('.runner-pause[aria-pressed="true"]'));
      if(restorePlayback&&lock.ownedPause&&!cut&&!document.hidden&&latest===lock.video
        &&lock.epoch===heroReturnEpoch&&heroSourceIdentity(lock.video)===lock.source&&!ownerPaused){
        el.dataset.nativeHeroReturnResumeRequested='true';
        try{void lock.video.play().catch(()=>{/* The actual matched paused image remains readable if autoplay is unavailable. */});}catch{}
      }
    }
    function cancelHeroReturnCover(restorePlayback=true){
      if(heroReturnCallback)heroReturnVideo?.cancelVideoFrameCallback?.(heroReturnCallback);
      releaseHeroPoseLock(restorePlayback);
      ++heroReturnEpoch;
      heroReturnCallback=0;heroReturnVideo=null;heroReturnCover=false;heroReturnAt=0;heroReturnSeekAt=-Infinity;heroReturnStage='idle';
      heroReturnPendingIntent=null;
      for(const id of heroReturnPaints)cancelAnimationFrame(id);heroReturnPaints.clear();
      clearTimeout(heroReturnFadeTimer);heroReturnFadeTimer=undefined;heroReturnFadeAt=0;
      const cover=heroReturnViewport.current;if(cover){cover.style.transition='none';cover.style.opacity='0';}
      el.dataset.nativeHeroReturnCover='false';
    }
    cancelHeroReturn.current=()=>{cancelHeroReturnCover(false);clearOwnerPrelude();};
    const afterHeroReturnPaints=(committed:number,done:()=>void)=>{
      const epoch=heroReturnEpoch;
      const next=(remaining:number)=>{
        const id=requestAnimationFrame(()=>{
          heroReturnPaints.delete(id);if(epoch!==heroReturnEpoch||!heroReturnCover)return;
          if(remaining>0)next(remaining-1);else done();
        });heroReturnPaints.add(id);
      };
      // The first callback precedes a paint. One additional callback proves
      // that a whole rendered frame has elapsed before any source mutation.
      next(committed);
    };
    const finishHeroReturnCover=()=>{
      const returnAt=heroReturnAt||performance.now(),pending=heroReturnPendingIntent,freshStarted=triggerAt!==0&&triggerAt>=heroReturnAt;
      cancelHeroReturnCover();
      if(ownerPreludeEnabled&&ownerPrelude?.phase==='grown'){
        ownerPrelude.phase='returning';ownerPrelude.returnAt=performance.now();ownerPrelude.returnFrom=ownerPrelude.fraction;ownerPrelude.focusReturnFrom=ownerFocusFraction;
        ownerPreludeIntent=pending;rearmAfter=returnAt;signalReturnAt=0;
        el.dataset.nativeHeroReturnStatus='presented';last=-1;schedule();return;
      }
      if((pending||freshStarted)&&onPinnedStage()&&!location.hash){
        rearmAfter=signalReturnAt=0;delete el.dataset.arcReturned;
        if(pending&&!freshStarted)intent(pending.amount,pending.began);
      }else{rearmAfter=returnAt;signalReturnAt=performance.now();}
      el.dataset.nativeHeroReturnStatus='presented';last=-1;schedule();
    };
    const settleHeroReturnCover=()=>{
      const cover=heroReturnViewport.current;if(!cover||heroReturnStage!=='native')return;
      heroReturnStage='settling';el.dataset.nativeHeroReturnStatus='settling';
      cover.style.transition='none';cover.style.opacity='.999';
      afterHeroReturnPaints(2,()=>{
        const lock=heroReturnPoseLock;
        if(!lock||lock.epoch!==heroReturnEpoch||stage.querySelector('[data-tracked-runner] video')!==lock.video
          ||heroSourceIdentity(lock.video)!==lock.source||!lock.video.paused||lock.video.seeking){bypassUnreadyEntry('native-hero-pose-lock-changed');return;}
        const fingerprint=ownerHeroFingerprint,receipt=lock.receipt,video=lock.video;
        const eligibleOwnerReceipt=ownerNativeZoom&&receipt&&fingerprint
          &&(receipt.proof==='native-raster-byte-identical-paused'||receipt.proof.startsWith('native-rvfc'))
          &&(receipt.pixelFrame??Math.round(receipt.mediaTime*60)%300)===(ownerHeroVerifiedFrame??fingerprint.frame)
          &&fingerprint.source===lock.source&&fingerprint.width===video.videoWidth&&fingerprint.height===video.videoHeight;
        if(eligibleOwnerReceipt){
          // The explicit paused seek flushes queued playback. Check actual
          // pixels again after warm paints even if its clock did not move.
          const pixels=readOwnerRaster(video);
          const same=Boolean(pixels&&pixels.length===fingerprint.pixels.length&&pixels.every((value,index)=>value===fingerprint.pixels[index]));
          const boundedClock=Math.abs(video.currentTime-receipt.pausedTime)<=1/60;
          el.dataset.ownerHeroRasterSettlementMatch=String(same);
          if(!same||!boundedClock||!lock.canonicalSeekSettled){
            if(requestOwnerCanonicalSeek(lock))return;
            bypassUnreadyEntry('native-hero-canonical-pixels-changed');return;
          }
          if(Math.abs(video.currentTime-lock.pausedTime)>.001){
            if(performance.now()-heroReturnAt>=1600){bypassUnreadyEntry('native-hero-pose-settlement-timeout');return;}
            lock.pausedTime=video.currentTime;receipt.pausedTime=video.currentTime;
            receipt.proof='native-raster-byte-identical-paused';receipt.pixelFrame=ownerHeroVerifiedFrame??fingerprint.frame;receipt.pixelSource=fingerprint.source;
            el.dataset.nativeHeroReturnPoseProof=receipt.proof;el.dataset.nativeHeroReturnPoseActualFrame=String(receipt.pixelFrame);
            el.dataset.ownerHeroRasterSettlementRetries=String(Number(el.dataset.ownerHeroRasterSettlementRetries??0)+1);
            heroReturnStage='native';settleHeroReturnCover();return;
          }
        }else if(Math.abs(video.currentTime-lock.pausedTime)>.001){
          bypassUnreadyEntry('native-hero-pose-lock-changed');return;
        }
        heroReturnStage='fading';el.dataset.nativeHeroReturnStatus='fading';
        heroReturnFadeAt=performance.now();
        cover.style.transition='opacity 80ms linear';cover.style.opacity='0';
        heroReturnFadeTimer=setTimeout(()=>afterHeroReturnPaints(1,finishHeroReturnCover),120);
      });
    };
    const fadeCommitted=(event:TransitionEvent)=>{
      if(event.target!==heroReturnViewport.current||event.propertyName!=='opacity'||heroReturnStage!=='fading'
        ||performance.now()-heroReturnFadeAt<80)return;
      clearTimeout(heroReturnFadeTimer);heroReturnFadeTimer=undefined;
      afterHeroReturnPaints(1,finishHeroReturnCover);
    };
    heroReturnViewport.current?.addEventListener('transitionend',fadeCommitted);
    const beginHeroReturnTransaction=(kind:'top'|'reverse',commit:()=>void)=>{
      cancelHeroReturnCover();
      if(!prepareHeroReturnCover()){bypassUnreadyEntry('native-hero-return-cover-unavailable');return;}
      heroReturnCover=true;heroReturnAt=performance.now();heroReturnStage='cover-paint';
      const cover=heroReturnViewport.current!;cover.style.transition='none';cover.style.opacity='1';
      el.dataset.nativeHeroReturnCover='true';el.dataset.nativeHeroReturnStatus='cover-paint';
      el.dataset.nativeHeroReturnKind=kind;el.dataset.nativeHeroReturnPresentedFrame='';el.dataset.nativeHeroReturnAcquireFrame='';
      if(ownerNativeZoom){el.dataset.ownerHeroCanonicalSeeks='0';el.dataset.ownerHeroCanonicalSeekCycles='0';el.dataset.ownerHeroCanonicalAwaySettled='false';}
      el.dataset.nativeHeroReturnNativeReady='false';el.dataset.nativeHeroReturnCoverCommitted='false';
      el.dataset.nativeHeroReturnPoseLocked='false';el.dataset.nativeHeroReturnPoseActualFrame='';
      el.dataset.nativeHeroReturnPoseProof='';el.dataset.nativeHeroReturnResumeRequested='false';
      afterHeroReturnPaints(1,()=>{
        const epoch=heroReturnEpoch;
        heroReturnStage='native';el.dataset.nativeHeroReturnStatus='waiting-native';
        el.dataset.nativeHeroReturnCoverCommitted='true';commit();
        // The opaque frame protected reset. Unocclude the underlying hero
        // now, so its compositor can present the native frame we must prove.
        // Waiting for rVFC before this step can otherwise wait on itself.
        if(heroReturnCover&&heroReturnEpoch===epoch&&heroReturnStage==='native'&&heroReturnViewport.current)
          heroReturnViewport.current.style.opacity='.999';
        schedule();
      });schedule();
    };
    const pollHeroReturn=(now:number)=>{
      if(!heroReturnCover)return;
      if((heroReturnStage==='cover-paint'||heroReturnStage==='native')&&now-heroReturnAt>1600){bypassUnreadyEntry('native-hero-return-timeout');return;}
      if(heroReturnStage!=='native')return;
      const video=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
      if(video!==heroReturnVideo||video&&heroReturnPoseLock&&heroReturnPoseLock.source!==heroSourceIdentity(video)){
        ++heroReturnEpoch;
        if(heroReturnCallback)heroReturnVideo?.cancelVideoFrameCallback?.(heroReturnCallback);
        releaseHeroPoseLock(false);
        heroReturnCallback=0;heroReturnVideo=video;heroReturnSeekAt=-Infinity;
      }
      const ownerPaused=Boolean(stage.querySelector('.runner-pause[aria-pressed="true"]'));
      const locked=heroReturnPoseLock?.video===video;
      if(!video||video.error||video.readyState<2&&!video.seeking||!ownerNativeZoom&&video.paused&&!ownerPaused&&!locked)return;
      let gate=ownerNativeZoom?(heroReturnPoseLock?.canonicalFrameCandidate??ownerHeroVerifiedFrame??ownerHeroCapturedFrame??gateFrames[Math.max(0,activeGate)]):gateFrames[Math.max(0,activeGate)];
      const opacity=Number(getComputedStyle(video).opacity);
      if(opacity!==1)return;
      const acceptPose=()=>{
        const lock=heroReturnPoseLock,receipt=lock?.receipt;
        if(!lock||!receipt||lock.epoch!==heroReturnEpoch||lock.video!==video
          ||stage.querySelector('[data-tracked-runner] video')!==video||heroSourceIdentity(video)!==lock.source
          ||video.seeking||!video.paused||(receipt.pixelFrame??Math.round(receipt.mediaTime*60)%300)!==gate
          ||Number(getComputedStyle(video).opacity)!==1)return false;
        if(ownerNativeZoom&&(!(lock.canonicalSeekCount??0)||!lock.canonicalSeekSettled||ownerHeroVerifiedFrame===null||receipt.pixelFrame!==ownerHeroVerifiedFrame))return false;
        if(receipt.pixelFrame!==undefined&&(!ownerNativeZoom||receipt.pixelSource!==lock.source
          ||ownerHeroFingerprint?.source!==lock.source||ownerHeroVerifiedFrame!==receipt.pixelFrame))return false;
        const pausedTime=video.currentTime,lower=Math.ceil(gate*1e6/60)/1e6,upper=Math.floor((gate+1)*1e6/60)/1e6;
        // A genuine16 can precede seeked. Its official paused clock may settle
        // inside that same frame; the warm paints still require 1 ms stability.
        if(Math.abs(pausedTime-receipt.pausedTime)>.001
          &&!(pausedTime>=lower&&pausedTime<upper))return false;
        if(heroReturnCallback)video.cancelVideoFrameCallback?.(heroReturnCallback);heroReturnCallback=0;
        lock.pausedTime=pausedTime;
        el.dataset.nativeHeroReturnPresentedFrame=String(gate);el.dataset.nativeHeroReturnNativeReady='true';
        el.dataset.nativeHeroReturnPoseActualFrame=String(receipt.pixelFrame??Math.round(receipt.mediaTime*60)%300);el.dataset.nativeHeroReturnPoseProof=receipt.proof;
        settleHeroReturnCover();return true;
      };
      if(acceptPose()||(!ownerNativeZoom&&heroReturnPoseLock?.receipt))return;
      const ownPause=()=>{
        const owned:HeroPoseLock={video,source:heroSourceIdentity(video),epoch:++heroReturnEpoch,ownedPause:!video.paused||ownerNativeZoom&&!ownerPaused,pausedTime:video.currentTime,receipt:null as HeroPoseReceipt|null,holdPlay:()=>{}};
        owned.holdPlay=()=>{
          if(heroReturnPoseLock===owned&&heroReturnCover){owned.ownedPause=true;video.pause();}
        };
        heroReturnPoseLock=owned;video.addEventListener('play',owned.holdPlay);video.pause();
        el.dataset.nativeHeroReturnPoseLocked='true';el.dataset.nativeHeroReturnStatus='locking-pose';
        return owned;
      };
      const proveOwnerRaster=()=>{
        const fingerprint=ownerHeroFingerprint;
        if(!ownerNativeZoom||!fingerprint||video.seeking||video.readyState<2
          ||fingerprint.source!==heroSourceIdentity(video)
          ||fingerprint.width!==video.videoWidth||fingerprint.height!==video.videoHeight)return false;
        const lock=heroReturnPoseLock;
        if(!lock||!(lock.canonicalSeekCount??0)||!lock.canonicalSeekSettled
          ||lock.video!==video||lock.epoch!==heroReturnEpoch||!video.paused||lock.source!==fingerprint.source)return false;
        const key=[lock.epoch,lock.source,video.currentTime,video.videoWidth,video.videoHeight].join('|');
        if(key===ownerRasterAttemptKey)return false;
        ownerRasterAttemptKey=key;
        const pixels=readOwnerRaster(video);
        const identical=Boolean(pixels&&pixels.length===fingerprint.pixels.length&&pixels.every((value,index)=>value===fingerprint.pixels[index]));
        el.dataset.ownerHeroRasterReturnMatch=String(identical);
        if(!identical){
          // A live draw can expose the neighboring decoded texture to the
          // rVFC hint. Search only actual paused source frames; no pixel
          // tolerance, generated image or relabeled metadata can admit it.
          if(requestOwnerCanonicalSeek(lock))return true;
          bypassUnreadyEntry('native-hero-canonical-pixels-unmatched');return true;
        }
        const verified=lock.canonicalFrameCandidate??gate;
        ownerHeroVerifiedFrame=verified;ownerHeroCapturedFrame=verified;gate=verified;
        el.dataset.ownerHeroRasterVerifiedFrame=String(verified);el.dataset.ownerHeroCaptureFrame=String(verified);
        if(heroReturnViewport.current)heroReturnViewport.current.dataset.source=`actual-hero-frame-${verified}-pixel-verified`;
        // The source frame label is refined ONLY after its actual paused
        // texture matches all immutable entry bytes, never from its clock.
        lock.receipt={mediaTime:video.currentTime,pausedTime:video.currentTime,proof:'native-raster-byte-identical-paused',pixelFrame:verified,pixelSource:fingerprint.source};
        el.dataset.nativeHeroReturnAcquireFrame=String(verified);
        return acceptPose();
      };
      if(proveOwnerRaster())return;
      const watch=()=>{
        if(heroReturnCallback||typeof video.requestVideoFrameCallback!=='function')return;
        const epoch=heroReturnEpoch,source=heroSourceIdentity(video);
        heroReturnCallback=video.requestVideoFrameCallback((_,meta)=>{
        if(epoch!==heroReturnEpoch||!heroReturnCover||heroReturnStage!=='native'||video!==heroReturnVideo)return;
        heroReturnCallback=0;
        if(source!==heroSourceIdentity(video)){schedule();return;}
        const actual=Math.round(meta.mediaTime*60)%300;
        const latest=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
        const remainsOwnerPaused=Boolean(stage.querySelector('.runner-pause[aria-pressed="true"]'));
        const lock=heroReturnPoseLock;
        if(lock&&lock.video===video&&lock.epoch===epoch&&lock.source===heroSourceIdentity(video)){
          if(latest===video&&video.paused&&Number(getComputedStyle(video).opacity)===1&&actual===gate){
            el.dataset.nativeHeroReturnAcquireFrame=String(actual);
            lock.receipt={mediaTime:meta.mediaTime,pausedTime:video.currentTime,proof:ownerNativeZoom?`native-rvfc-seek${gate}-paused`:'native-rvfc-seek16-paused'};
            if(!acceptPose())schedule();
          }else{watch();schedule();}
        }else if(latest===video&&(!video.paused||remainsOwnerPaused)&&Number(getComputedStyle(video).opacity)===1
          &&(actual===gate||actual===gate+1&&!video.seeking)){
          const owned=ownPause(),pauseTime=owned.pausedTime;
          el.dataset.nativeHeroReturnAcquireFrame=String(actual);
          // This just-presented16 is already the required native proof. Pause
          // it synchronously; a redundant seek can suppress another rVFC on
          // an unchanged paused surface and create a false readiness timeout.
          if(actual===gate&&video.paused&&heroReturnPoseLock===owned
            &&owned.epoch===heroReturnEpoch&&stage.querySelector('[data-tracked-runner] video')===video
            &&heroSourceIdentity(video)===owned.source){
            owned.receipt={mediaTime:meta.mediaTime,pausedTime:pauseTime,proof:ownerNativeZoom?`native-rvfc${gate}-synchronous-pause`:'native-rvfc16-synchronous-pause'};
            if(!acceptPose())schedule();return;
          }
          seekPose();
        }else{watch();schedule();}
        });
      };
      const seekPose=()=>{
        if(heroReturnCallback)video.cancelVideoFrameCallback?.(heroReturnCallback);heroReturnCallback=0;
        if(!heroReturnPoseLock)ownPause();
        ++heroReturnEpoch;
        if(heroReturnPoseLock){heroReturnPoseLock.epoch=heroReturnEpoch;heroReturnPoseLock.receipt=null;}
        heroReturnSeekAt=now;
        // Invalidate pre-seek receipts, then watch even while seeking so a
        // genuine16 before seeked survives until its paused clock is stable.
        try{video.currentTime=(gate+.25)/60;}catch{schedule();return;}
        watch();
      };
      if(ownerNativeZoom){
        const lock=heroReturnPoseLock??ownPause();
        if(!(lock.canonicalSeekCount??0)&&!requestOwnerCanonicalSeek(lock)){bypassUnreadyEntry('native-hero-canonical-seek-unavailable');return;}
        watch();return;
      }
      const frame=Math.round(video.currentTime*60)%300;
      if(!locked&&!video.seeking&&(frame<gate||frame>gate+1)&&now-heroReturnSeekAt>160){seekPose();return;}
      watch();
    };
    const setCut = (on: boolean, at = .26, time?: number) => {
      if(!on)clearOwnerCapturePending();
      if (cut===on) return;
      if(on&&heroReturnCover)cancelHeroReturnCover(false);
      if(on&&ownerNativeZoom){
        const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
        if(!native||!captureOwnerHero(native,time??native.currentTime)){
          if(!native)el.dataset.ownerHeroCaptureFailure='native-element-pending';
          ownerCapturePending??={at,start:performance.now()};
          el.dataset.ownerHeroCaptureWaiting='true';
          if(performance.now()-ownerCapturePending.start>=1600){bypassUnreadyEntry('owner-hero-capture-timeout');return;}
          schedule();return;
        }
        clearOwnerCapturePending();el.dataset.ownerHeroCaptureWaiting='false';
        // The single gate bitmap is only reverse/recovery evidence. Forward
        // focus resolves between TWO MOVING native surfaces, never this still.
        ownerLiveHandoff=true;el.dataset.ownerLiveHandoff='true';
        if(ownerFilm){ownerFilm.style.zIndex='11';ownerFilm.style.opacity='1';}
        ownerLiveVideo=native;ownerLiveStartMedia=ownerLiveMedia=time??native.currentTime;
        const watchLive=()=>{
          if(!ownerLiveHandoff||!ownerLiveVideo)return;
          ownerLiveCallback=ownerLiveVideo.requestVideoFrameCallback((_,meta)=>{
            ownerLiveCallback=0;ownerLiveMedia=meta.mediaTime;
            if(ownerLiveHandoff){paintOwnerLiveProjection();watchLive();}
          });
        };
        if(typeof native.requestVideoFrameCallback==='function')watchLive();
        if(native.paused)void native.play().catch(()=>{finishOwnerLiveHandoff();});
      }
      cut=on;
      if(!on){finishOwnerLiveHandoff();if(ownerEntryViewport.current)ownerEntryViewport.current.style.opacity='0';}
      if(mode==='trigger'&&!on){
        // The return lead can leave update() before its normal paint. Release
        // this opaque surface with the cut so it cannot hide the running hero.
        el.style.setProperty('--arc-show','0');
        el.dataset.paintedCut='false';
      }
      if(on && mode==='trigger' && !entryPresented){
        // A failed native decoder still has the same authored field as its
        // already-prepared alpha frame bank. Do not retain the hero's ink.
        field='rgb('+(originalActive?originalSource.field:supportLayout.field).join(' ')+')';
        stage.style.setProperty('--runner-field',field);
        if(registrationMask)registrationMask.field=field;
      }
      restoreStride();
      // ResizeObserver keeps this geometry current. Rebuilding the aperture
      // and reading layout here can stall the exact stride handoff on WebKit.
      cutAt=on?at:.26;
      if(mode==='scroll')root.style.setProperty('--runner-scroll-span',scrollArcTrack(on?at:.24).toFixed(4));
      if(time!==undefined) el.dataset.arcHandoff=time.toFixed(3);
      else delete el.dataset.arcHandoff;
      el.dataset.arcCut = cut ? 'live' : 'original';
      stage.dispatchEvent(new Event('eva-arc-cut'));
    };
    const retryOwnerCapture=()=>{
      const pending=ownerCapturePending;if(!pending)return;
      if(performance.now()-pending.start>=1600){bypassUnreadyEntry('owner-hero-capture-timeout');return;}
      const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
      if(native!==ownerCaptureVideo){
        if(ownerCaptureCallback)ownerCaptureVideo?.cancelVideoFrameCallback?.(ownerCaptureCallback);
        ownerCaptureCallback=0;ownerCaptureVideo=native;
      }
      if(native&&native.readyState>=2&&!native.seeking&&native.paused){setCut(true,pending.at,native.currentTime);}
      else if(native&&typeof native.requestVideoFrameCallback==='function'){
        if(!ownerCaptureCallback)ownerCaptureCallback=native.requestVideoFrameCallback((_,meta)=>{
          ownerCaptureCallback=0;
          if(ownerCapturePending&&!cut&&!entryBypassed)setCut(true,ownerCapturePending.at,meta.mediaTime);
          schedule();
        });
      }else if(native&&native.readyState>=2&&!native.seeking)setCut(true,pending.at,native.currentTime);
      if(ownerCapturePending)schedule();
    };
    const scrollToOpening = () => {
      internalTopScroll = Math.abs(scrollY - layout.top) > 1;
      window.scrollTo({top:layout.top,behavior:'instant'});
    };
    const resetAtTopNow = () => {
      restoreOpeningRunway();
      const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
      if (nativeCb) native?.cancelVideoFrameCallback?.(nativeCb);
      nativeCb=0;
      cameraPresentedProgress=0;
      originalBridge?.reset();originalBridgeBlocked=false;originalBridgeWaitAt=0;originalPreparedGate=originalBridge?0:-1;
      originalBridge?.prepare(gateFrames[0]);
      ownerPrimaryAdmission=false;ownerAdmissionAttemptKey='';
      presentedReading=reverseReading=runnerQuestionReading(-1);
      returningToRun=false;
      rearmAfter=signalReturnAt=triggerAt=questionAt=readingAt=evidenceAt=0;
      leadSeconds=leadStart=leadReturnStart=leadReturnFrom=0;
      returnStart=returnAmount=waitingSince=closingShutterAt=0;
      desired=0;
      gateRun=null;
      activeGate=lastNativeSample=-1;
      const coveredTop=originalComposited&&heroReturnCover&&el.dataset.nativeHeroReturnKind==='top';
      if(!(coveredTop&&touch&&touch.started>=heroReturnAt))touch=null;
      if(!coveredTop){wheelAccum=0;wheelAt=-Infinity;}
      for (const node of [el,visual,stalledCover.current]) {
        node?.getAnimations().forEach(animation=>animation.cancel());
      }
      if (stalledCover.current) stalledCover.current.style.opacity='0';
      if (staticTransfer && visual) visual.style.opacity='';
      staticTransfer=false;
      delete el.dataset.arcReturned;
      trigger?.reset();
      restoreStride();
      setCut(false);
      signalAt(-1);
      set('--arc-show',0);
      el.dataset.arcBeat='hero';
      el.dataset.arcProgress='0';
      last=lastReading=-1;
      if (!originalComposited&&native?.paused) void native.play().catch(()=>{});
    };
    const resetAtTop=()=>{
      if(ownerNativeZoom){
        // Browser/system teleport has no reverse-shot obligation. Restore the
        // ordinary running hero now; only deliberate reverse scroll acquires
        // and proves the recorded native pose under a return photograph.
        cancelHeroReturnCover(false);clearOwnerCapturePending();clearOwnerPrelude();
        resetAtTopNow();
        el.dataset.nativeHeroReturnKind='top';el.dataset.nativeHeroReturnStatus='immediate';
        el.dataset.nativeHeroReturnPresentedFrame='';el.dataset.nativeHeroReturnAcquireFrame='';
        el.dataset.nativeHeroReturnPoseProof='';el.dataset.nativeHeroReturnPoseActualFrame='';
        const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
        const ownerPaused=Boolean(stage.querySelector('.runner-pause[aria-pressed="true"]'));
        if(native&&!ownerPaused)try{void native.play().catch(()=>{/* The ordinary hero retains its photographic fallback. */});}catch{}
        return;
      }
      if(heroReturnCover&&el.dataset.nativeHeroReturnKind==='top'&&heroReturnStage==='cover-paint')return;
      if(originalComposited&&(cut||heroReturnCover||nativeState.phase!=='hero')){
        beginHeroReturnTransaction('top',resetAtTopNow);
      }else resetAtTopNow();
    };
    const onScroll = () => {
      const currentY=scrollY;
      // Coalesced fling callbacks can miss zero by hundreds of pixels after an
      // instant top command. A large backward jump with forward input still
      // current is a system return, while a genuine reverse records its input.
      const crossedReleasedTop=releasedOffset!==null && !location.hash && lastVerticalInput>0 &&
        ((currentY<=layout.top+releasedOffset+1 && lastDocumentY>layout.top+releasedOffset+25) ||
          lastDocumentY-currentY>layout.h*.4);
      lastDocumentY=currentY;
      if(location.hash)clearSystemTopHold();
      if (mode==='trigger' && (currentY<=layout.top+1 || crossedReleasedTop)) {
        // Captured reverse gestures own their return. Browser jump-to-top
        // actions restore the hero immediately, including from below the story.
        if (internalTopScroll) internalTopScroll=false;
        else if (triggerAt || cut || returningToRun || rearmAfter || nativeState.phase!=='hero') {
          resetAtTop();guardSystemTop();
          if(scrollY>layout.top+1)window.scrollTo({top:layout.top,behavior:'instant'});
        }
      } else if(mode==='trigger' && systemTopHold) {
        // Only finish the old fling. Any fresh input releases this short guard.
        guardSystemTop();window.scrollTo({top:layout.top,behavior:'instant'});
      } else internalTopScroll=false;
      schedule();
    };
    const syncCut = (p: number) => {
      if (p <= .24) {setCut(false);return;}
      if (cut || (mode==='legacy' && approach.readyState < 2 && p < .82)) return;
      // Optional pause/reduced media fallbacks are allowed to reach the article.
      const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
      if(mode==='trigger'){
        const now=performance.now();
        if(!waitingSince)waitingSince=now;
        const wait=now-waitingSince;
        wakeEntryDecoder();
        primeEntry();primeOwnerAdmission();
        // A cold connection must not begin a five-second lens move whose
        // source bitrate exceeds its delivery rate. Keep the existing hero
        // running while its labels leave; only the fully buffered native shot
        // may claim that moving surface. A real media error still uses the
        // prepared photographic fallback, and Skip remains available.
        const frameStatus=cameraFrames?.status() ?? 'unavailable';
        const nativeReady=fullyBuffered(approach);
        // A metadata-only decoder or a pending fetch can have error=null
        // forever. Never let it keep the document's gestures indefinitely.
        // Prefer the existing moving frames after a short native grace period.
        if(!approach.error&&!nativeReady&&(wait<1600||((ownerNativeZoom||frameStatus==='loading')&&wait<3600)))return;
        if (frameStatus==='loading' && wait<3600) return;
        if(!nativeReady&&frameStatus!=='ready'){
          bypassUnreadyEntry('native-and-frame-entry-unavailable');return;
        }
        if(!nativeReady)el.dataset.arcEntryRecovery='frames';
        if(frameStatus!=='ready' && (!entryPresented||approach.seeking||approach.error)){
          if(!approach.error && wait<3600)return;
          if(originalActive){bypassUnreadyEntry('native-entry-not-presented');return;}
          setCut(true,.24);
          trigger?.holdQuestion();
          schedule();
          return;
        }
        const takePose=(time:number)=>{
          if(originalBridge&&!(ownerNativeZoom?primeOwnerAdmission():originalBridge.ready())){
            if(originalPreparedGate<0){originalPreparedGate=0;originalBridge.prepare(gateFrames[0]);}
            if(wait>=6200||originalBridge.status()==='unavailable'){bypassUnreadyEntry('bridge-admission-unavailable-or-timeout');return;}
            schedule();return;
          }
          if(nativeCb)native?.cancelVideoFrameCallback?.(nativeCb);
          nativeCb=0;
          if(!ownerNativeZoom)native?.pause();
          setCut(true,.24,time);
          schedule();
        };
        if(ownerPreludeEnabled){
          if(!native||native.error||wait>=6200){bypassUnreadyEntry('owner-hero-prelude-unavailable-or-timeout');return;}
          if(native.paused){
            const ownerPaused=Boolean(stage.querySelector('.runner-pause[aria-pressed="true"]'));
            if(!ownerPaused)void native.play().catch(()=>{});
            schedule();return;
          }
          const inspectOwner=(time:number)=>advanceOwnerPrelude(time,takePose);
          if(typeof native.requestVideoFrameCallback==='function'){
            if(!nativeCb)nativeCb=native.requestVideoFrameCallback((_,meta)=>{
              nativeCb=0;if(triggerAt&&!cut&&!entryBypassed)inspectOwner(meta.mediaTime);schedule();
            });
          }else inspectOwner(native.currentTime);
          return;
        }
        // Paused media and older browsers may never deliver another compositor
        // callback. The animation can still start from the decoded entry plate.
        if (cameraFrames && frameStatus==='ready') {
          // Start the lens, typography and reflection immediately. Keep the same
          // moving figure until one of its actual strides registers with the HD shot.
          if (!leadStart) {leadStart=now;lastNativeAt=now;}
          leadSeconds=(now-leadStart)/1000;
          el.dataset.focusStage='native';
          if (closingShutterAt) {
            if (now-closingShutterAt>=110) {
              closingShutterAt=0;
              takePose(native?.currentTime ?? 0);
              if (stalledCover.current) {
                stalledCover.current.style.opacity='0';
                stalledCover.current.animate?.([{opacity:1},{opacity:0}],{duration:125});
              }
            }
            return;
          }
          if (!native || native.paused || native.error || native.readyState < 2) {
            takePose(native?.currentTime ?? 0);return;
          }
          const inspect = (time:number) => {
            const previousHeroFrame=lastNativeSample;
            const frame = Math.round(time*60) % 300;
            if (frame !== lastNativeSample) {lastNativeSample=frame;lastNativeAt=performance.now();}
            for (let i=0;i<gateFrames.length;i++) {
              const remaining=(gateFrames[i]-frame+300)%300;
              if(originalBridge){
                if(originalPreparedGate<0){originalPreparedGate=i;originalBridge.prepare(gateFrames[i]);}
                if(originalPreparedGate!==i)continue;
                if(originalBridge.status()==='unavailable'||wait>=6200){bypassUnreadyEntry('bridge-gate-unavailable-or-timeout');return;}
              }
              if(ownerNativeZoom){
                // This clip has no atlas of H strides. Capture the actual gate
                // photograph and start its native zoom without a bank pre-roll.
                const crossed=previousHeroFrame>=0&&previousHeroFrame<gateFrames[i]&&frame>gateFrames[i]&&frame-previousHeroFrame<=6;
                if(frame!==gateFrames[i]&&frame!==gateFrames[i]+1&&!crossed)continue;
                if(originalBridge&&!primeOwnerAdmission())continue;
                activeGate=i;gateRun=null;takePose(time);return;
              }
              if (remaining>10) continue;
              if(originalBridge&&!originalBridge.ready())continue;
              const offset=10-remaining;
              if (cameraFrames.gate(i,offset)) {
                activeGate=i;
                gateRun={index:i,offset,start:performance.now()};
                takePose(time);
                return;
              }
              if (remaining<=1) {takePose(time);return;}
            }
          };
          if (typeof native.requestVideoFrameCallback === 'function') {
            if (!nativeCb) nativeCb=native.requestVideoFrameCallback((_,meta)=>{
              nativeCb=0;
              if (triggerAt && scrollY>=layout.top+2 && !cut && !closingShutterAt) inspect(meta.mediaTime);
              schedule();
            });
          } else inspect(native.currentTime);
          // Some decoders stop presenting, or skip every usable gait window.
          // Exit through ink in that exceptional case; never cut between opposite strides.
          if (!cut && (now-lastNativeAt>300 || (!originalBridge&&leadSeconds>2.25))) {
            closingShutterAt=now;
            if (stalledCover.current) {
              stalledCover.current.style.opacity='1';
              stalledCover.current.animate?.([{opacity:0},{opacity:1}],{duration:100});
            }
          }
          return;
        }
        if(!native||native.paused||native.error||wait>=3600){takePose(native?.currentTime??0);return;}
        if(typeof native.requestVideoFrameCallback!=='function'){
          if(matched(native.currentTime))takePose(native.currentTime);
          return;
        }
        if(nativeCb)return;
        let previous=native.currentTime;
        const onStride=(_:number,meta:VideoFrameCallbackMetadata)=>{
          nativeCb=0;
          if(!triggerAt || scrollY < layout.top + 2 || cut)return;
          const frame=Math.round(meta.mediaTime*60);
          const skipped=meta.mediaTime>previous && meta.mediaTime-previous<.1 &&
            [...poseFrames].some(target=>target>previous*60&&target<=frame);
          if(poseFrames.has(frame)||skipped){takePose(meta.mediaTime);return;}
          previous=meta.mediaTime;
          nativeCb=native.requestVideoFrameCallback(onStride);
        };
        nativeCb=native.requestVideoFrameCallback(onStride);
        return;
      }
      if (p>=.68) {
        setCut(true,.26);
      } else if(native && !native.paused && matched(native.currentTime)) {
        setCut(true,p,native.currentTime);
      } else if (!nativeCb && typeof native?.requestVideoFrameCallback==='function') {
        nativeCb=native.requestVideoFrameCallback((_now,metadata)=>{
          nativeCb=0;
          const current=position();
          if(current>.24&&matched(metadata.mediaTime)) setCut(true,current,metadata.mediaTime);
          schedule();
        });
      } else if (native && !native.paused && !nativeCb) {
        schedule();
      }
    };
    // Cache layout separately from the scroll clock. On iOS, reading several
    // changing geometry boxes each paint otherwise forces style/layout flushes.
    const questionPanel=el.querySelector<HTMLElement>('.runner-arc-question');
    const mobileQuestion=format==='mobile'&&mode==='trigger'?questionPanel:null;
    let layout={top:0,w:1,h:1,span:1,rx:0,ry:0,rh:0,nativeScale:1,nativeLeft:0,nativeTop:0,questionTop:1,evidenceTop:1};
    function restoreOpeningRunway() {
      if(releasedOffset===null)return;
      if(openingHeight)root!.style.setProperty('height',openingHeight,openingHeightPriority);
      else root!.style.removeProperty('height');
      releasedOffset=null;
      delete el.dataset.arcScrollReleased;
      layout.span=root!.getBoundingClientRect().height||layout.span;
    }
    const ownerAnchorFrame=()=>ownerPreludeEnabled?gateFrames[ownerPrelude?.index??Math.max(0,activeGate)]:(ownerHeroCapturedFrame??gateFrames[0]??16);
    const cameraLayout=()=>({ownerHeroHeadX:layout.nativeLeft+runnerPoint(ownerAnchorFrame()/60,'head',864,1080)[0]*layout.nativeScale,ownerHeroHeadY:layout.nativeTop+runnerPoint(ownerAnchorFrame()/60,'head',864,1080)[1]*layout.nativeScale,width:layout.w,height:layout.h,mobile:format==='mobile',nativeScale:layout.nativeScale,nativeLeft:layout.nativeLeft,nativeTop:layout.nativeTop,artTop:format==='mobile'&&layout.h<=660?52:64,artBottom:format==='mobile'?Math.min(layout.questionTop,layout.evidenceTop)-(layout.h<=660?40:52):layout.h-32,copyLeft:layout.w*.517,scenePosition});
    // rVFC and the input/readings scheduler can visit the same presentation.
    // Keep the primary receipt checks live, but avoid invalidating inherited
    // camera styles twice for a single displayed movie frame.
    const cameraStyleCache=new Map<string,string>();
    const cameraStyle=(name:string,value:string)=>{
      if(ownerNativeZoom){
        if(cameraStyleCache.get(name)===value)return;
        cameraStyleCache.set(name,value);
      }
      el.style.setProperty(name,value);
    };
    function paintOwnerLiveProjection(){
      if(!ownerLiveHandoff)return;
      const fit=ownerSource.ownerHeroFits?.[String(gateFrames[Math.max(0,activeGate)])];if(!fit)return;
      const seconds=((ownerLiveMedia-ownerLiveStartMedia+5)%5);
      const liveFrame=Math.min(30,seconds*60);
      const pose=runnerOriginalCameraPose(liveFrame/299,cameraLayout());
      const start=baseHeroProjection(),target=targetHeroProjection(Math.max(0,activeGate));
      const duration=Math.max(1,(ownerPrelude?.span??(60+ownerFocusFrames+ownerClearFrames))-ownerFocusFrames-ownerClearFrames)/60,ramp=Math.min(ownerPickupSeconds,duration/2);
      const velocity=target?Math.log(target.scale/start.scale)/Math.max(.001,duration-ramp/2):ownerOpticalVelocity;
      const deltaScale=(target?.scale??start.scale)-start.scale;
      const initial=runnerOriginalCameraPose(0,cameraLayout()),next=runnerOriginalCameraPose(1/299,cameraLayout());
      const preX=target&&Math.abs(deltaScale)>1e-6?(target.left-start.left)/deltaScale*target.scale*velocity:0;
      const preY=target&&Math.abs(deltaScale)>1e-6?(target.top-start.top)/deltaScale*target.scale*velocity:0;
      const nativeX=(next.x-initial.x)*60+initial.rawScale*ownerOpticalVelocity*(fit.x-993);
      const nativeY=(next.y-initial.y)*60+initial.rawScale*ownerOpticalVelocity*(fit.y-500);
      const tangent=seconds*(1-step(liveFrame,0,ownerOverlapFrames));
      const optical=Math.exp(ownerOpticalVelocity*seconds+tangent*(velocity-ownerOpticalVelocity));
      projectOwnerHero({scale:pose.rawScale*fit.scale*optical,
        left:pose.x+pose.rawScale*(optical*fit.x-(optical-1)*993)+tangent*(preX-nativeX),
        top:pose.y+pose.rawScale*(optical*fit.y-(optical-1)*500)+tangent*(preY-nativeY)});
      el.dataset.ownerLivePresentedMedia=ownerLiveMedia.toFixed(6);
      el.dataset.ownerLiveElapsed=seconds.toFixed(6);
    }
    let cameraGeometryKey='';
    let cameraGeometry:ReturnType<typeof runnerOriginalCameraPose>|ReturnType<typeof runnerCameraPose>|null=null;
    const paintCameraAt=(progress:number,allowReading=true)=>{
      if(heroReturnCover&&heroReturnStage==='cover-paint')return;
      const previousProgress=cameraPresentedProgress;
      cameraPresentedProgress=Math.max(0,Math.min(1,progress));
      if(originalPacked&&nativeState.phase==='approach'&&!nativeState.sampled){
        const reversing=nativeState.direction==='reverse',video=reversing?reverseA.current:approach;
        const presentation=video?packedPresentations.get(video):undefined;
        // Precomposed movement requires the actual primary rVFC packet.
        // Legacy packed mode may route its pixel probe with a progress hint;
        // its sampled barcode still supplies that mode's actual frame value.
        const hint=presentation?.sourceFrameHint??(originalComposited?undefined:Math.round(cameraPresentedProgress*RUNNER_APPROACH_LAST_FRAME));
        const frame=originalBridge?.presentedFrame(reversing,presentation?.serial,hint,presentation?.presentedAt);
        if(frame!==null&&frame!==undefined)cameraPresentedProgress=frame/RUNNER_APPROACH_LAST_FRAME;
        else if(originalComposited){
          // Missing native provenance cannot move a camera from an estimated
          // player progress value. Preserve its last real presentation while
          // the existing bounded recovery path releases a failed decoder.
          cameraPresentedProgress=previousProgress;originalBridgeBlocked=true;
          el.dataset.originalBridgeClockBlocked='true';
          if(!originalBridgeWaitAt)originalBridgeWaitAt=performance.now();
          if(performance.now()-originalBridgeWaitAt>800){bypassUnreadyEntry('native-composite-presentation-timeout');return;}
          last=-1;schedule();return;
        }
      }
      const geometryKey=ownerNativeZoom?[Math.round(cameraPresentedProgress*RUNNER_APPROACH_LAST_FRAME),layout.w,layout.h,layout.nativeScale,layout.nativeLeft,layout.nativeTop,ownerHeroCapturedFrame].join('|'):'';
      const originalPose=originalActive?(ownerNativeZoom&&geometryKey===cameraGeometryKey&&cameraGeometry
        ?cameraGeometry as ReturnType<typeof runnerOriginalCameraPose>:runnerOriginalCameraPose(cameraPresentedProgress,cameraLayout())):null;
      const pose=originalPose??runnerCameraPose(cameraPresentedProgress,cameraLayout());
      if(ownerNativeZoom){cameraGeometryKey=geometryKey;cameraGeometry=pose;}
      cameraStyle('--arc-media-width',pose.width.toFixed(4)+'px');
      cameraStyle('--arc-media-height',pose.height.toFixed(4)+'px');
      cameraStyle('--arc-media-left',pose.left.toFixed(4)+'px');
      cameraStyle('--arc-media-top',pose.top.toFixed(4)+'px');
      cameraStyle('--arc-shift-x',pose.shiftX.toFixed(4)+'px');
      cameraStyle('--arc-shift-y',pose.shiftY.toFixed(4)+'px');
      cameraStyle('--arc-scale',pose.scale.toFixed(7));
      cameraStyle('--arc-portrait-x','0px');
      if(!ownerNativeZoom||el.dataset.cameraFrame!==String(pose.frame))el.dataset.cameraFrame=String(pose.frame);
      if(!ownerNativeZoom||el.dataset.cameraTravel!==pose.travel.toFixed(6))el.dataset.cameraTravel=pose.travel.toFixed(6);
      if(ownerNativeZoom&&ownerEntryViewport.current){
        // Do not put the paused reverse-evidence photograph over moving A.
        if(ownerEntryViewport.current.style.opacity!=='0')ownerEntryViewport.current.style.opacity='0';
        if(ownerEntryViewport.current.dataset.nativeFrame!==String(pose.frame))ownerEntryViewport.current.dataset.nativeFrame=String(pose.frame);
      }
      if(ownerLiveHandoff&&nativeState.phase==='approach'){
        if(pose.frame<ownerOverlapFrames&&nativeState.direction!=='reverse'){
          // H retains its own genuine presentation clock through A's decoder
          // startup. A0 may wait briefly; the visible zoom must keep moving.
          paintOwnerLiveProjection();
          if(ownerFilm)ownerFilm.style.opacity=(1-step(pose.frame,0,ownerOverlapFrames)).toFixed(6);
        }else{
          finishOwnerLiveHandoff();
          stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video')?.pause();
          // Reverse owns the exact captured gate, not the end of the overlap.
          if(ownerPrelude)paintOwnerPrelude(1);
        }
      }
      const exposed=nativeState.phase==='backlight'||nativeState.phase==='evidence';
      if(topazActive){
        const lightingFrame=exposed?Number(litPortrait.current?.dataset.backlightFrame??0):0;
        el.style.setProperty('--arc-topaz-b-mix',step(lightingFrame,0,18).toFixed(7));
      }
      if(originalActive){
        const frame=exposed?Number(litPortrait.current?.dataset.backlightFrame??0):0;
        cameraStyle('--arc-original-b-mix',step(frame,0,ownerNativeZoom?(ownerSource.ownerLighting?.mixEndFrame??6):6).toFixed(7));
        cameraStyle('--arc-original-top-rows',Math.max(8,(pose.y+24)/pose.rawScale).toFixed(5));
        // Match the original blurred photograph and resolve focus without a
        // second optical pulse. The offline hero trail follows the same frame.
        // CSS filters run before the parent camera transform. Convert the
        // requested viewport blur to local CSS pixels so zoom cannot magnify it.
        const focus=pose.frame<originalSource.focusStartFrame?0:
          originalSource.focusSigmaNativeHero*originalPose!.heroScale/pose.scale
          *(1-step(pose.frame,originalSource.focusStartFrame,originalSource.focusEndFrame));
        cameraStyle('--arc-original-focus',`${focus.toFixed(5)}px`);
        el.dataset.originalSourceBottom=(pose.y+pose.rawScale*1080).toFixed(5);
        el.dataset.originalSourceLeft=pose.x.toFixed(5);
        if(originalBridge&&nativeState.phase==='approach'){
          const result=originalBridge.project(pose,runnerOriginalCameraPose(0,cameraLayout()),layout,pose.frame,nativeState.direction==='reverse',gateFrames[Math.max(0,activeGate)],field);
          originalBridgeBlocked=result.status!=='ready'&&(originalComposited||result.alpha>0);
          el.dataset.originalBridgeClockBlocked=String(originalBridgeBlocked);
          if(originalBridgeBlocked){
            if(!originalBridgeWaitAt)originalBridgeWaitAt=performance.now();
            if(performance.now()-originalBridgeWaitAt>800){bypassUnreadyEntry('bridge-projection-timeout');return;}
            last=-1;schedule();
          }else originalBridgeWaitAt=0;
        }else{originalBridge?.reset();originalBridgeBlocked=false;originalBridgeWaitAt=0;}
      }
      const supportGain=Number(approach.parentElement?.style.getPropertyValue('--runner-support-exposure')||1);
      topazRenderer?.project(pose,layout.w,layout.h,exposed&&Number.isFinite(supportGain)?supportGain:1,layout,runnerCameraPose(1,cameraLayout()));
      if(allowReading&&cut&&!readingAt&&pose.frame>=(originalActive?299:RUNNER_CAMERA_ARRIVAL_FRAME)){readingAt=performance.now();schedule();}
    };
    const measure = () => {
      const section=root.getBoundingClientRect();
      const box=stage.getBoundingClientRect();
      // Keep the released boundary attached to the viewport after an actual
      // resize, without moving that boundary on each native scroll event.
      const releasedSpan=releasedOffset===null?null:releasedOffset+(box.height||1);
      if(releasedSpan!==null)root.style.height=releasedSpan+'px';
      const runner=stage.querySelector('[data-layer="runner-plane"]')?.getBoundingClientRect();
      const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
      if(runner)ownerHeroBox={left:runner.left-box.left,top:runner.top-box.top,parentScale:runner.width/(ownerHeroVisual?.offsetWidth||runner.width||1)};
      ownerHeroLocalVideoWidth=native?.clientWidth||ownerHeroVisual?.clientWidth||864;
      const nativeWidth=native?.videoWidth || 864;
      const nativeHeight=native?.videoHeight || 1080;
      const nativeScale=runner ? Math.max(runner.width/nativeWidth,runner.height/nativeHeight) : 1;
      // Caption measurements place only the ink. The picture's projection is
      // a viewport decision and never changes when a different caption arrives.
      if(originalActive&&format==='mobile'){
        const endpoint=runnerOriginalSceneEndpoint({width:box.width,height:box.height,mobile:true,scenePosition});
        // Reserve the photographed chin and its surrounding light. Larger
        // type scrolls within its own lower reading area; the runner stays put.
        const inkFeather=Math.min(48,Math.max(32,box.height*.055));
        const reserve=Math.max(160,Math.min(box.height-130,endpoint.y+endpoint.scale*630+inkFeather+22));
        el.style.setProperty('--arc-original-reading-reserve',`${reserve.toFixed(3)}px`);
      }
      if(originalActive){
        const rows=Array.from(evidence.querySelectorAll<HTMLElement>('li'));
        const stack=rows.some(row=>{
          const value=row.querySelector<HTMLElement>('.runner-arc-value'),description=row.querySelector<HTMLElement>('li>div');
          if(!value||!description)return false;
          return value.getBoundingClientRect().width+13+6*parseFloat(getComputedStyle(description).fontSize)>row.getBoundingClientRect().width;
        });
        if(el.dataset.arcStatLayout!==(stack?'stack':'columns'))el.dataset.arcStatLayout=stack?'stack':'columns';
        if(questionPanel){questionPanel.tabIndex=questionPanel.inert?-1:questionPanel.scrollHeight>questionPanel.clientHeight+1?0:-1;}
      }
      const copyBox=el.querySelector<HTMLElement>('.runner-arc-copy');
      const captionTop=(caption:HTMLElement|null)=>copyBox&&caption?copyBox.offsetTop+caption.offsetTop:box.height;
      const mobileEvidenceStats=ownerNativeZoom&&format==='mobile'?evidence.querySelector<HTMLElement>('ul'):null;
      const mobileEvidenceIntro=ownerNativeZoom&&format==='mobile'?evidence.querySelector<HTMLElement>('.runner-arc-evidence-intro'):null;
      if(mobileEvidenceIntro&&box.width>=360&&box.height>=720){
        const introBottom=captionTop(evidence)+mobileEvidenceIntro.offsetTop+mobileEvidenceIntro.offsetHeight;
        el.style.setProperty('--arc-intro-ink-end',`${introBottom-14}px`);
        el.style.setProperty('--arc-intro-ink-clear',`${introBottom+26}px`);
      }
      layout={questionTop:captionTop(mobileQuestion),evidenceTop:captionTop(evidence)+(box.width>=360&&box.height>=720?(mobileEvidenceStats?.offsetTop??0):0),
        top:section.top+scrollY,w:box.width||1,h:box.height||1,span:releasedSpan??(section.height||1),
        nativeScale,nativeLeft:runner?runner.left-box.left+(runner.width-nativeWidth*nativeScale)/2:0,
        nativeTop:runner?runner.top-box.top+(runner.height-nativeHeight*nativeScale)/2:0,
        rx:runner ? runner.left+runner.width/2-box.left : box.width/2,
        ry:runner?runner.top+runner.height/2-box.top:box.height/2,
        rh:runner ? nativeHeight*nativeScale : box.height*.82};
      if(ownerPrelude)paintOwnerPrelude(ownerPrelude.fraction);
      paintOwnerFocus(ownerFocusFraction);
      prepareHeroReturnCover();
      if(mode==='trigger'&&runner){
        const pose=(originalActive?runnerOriginalCameraPose:runnerCameraPose)(0,cameraLayout());
        const w=640,h=360;
        registrationMask={left:(runner.left-box.left-pose.x)/pose.rawScale*w/pose.sourceWidth,
          top:(runner.top-box.top-pose.y)/pose.rawScale*h/1080,
          width:runner.width/pose.rawScale*w/pose.sourceWidth,height:runner.height/pose.rawScale*h/1080,
          // The original hero switches its feather at700px; camera assets at720px.
          field,sides:box.width>700};
      }
      last=-1;schedule();
    };
    const position = () => Math.max(0, Math.min(mode==='scroll'?3.55:1.92,(scrollY-layout.top)/layout.h));
    const geometry = (p: number, mobileHeight: number) => {
      if(mode==='trigger'){paintCameraAt(cameraPresentedProgress,false);return;}
      const mobile=format==='mobile';
      const ar=approach.videoWidth && approach.videoHeight
        ? approach.videoWidth/approach.videoHeight : mobile?976/1080:1920/1080;
      const crop=mobile?mobileHeight:1;
      const matteH=layout.h*crop;
      const mediaH=Math.max(matteH,layout.w/ar), mediaW=mediaH*ar;
      const mediaLeft=mobile?(layout.w-mediaW)/2:0;
      const mediaTop=(matteH-mediaH)*(mobile?.4:.5);
      if(mobileQuestion){
        // Project the whole source before the outer viewport clips it. A
        // phone-width cover box crops the trailing leg before registration.
        el.style.setProperty('--arc-media-width',mediaW.toFixed(4)+'px');
        el.style.setProperty('--arc-media-height',mediaH.toFixed(4)+'px');
        el.style.setProperty('--arc-media-left',mediaLeft.toFixed(4)+'px');
        el.style.setProperty('--arc-media-top',mediaTop.toFixed(4)+'px');
      }
      if(p>.72){
        el.style.setProperty('--arc-shift-x','0px');
        el.style.setProperty('--arc-shift-y','0px');
        set('--arc-scale',1);return;
      }
      const xIn=(mobile?(628-325)/650:628/1280)*mediaW+mediaLeft;
      const yIn=348/720*mediaH+mediaTop;
      const factor=layout.rh/(608/720*mediaH);
      const start=mode==='scroll'?.24:cutAt;
      const strength=1-step(p,start,Math.max(.59,start+.16));
      const scale=1+(factor-1)*strength;
      el.style.setProperty('--arc-shift-x', ((layout.rx-xIn*factor)*strength+(mobileQuestion?mediaLeft*(scale-1):0)).toFixed(2)+'px');
      el.style.setProperty('--arc-shift-y', ((layout.ry-yIn*factor)*strength+(mobileQuestion?mediaTop*(scale-1):0)).toFixed(2)+'px');
      set('--arc-scale',scale);
    };
    const set = (name: string, value: number) => {
      const text=value.toFixed(4);
      // Compare the real CSS value: reset/cut paths also own these variables.
      // Identical inherited writes otherwise invalidate style every movie frame.
      if(!ownerNativeZoom||el.style.getPropertyValue(name)!==text)el.style.setProperty(name,text);
    };
    const update = () => {
      raf = 0;
      if (document.hidden) return;
      if(entryBypassed)return;
      if(ownerCapturePending&&!cut){retryOwnerCapture();return;}
      if(ownerPrelude?.phase==='returning'&&!heroReturnCover){
        const from=ownerPrelude.returnFrom??1,duration=(ownerSource.ownerHeroPreludeMs??600)*from;
        const t=duration>0?step(performance.now(),ownerPrelude.returnAt,ownerPrelude.returnAt+duration):1;
        paintOwnerPrelude(from*(1-t));paintOwnerFocus(ownerPrelude.focusReturnFrom??1,'returning');signalAt(1);
        if(t<1){schedule();return;}
        ownerPrelude.phase='refocusing';ownerPrelude.returnAt=performance.now();schedule();return;
      }
      if(ownerPrelude?.phase==='refocusing'&&!heroReturnCover){
        const t=step(performance.now(),ownerPrelude.returnAt,ownerPrelude.returnAt+250);
        paintOwnerPrelude(0);paintOwnerFocus((ownerPrelude.focusReturnFrom??1)*(1-t),'refocusing');signalAt(1);
        if(t<1){schedule();return;}
        const pending=ownerPreludeIntent,returnToTop=ownerPrelude.returnToTop;clearOwnerPrelude();
        rearmAfter=performance.now();signalReturnAt=performance.now();last=-1;
        if(returnToTop)scrollToOpening();
        if(pending&&onPinnedStage()&&!location.hash)intent(pending.amount,pending.began);
        schedule();return;
      }
      if(heroReturnCover&&heroReturnStage==='cover-paint'){
        pollHeroReturn(performance.now());if(!entryBypassed)schedule();return;
      }
      // A paused source clock must not suspend its own recovery watchdog.
      // Repaint/reevaluate independently of the unchanged A0 geometry key.
      if(originalBridgeBlocked){
        paintCameraAt(cameraPresentedProgress,false);
        if(entryBypassed)return;
        if(originalBridgeBlocked)schedule();
      }
      prefetchLightingWhenSafe();
      const offset=scrollY-layout.top;
      const onStage=offset<layout.span&&offset>-innerHeight;
      const rawP=position();
      lastInput=rawP;
      let p=rawP;
      if(mode==='trigger'){
        const now=performance.now();
        if(offset>layout.span-layout.h*.72&&!leftEarly&&nativeState.phase!=='evidence'){
          leftEarly=true;
          onBypass?.(false);
        }
        if(offset<2)leftEarly=false;
        if(controls.current){
          const visible=Boolean(triggerAt||cut||returningToRun)&&offset>=0&&offset<=layout.span-layout.h+1;
          if(controls.current.dataset.active!==String(visible)){
            if(masthead){
              masthead.inert=visible;
              masthead.toggleAttribute('data-runner-hidden',visible);
            }
            controls.current.dataset.active=String(visible);
            controls.current.inert=!visible;
          }
        }
        if(!returningToRun && cut && offset<2 && nativeState.phase!=='hero'){
          returningToRun=true;desired=0;
        }
        if(heroReturnCover){
          pollHeroReturn(now);if(entryBypassed)return;schedule();
        }else if(returningToRun){
          const onLight=nativeState.phase==='backlight'||nativeState.phase==='evidence';
          trigger?.update(onLight?1:0,onStage&&stageInView&&!originalBridgeBlocked);
        } else if(rearmAfter){
          if (returnLead(now)) {signalReturnAt=now;schedule();return;}
          const t=clamp((now-signalReturnAt)/Math.max(1,signalDuration));
          if(signalReturnAt&&t<1){signalAt(1-t);schedule();}
          else {signalReturnAt=0;signalAt(-1);}
        } else if(offset<2){
          triggerAt=0;waitingSince=0;desired=0;questionAt=0;
          closingShutterAt=0;
          if (stalledCover.current) stalledCover.current.style.opacity='0';
          restoreStride();setCut(false);
          if (returnLead(now)) {schedule();return;}
          leadStart=0;leadReturnStart=0;
          if(prevExit>0){
            if(!returnStart){returnStart=now;returnAmount=prevExit;}
            const remaining=Math.max(0,returnAmount-(now-returnStart)/Math.max(1,signalDuration));
            signalAt(remaining);
            if(remaining>0)schedule();
          }else{signal(0);returnStart=0;}
          trigger?.update(0,true);
        } else {
          // Also support native scrollbar/assistive scrolling without a touch or wheel event.
          if(offset>=8&&!triggerAt)startSignals(now);
          if(triggerAt&&!cut){
            // A scroll gesture starts an authored label outro. The initial
            // hero keeps running natively until the cut can match its stride.
            const t=clamp((now-triggerAt)/Math.max(1,signalDuration));
            signalAt(t);
            if(t===1) syncCut(.255);
            if(!cut) schedule();
          }
          if(cut) {
            signalAt(1);
            let entryClock: {elapsedMs:number;now:number} | undefined;
            if (gateRun && cameraFrames) {
              const frame=gateRun.offset+Math.floor((now-gateRun.start)*.06);
              if (gateRun.backAt !== undefined && gateRun.backFrom !== undefined) {
                const previous=gateRun.backFrom-Math.floor((now-gateRun.backAt)*.06);
                cameraFrames.gate(gateRun.index,Math.max(gateRun.offset,previous));
                if (previous<=gateRun.offset) {
                  gateRun=null;activeGate=-1;triggerAt=0;desired=0;
                  setCut(false);
                  scrollToOpening();
                }
                schedule();
              } else if (frame<10) {
                cameraFrames.gate(gateRun.index,Math.max(gateRun.offset,frame));
                leadSeconds=(now-leadStart)/1000;
                schedule();
              } else {
                cameraFrames.gate(gateRun.index,10);
                entryClock={elapsedMs:Math.max(0,now-gateRun.start-(10-gateRun.offset)*1000/60),now};
                leadSeconds=Math.max(0,(gateRun.start-leadStart)/1000+(10-gateRun.offset)/60);
                const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
                // A full return resumes the original loop at the matching gate.
                if (native && gateRun.offset<10) try { native.currentTime=gateFrames[gateRun.index]/60; } catch {}
                gateRun=null;
              }
            }
            if (cut && !gateRun) trigger?.update(desired || 1, onStage&&stageInView&&!originalBridgeBlocked,entryClock);
            el.dataset.arcIntent=String(desired);
          }
        }
        p=!cut?0:nativeState.phase==='hero'?.24:nativeState.phase==='approach'?
          .24+nativeState.progress*.65:nativeState.phase==='question'?.91:
          nativeState.phase==='backlight'?1.04+nativeState.progress*.77:1.88;
      } else {
        signal(rawP);
        syncCut(rawP);
        if(mode==='scroll') {
          if(!cut)visualScroll=rawP;
          const delta=rawP-visualScroll;
          if(Math.abs(delta)>.0015){
            // Short visual catch-up eases low-rate touch events without ever
            // changing scroll position or seeking a video decoder.
            visualScroll+=delta*.38;
            schedule();
          } else visualScroll=rawP;
          p=visualScroll;
        }
      }
      const showCut=cut&&(mode!=='scroll'||el.dataset.arcFrameReady==='true'||p>=.80);
      const arc=mode==='scroll'&&cut?scrollArcSample(p,cutAt):null;
      if(arc)p=arc.visual;
      const first = arc?.approach??clamp((p - cutAt) / Math.max(.2,.89 - cutAt));
      const second = arc?.light??clamp((p - 1.04) / .77);
      const direction=nativeState.direction??'forward';
      const readingActive=Boolean(readingAt)&&(nativeState.phase==='question'||(nativeState.phase==='approach'&&direction!=='reverse'));
      const reading = mode==='trigger' && nativeState.phase==='approach' && direction==='reverse'
        ? runnerQuestionReturn(p,reverseReading)
        : runnerQuestionReading(readingActive ? performance.now()-readingAt
          : nativeState.phase==='backlight'||nativeState.phase==='evidence' ? RUNNER_QUESTION_REVEAL_MS : -1);
      if(mode==='trigger' && readingActive && reading.progress<1)schedule();
      if (Math.abs(p - last) > .00005 || (el.dataset.paintedCut==='true')!==showCut || (mode==='trigger'&&(el.dataset.arcDirection!==direction||reading.progress!==lastReading))) {
        // Selecting a decoder and revealing its camera surface is one paint.
        if(mode==='trigger'){
          el.dataset.arcDirection=direction;
          // The browser can briefly demote its movie surface on play().
          // Keep the departing close-up underneath until the return has visibly moved.
          el.dataset.returnFromPortrait=String(direction==='reverse'&&nativeState.phase==='approach'&&nativeState.progress>.93);
        }
        el.dataset.paintedCut=String(showCut);
        set('--arc-show', showCut ? 1 : 0);
        // Hold the camera at the question. Only stacked mobile copy needs
        // the lower portrait edge to recede as the evidence appears.
        const mobileBase = Math.min(layout.h <= 660 ? .47 : 1, .76 - .26 * step(p, .20, .87));
        const readingFade = mode==='trigger' ? reading.first : step(p,.715,.762);
        // The camera is registered to its final portrait projection from the
        // start. Caption arrival can shade the picture, never resize it.
        const planeHeight = mobileQuestion ? 1 : mobileBase;
        geometry(p, planeHeight);
        if (mobileQuestion) {
          // A's authored photo edge belongs to its actual projected source
          // plane, not the old cover-video rectangle. Fade that edge only
          // once the independent reading's first words become visible.
          const picturePose=(originalActive?runnerOriginalCameraPose:runnerCameraPose)(cameraPresentedProgress,cameraLayout());
          const pictureBottom=topazActive||originalActive?layout.h:picturePose.y+picturePose.rawScale*1080;
          // Move the reading field with the incoming evidence words. Moving
          // it while those words are still invisible cuts through the elbow
          // and leaves the raised fist disconnected from the visible body.
          const mix=step(p,1.31,1.55);
          const questionEnd=Math.min(pictureBottom,layout.questionTop-10);
          const end=questionEnd+(layout.evidenceTop-10-questionEnd)*mix;
          const normalPhone=ownerNativeZoom&&layout.w>=360&&layout.h>=720;
          const baseFeather=Math.min(48,Math.max(32,layout.h*.055));
          const feather=normalPhone?baseFeather+(16-baseFeather)*mix:baseFeather;
          el.style.setProperty('--arc-ink-start',Math.max(0,end-feather).toFixed(2)+'px');
          el.style.setProperty('--arc-ink-end',Math.max(0,end).toFixed(2)+'px');
          set('--arc-ink-alpha',readingFade);
          // The source-only hand recedes with the incoming evidence before
          // the reading field can conceal its connection at the photo edge.
          set('--arc-hand-visibility',1-step(p,1.31,1.40));
          // Keep the picture unmasked. A sibling ink layer protects the text.
          el.style.setProperty('--arc-aperture-end','100%');
          el.style.setProperty('--arc-aperture-solid','100%');
          set('--arc-portrait-height', planeHeight);
        } else if(mode==='trigger') {
          set('--arc-hand-visibility',1);
          // The original bust photograph has an authored lower edge. Its
          // separate reading field arrives with Q, then stays identical in E.
          const picturePose=(originalActive?runnerOriginalCameraPose:runnerCameraPose)(cameraPresentedProgress,cameraLayout());
          const feather=Math.min(64,Math.max(32,layout.h*.055));
          const pictureBottom=topazActive||originalActive?layout.h+feather:picturePose.y+picturePose.rawScale*1080;
          el.style.setProperty('--arc-photo-edge-start',Math.max(0,pictureBottom-feather).toFixed(2)+'px');
          el.style.setProperty('--arc-photo-edge-end',Math.max(0,pictureBottom).toFixed(2)+'px');
          // Protect only the adjacent text column; the face is outside this fade.
          set('--arc-ink-alpha',readingFade);
          el.style.setProperty('--arc-copy-feather',(Math.max(35,Math.min(75,layout.w*.05))+32).toFixed(2)+'px');
        }
        if(mode==='trigger'){
          // Release the entry feather before the live frame hands off to the HD still.
          // The clip and still share this matte so the freeze cannot remove a shadow in one frame.
          set('--arc-edge-clear',step(p,.57,.82));
          set('--arc-title',1-step(p,1.10,1.30));
          set('--arc-title-first',reading.first);
          set('--arc-title-second',reading.second);
          set('--arc-title-em',reading.emphasis);
        } else set('--arc-title', step(p, .64, .88) * (1 - step(p, 1.12, 1.36)));
        set('--arc-data', step(p, mode==='trigger'?1.31:1.24, 1.55));
        set('--arc-a', mode === 'trigger' || p < 1.04 ? 1 : 0);
        set('--arc-b', mode === 'trigger' || p < 1.04 ? 0 : 1);
        // Hold the exact presented endpoint if a mobile decoder resets on ended.
        const lostHeldVideo=mode==='trigger'&&el.dataset.endpointSurface==='video'&&nativeState.phase==='question'&&approach.readyState<2&&el.dataset.heldApproach==='true';
        set('--arc-still',mode==='trigger'?Number(lostHeldVideo||(missedA&&nativeState.phase==='question'&&el.dataset.endpointSurface!=='frames')):Number(p>=.89));
        // Place the matching still underneath the final live frames, including on return.
        const settledLight = mode==='trigger' ? nativeState.phase==='evidence' : p >= 1.81;
        set('--arc-final', settledLight ? 1 : 0);
        el.dataset.arcLightHold = String(mode==='trigger' && settledLight);
        set('--arc-frame-use', p < .89 || (p >= 1.04 && p < 1.81) ? 1 : 0);
        set('--arc-mobile-height', planeHeight);
        set('--arc-row-1', step(p, 1.38, 1.60));
        set('--arc-row-2', step(p, 1.49, 1.75));
        const showEvidence = p >= (originalActive?1.8:1.44), showQuestion = mode==='trigger'
          ? reading.first>.01 && p<1.30 : p>=.76&&p<1.36;
        if (showEvidence !== lastAccessible) {
          evidence.inert = !showEvidence;
          evidence.setAttribute('aria-hidden', String(!showEvidence));
          lastAccessible = showEvidence;
        }
        if (showQuestion !== lastQuestion) {
          questionPanel?.setAttribute('aria-hidden', String(!showQuestion));
          if(originalActive&&questionPanel){
            questionPanel.inert=!showQuestion;
            questionPanel.tabIndex=showQuestion&&questionPanel.scrollHeight>questionPanel.clientHeight+1?0:-1;
          }
          lastQuestion = showQuestion;
        }
        el.dataset.arcBeat = p >= 1.8 ? 'evidence' : p > 1.04 ? 'backlight' : p >= .89 ? 'question' : p > .04 ? 'approach' : 'hero';
        el.dataset.arcProgress = p.toFixed(3);
        el.dataset.arcInput = lastInput.toFixed(3);
        last = p;lastReading=reading.progress;presentedReading=reading;
      }
      // Separate native H.264 tracks: short GOPs, bounded seeks, one update per
      // browser paint. While an old seek is pending, remember only the latest scroll.
      if(mode==='legacy'){
        if (cut && p < 1.13 && !missedA) seek(approach, first);
        if (light && p > 1.00 && !missedB) seek(light, second);
      } else if(mode==='scroll') {
        if(p<1.04) {
          framePlayer?.render('approach',first);
          if(first>=.63)framePlayer?.warm('light',0);
        }
        else framePlayer?.render('light',second);
      }
      el.dataset.arcMediaPosition = [approach.currentTime, (light?.currentTime ?? 0)].map(t => t.toFixed(2)).join("/");
    };
    function schedule() { if (!raf) raf = requestAnimationFrame(update); }
    if (mode==='scroll' && canvas.current) {
      setScrubUnavailable(false);
      framePlayer = createRunnerVideoScrubber(canvas.current,format,(clip,value)=>{
        el.dataset.arcFrameReady='true';
        el.dataset.arcDrawn=clip+':'+value.toFixed(3);
        schedule();
      },()=>setScrubUnavailable(true));
      framePlayer.render('approach',0);
    }

    if(mode==='trigger') {
      const applyTriggerState=(state:RunnerTriggerState)=>{
        if(entryBypassed)return;
        if(heroReturnCover&&heroReturnStage==='cover-paint')return;
        if(originalComposited&&returningToRun&&state.phase==='hero'&&heroReturnStage==='idle'){
          beginHeroReturnTransaction('reverse',()=>applyTriggerState(state));return;
        }
        if(originalComposited){
          if(state.phase==='approach')el.dataset.nativeADirection=state.direction==='reverse'?'reverse':'forward';
          el.dataset.nativeAHeld=String(state.phase==='question'||state.phase==='backlight'||state.phase==='evidence'
            ||state.phase==='approach'&&state.direction==='reverse'&&state.progress>.93);
        }
        if(state.phase==='approach'||state.phase==='backlight'){
          if(state.phase!==nativeState.phase||state.direction!==nativeState.direction)transitionAt=performance.now();
        }else transitionAt=0;
        if(state.phase==='approach'&&state.direction==='reverse'&&nativeState.direction!=='reverse')reverseReading=presentedReading;
        if (backlight && !warmedBacklight && (state.phase==='question' || (!ownerNativeZoom&&state.phase==='approach' && state.progress>.62))) {
          warmedBacklight=true;
          backlight.warm();
        }
        if (backlight && (state.phase==='question' || state.phase==='hero') &&
          (nativeState.phase==='backlight' || nativeState.phase==='evidence')) backlight.reset();
        if(state.phase==='question'&&nativeState.phase!=='question'){
          // Prime native lighting only after the actual A decoder has held.
          backlight?.prime();
          questionAt=performance.now();
          // A lighting return restores the already-read question. The first
          // arrival waits for this genuinely presented endpoint before reading.
          readingAt=nativeState.phase==='backlight'?questionAt-RUNNER_QUESTION_REVEAL_MS:readingAt||questionAt;
        }
        if(state.phase==='evidence'&&nativeState.phase!=='evidence')evidenceAt=performance.now();
        if(returningToRun&&state.phase==='hero'){
          originalPreparedGate=originalBridge?Math.max(0,activeGate):-1;
          // The return decoder has reached A0; the forward decoder still
          // holds A299. Re-prime it while the real hero is on screen so the
          // next entry can admit an actual decoded frame0 without a seek cut.
          if(originalPacked){
            approach.pause();
            try{approach.currentTime=0;}catch{/* A revoked source will recover through the existing static path. */}
          }
          if(originalBridge){originalBridge.prepare(gateFrames[Math.max(0,activeGate)]);ownerPrimaryAdmission=false;ownerAdmissionAttemptKey='';}
          returningToRun=false;rearmAfter=originalComposited?0:performance.now();triggerAt=0;questionAt=0;desired=0;
          el.dataset.arcReturned='true';
          setCut(false);
          signalReturnAt=originalComposited?0:performance.now();
          waitingSince=0;
          // The cached zero frame belongs to this format and remains valid on return.
        }
        if(state.phase==='question'&&nativeState.phase==='approach')retainEndpoint(Boolean(nativeState.sampled));
        if(originalPacked&&state.sampled){bypassUnreadyEntry('native-sampled-fallback');return;}
        nativeState=state;
        prefetchLightingWhenSafe();
        if (state.phase === 'approach') el.dataset.approachSource = state.sampled ? 'frames' : 'video';
        if (cameraFrames) {
          if (state.phase === 'approach') {
            const cell=Math.round(state.progress*RUNNER_APPROACH_LAST_FRAME);
            const showingGate=activeGate>=0 && cell<=8;
            if(showingGate&&!state.sampled&&!originalPacked)cameraFrames.gate(activeGate,cell,true);
            if ((!showingGate||originalPacked) && !state.sampled) cameraFrames.hide();
            el.dataset.focusStage='approach';
          } else if (state.phase === 'hero' || (state.phase === 'question' && el.dataset.endpointSurface!=='frames')) {
            cameraFrames.hide();
          }
        }
        if ((state.phase === 'question' || state.phase === 'hero') && staticTransfer && visual) {
          staticTransfer = false;
          visual.style.opacity = '';
          visual.animate?.([{opacity:0},{opacity:1}], {duration:180,easing:'ease-out'});
        }
        if(state.phase==='approach')paintCameraAt(state.progress,state.direction!=='reverse');
        if(state.phase==='question'||state.phase==='backlight'||state.phase==='evidence')paintCameraAt(1,false);
        if(state.phase==='hero'){readingAt=0;paintCameraAt(0,false);}
        // Return tracks are prepared by the buffered native-lighting scheduler.
        const button=controls.current?.querySelector<HTMLButtonElement>('[data-motion-step]');
        if(button){
          const next=state.phase==='question', previous=state.phase==='evidence';
          button.dataset.ready=String(next||previous);
          button.setAttribute('aria-disabled',String(!next&&!previous));
          const label=locale==='es'?(previous?'Volver a la pregunta':'Ver datos'):(previous?'Back to the question':'See the data');
          if(button.textContent!==label)button.textContent=label;
        }
        // The native player's clock also times the typography.
        schedule();
      };
      trigger=createRunnerTriggerPlayer(approach,applyTriggerState,{
        reverseApproach:reverseA.current??undefined,
        backlight,
        nativeStallGraceMs:topazActive||originalActive?400:undefined,
        nativeEndpointReady:originalPacked?(reverse:boolean)=>{
          const frame=originalBridge?.endpointFrame(reverse);
          const complete=frame===(reverse?0:RUNNER_APPROACH_LAST_FRAME);
          if(complete)el.dataset.arcPixelVerifiedEndpoint=reverse?'reverse:0':'forward:299';
          return complete;
        }:undefined,
        frameFallback:cameraFrames?(progress,reverse)=>{
          if(originalPacked)el.dataset.arcPackedFallback=JSON.stringify({
            progress,reverse,phase:nativeState.phase,cut,returningToRun,
            forwardReady:approach.readyState,forwardSeeking:approach.seeking,
            reverseReady:reverseA.current?.readyState,reverseSeeking:reverseA.current?.seeking,
            stack:(new Error('Packed frame fallback').stack??'').slice(0,1600),
          });
          const cell=Math.round(progress*RUNNER_APPROACH_LAST_FRAME);
          // Registered release pixels belong to the renderer itself. Drawing
          // a raw cell first and correcting it in onTick could flash raw pixels
          // when an unchanged tick was suppressed.
          const status=activeGate>=0&&cell<=8
            ? cameraFrames.gate(activeGate,cell,true)?'ready':'loading'
            : cameraFrames.render(progress,reverse);
          if(status==='ready')paintCameraAt(progress,!reverse);
          return status;
        }:undefined,
        clockedEntry:() => !originalPacked&&Boolean(cameraFrames?.ready()),
        onFramesUnavailable:() => {
          if (!visual) return;
          staticTransfer = true;
          visual.style.opacity = '0';
          visual.animate?.([{opacity:1},{opacity:0}], {duration:150,easing:'ease-in'});
        },
      });
    }
    // Consume vertical gestures only while this full-screen sequence owns the stage.
    // The held evidence releases into native scrolling without moving the
    // document by several viewports. A short ready window also frees an
    // ongoing wheel burst once the final reading has actually arrived.
    const onPinnedStage = () => {
      const offset=scrollY-layout.top;
      return !entryBypassed && offset>=-1 && offset<=layout.span-layout.h+1 && !location.hash;
    };
    const evidenceCanExit = (delta:number,began:number) => delta>0 &&
      nativeState.phase==='evidence' && desired===2 &&
      (began>evidenceAt || performance.now()-evidenceAt>=120);
    const ownsGesture = (delta:number,began:number) => {
      // Native reverse scrolling first brings the released portrait back to
      // the top. Only then restore its runway and resume cinematic reversal.
      if(delta<0 && releasedOffset!==null && scrollY-layout.top<=releasedOffset+1)restoreOpeningRunway();
      if(!onPinnedStage())return false;
      if(evidenceCanExit(delta,began))return false;
      return delta>0 || Boolean(triggerAt||cut||returningToRun);
    };
    const leaveEvidence = (delta:number,began:number) => {
      const offset=scrollY-layout.top;
      if(releasedOffset===null && evidenceCanExit(delta,began) && onPinnedStage()){
        // The current picture stays in place. The next native pixel of scroll
        // moves it up, with the following chapter immediately underneath.
        releasedOffset=Math.max(0,offset);
        layout.span=releasedOffset+layout.h;
        root.style.height=layout.span+'px';
        el.dataset.arcScrollReleased='true';
        schedule();
      }
    };
    const intent = (amount: number, began: number) => {
      if(ownerPrelude?.phase==='returning'||ownerPrelude?.phase==='refocusing'){if(amount>0)ownerPreludeIntent={amount,began};return;}
      if(heroReturnCover){
        // Preserve one fresh gesture while the visual transaction commits.
        // Momentum from before this return cannot reopen the sequence.
        if(onPinnedStage()&&amount>0&&began>=heroReturnAt&&!heroReturnPendingIntent)
          heroReturnPendingIntent={amount,began};
        return;
      }
      if(!onPinnedStage()||returningToRun)return;
      // If a device cannot keep up with the five-second film, another forward
      // gesture must still reach the explanation instead of being swallowed.
      if(amount>0&&transitionAt&&performance.now()-transitionAt>6500&&
        (nativeState.phase==='approach'||nativeState.phase==='backlight')){
        bypassUnreadyEntry('gesture-after-transition-timeout');return;
      }
      if(rearmAfter){
        if(amount>0&&began>rearmAfter&&(!signalReturnAt||originalComposited)){
          rearmAfter=0;delete el.dataset.arcReturned;
          if(originalComposited){signalReturnAt=0;leadSeconds=leadStart=leadReturnStart=leadReturnFrom=0;}
        }else return;
      }
      if (amount<0 && gateRun) {
        const now=performance.now();
        if (gateRun.backAt===undefined) {
          gateRun.backFrom=Math.min(10,gateRun.offset+Math.floor((now-gateRun.start)*.06));
          gateRun.backAt=now;
        }
        schedule();return;
      }
      if(amount<0&&ownerPrelude&&!cut&&triggerAt){
        if(ownerPrelude.phase==='waiting'){clearOwnerPrelude();scrollToOpening();schedule();return;}
        if(nativeCb)nativeRun?.cancelVideoFrameCallback?.(nativeCb);nativeCb=0;
        ownerPrelude.returnFrom=ownerPrelude.fraction;ownerPrelude.focusReturnFrom=ownerFocusFraction;ownerPrelude.returnToTop=true;
        ownerPrelude.phase='returning';ownerPrelude.returnAt=performance.now();ownerPreludeIntent=null;
        triggerAt=0;desired=0;schedule();return;
      }
      if(amount>0 && nativeState.phase==='hero' && !cut && !triggerAt){
        if(scrollY-layout.top<12)window.scrollTo({top:layout.top+12,behavior:'instant'});
        startSignals(performance.now());schedule();
      }else if(amount>0&&nativeState.phase==='question'&&began>questionAt&&desired===1){
        desired=2;schedule();
      }else if(amount<0&&(desired===2||nativeState.phase==='backlight'||nativeState.phase==='evidence')){
        desired=1;schedule();
      }else if(amount<0&&(nativeState.phase==='approach'||(nativeState.phase==='question'&&began>questionAt))){
        returningToRun=true;desired=0;schedule();
      }else if(amount<0 && !cut && triggerAt){
        scrollToOpening();schedule();
      }
    };
    const scrollReading = (target: EventTarget|null, delta:number) => {
      const panel=nativeState.phase==='evidence'?evidence:
        originalActive&&nativeState.phase==='question'?questionPanel:null;
      if(!panel||!(target instanceof Node)||!panel.contains(target)||panel.scrollHeight<=panel.clientHeight+1)return false;
      return delta>0?panel.scrollTop<panel.scrollHeight-panel.clientHeight-1:delta<0&&panel.scrollTop>1;
    };
    const touchStart = (event: TouchEvent) => {
      clearSystemTopHold();
      // Small finger movement on Skip/step controls is a tap, not an opening
      // gesture. Cancelling its touchmove can suppress Safari's link click.
      if(event.target instanceof Element&&event.target.closest('.runner-arc-controls a,.runner-arc-controls button')){touch=null;return;}
      const t=event.touches[0];if(event.touches.length!==1||!t){touch=null;return;}
      touch={x:t.clientX,y:t.clientY,started:performance.now(),used:false,captured:false};
    };
    const touchMove = (event: TouchEvent) => {
      const t=event.touches[0];
      if(!t||event.touches.length!==1||!touch)return;
      const delta=touch.y-t.clientY;
      if(delta!==0 && Math.abs(delta)>=Math.abs(touch.x-t.clientX)*1.3)lastVerticalInput=Math.sign(delta);
      if(!touch.captured&&scrollReading(event.target,delta))return;
      if(touch.captured && event.cancelable)event.preventDefault();
      if(touch.used)return;
      if(delta===0||Math.abs(delta)<Math.abs(touch.x-t.clientX)*1.3)return;
      if(!ownsGesture(delta,touch.started)){
        leaveEvidence(delta,touch.started);
        // A native swipe can return to the released boundary in later moves.
        // Keep checking it until the cinematic layer actually captures it.
        touch.used=releasedOffset===null;return;
      }
      // Cancel the first vertical move, before a fast fling starts native momentum.
      if(event.cancelable)event.preventDefault();
      touch.captured=true;
      if(Math.abs(delta)<8)return;
      touch.used=true;intent(delta,touch.started);
    };
    const touchEnd = () => {touch=null;};
    const wheel = (event: WheelEvent) => {
      clearSystemTopHold();
      if(event.ctrlKey||!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
      lastVerticalInput=Math.sign(event.deltaY);
      if(scrollReading(event.target,event.deltaY))return;
      const now=performance.now();
      const delta=event.deltaY*(event.deltaMode===1?20:event.deltaMode===2?innerHeight:1);
      if(now-wheelAt>180 || Math.sign(delta)!==Math.sign(wheelAccum)){wheelStart=now;wheelAccum=0;}
      wheelAt=now;wheelAccum+=delta;
      if(!ownsGesture(delta,wheelStart)){leaveEvidence(delta,wheelStart);return;}
      if(event.cancelable)event.preventDefault();
      if(Math.abs(wheelAccum)>=8)intent(wheelAccum,wheelStart);
    };
    let capturedKey = '';
    const keyUp = (event: KeyboardEvent) => {if(event.key===capturedKey)capturedKey='';};
    const keyIntent = (event: KeyboardEvent) => {
      clearSystemTopHold();
      if(entryBypassed)return;
      if(event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||
        (event.target instanceof HTMLElement&&(event.target.closest('input,textarea,select,dialog,[role=dialog],[contenteditable=true]')||
          (event.key===' '&&event.target.closest('button')))))return;
      const down=['ArrowDown','PageDown',' '].includes(event.key);
      if(!down&&!['ArrowUp','PageUp'].includes(event.key))return;
      lastVerticalInput=down&&!event.shiftKey?1:-1;
      if(scrollReading(event.target,down&&!event.shiftKey?1:-1))return;
      if(event.repeat && capturedKey===event.key){event.preventDefault();return;}
      const delta=down&&!event.shiftKey?36:-36, now=performance.now();
      if(!ownsGesture(delta,now)){leaveEvidence(delta,now);return;}
      event.preventDefault();
      capturedKey=event.key;
      if(!event.repeat)intent(delta,now);
    };
    if(mode==='trigger'){
      inputSurface.addEventListener('pointerdown',clearSystemTopHold,{passive:true});
      inputSurface.addEventListener('touchstart',touchStart,{passive:true});
      inputSurface.addEventListener('touchmove',touchMove,{passive:false});
      inputSurface.addEventListener('touchend',touchEnd,{passive:true});
      inputSurface.addEventListener('touchcancel',touchEnd,{passive:true});
      inputSurface.addEventListener('wheel',wheel,{passive:false});
      window.addEventListener('keydown',keyIntent);
      window.addEventListener('keyup',keyUp);
    }
    const stepButton = controls.current?.querySelector('[data-motion-step]');
    const explicitStep = () => {
      if(nativeState.phase==='question'){desired=2;schedule();}
      else if(nativeState.phase==='evidence'){restoreOpeningRunway();desired=1;schedule();}
    };
    stepButton?.addEventListener('click',explicitStep);
    if(controls.current)controls.current.inert=true;
    const visibility=new IntersectionObserver(([entry])=>{
      stageInView=entry.isIntersecting&&entry.intersectionRatio>=.18;
      schedule();
    },{threshold:[0,.18]});
    if(mode==='trigger')visibility.observe(stage);
    const readyA = () => {el.dataset.arcApproachReady = 'true'; primeEntry();schedule();};
    const readyB = () => {el.dataset.arcLightReady = 'true'; schedule();};
    const still = finalPlate.current;
    const readyStill = () => {
      if(!still?.naturalWidth)return;
      void still.decode().then(()=>{
        if(still===finalPlate.current)el.dataset.arcLightStillReady='true';
      }).catch(()=>{ /* Keep the native layer if the still can't decode. */ });
    };
    el.dataset.arcLightStillReady='false';
    still?.addEventListener('load',readyStill);
    if(still?.complete)readyStill();
    const errorA = () => {missedA = true; setNeedsApproachPlate(true);el.dataset.arcApproachReady = 'false';};
    const errorB = () => {missedB = true; el.dataset.arcLightReady = 'false';};
    evidence.inert = true;
    el.dataset.arcApproachReady = 'false';
    el.dataset.arcLightReady = 'false';
    el.dataset.arcCut='original';
    approach.addEventListener('loadeddata', readyA);
    approach.addEventListener('progress',schedule);
    nativeRun?.addEventListener('progress',schedule);
    forwardLight.current?.addEventListener('progress',schedule);
    forwardLight.current?.addEventListener('error',schedule);
    reverseLight.current?.addEventListener('progress',schedule);
    reverseLight.current?.addEventListener('error',schedule);
    light?.addEventListener('loadeddata', readyB);
    approach.addEventListener('error', errorA);
    light?.addEventListener('error', errorB);
    approach.addEventListener('seeked', schedule);
    light?.addEventListener('seeked', schedule);
    if (approach.readyState >= 2) readyA();
    if (light && light.readyState >= 2) readyB();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    if(mobileQuestion)observer.observe(mobileQuestion);
    if(mobileQuestion)observer.observe(evidence);
    if(originalActive){
      if(questionPanel&&!mobileQuestion)observer.observe(questionPanel);
      if(!mobileQuestion)observer.observe(evidence);
      void document.fonts.ready.then(()=>{if(el.isConnected)measure();});
    }
    const runnerPlane=stage.querySelector('[data-layer="runner-plane"]');
    if(runnerPlane)observer.observe(runnerPlane);
    measure();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('pageshow', schedule);
    document.addEventListener('visibilitychange', schedule);
    schedule();
    return () => {
      cancelHeroReturnCover(false);cancelHeroReturn.current=()=>{};
      heroReturnViewport.current?.removeEventListener('transitionend',fadeCommitted);
      if(heroReturnViewport.current)heroReturnViewport.current.width=heroReturnViewport.current.height=1;
      clearOwnerCapturePending();clearOwnerPrelude();
      if(ownerEntryViewport.current)ownerEntryViewport.current.width=ownerEntryViewport.current.height=1;
      if(ownerHeroPlate)ownerHeroPlate.width=ownerHeroPlate.height=1;
      if(ownerRasterProbe)ownerRasterProbe.width=ownerRasterProbe.height=1;
      if(ownerRasterFrame)ownerRasterFrame.width=ownerRasterFrame.height=1;ownerHeroFingerprint=null;
      clearSystemTopHold();
      restoreOpeningRunway();
      stopPrimingDecode();
      observer.disconnect();
      visibility.disconnect();
      restoreStride();
      if(masthead?.hasAttribute('data-runner-hidden')){
        masthead.inert=false;
        masthead.removeAttribute('data-runner-hidden');
      }
      stepButton?.removeEventListener('click',explicitStep);
      framePlayer?.dispose();
      cameraFrames?.dispose();
      backlight?.dispose();
      if (staticTransfer && visual) visual.style.opacity = '';
      if(mode==='scroll')root.style.removeProperty('--runner-scroll-span');
      trigger?.dispose();
      if(mode==='trigger'){
        inputSurface.removeEventListener('pointerdown',clearSystemTopHold);
        inputSurface.removeEventListener('touchstart',touchStart);
        inputSurface.removeEventListener('touchmove',touchMove);
        inputSurface.removeEventListener('touchend',touchEnd);
        inputSurface.removeEventListener('touchcancel',touchEnd);
        inputSurface.removeEventListener('wheel',wheel);
        window.removeEventListener('keydown',keyIntent);
        window.removeEventListener('keyup',keyUp);
      }
      const native=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
      if(nativeCb)native?.cancelVideoFrameCallback?.(nativeCb);

      restoredFocus();restoredReverseFocus();stopHoldA();topazRenderer?.dispose();originalBridge?.dispose();
      stopPresentationEpochs.forEach(stop=>stop());
      stage.style.removeProperty('--runner-field');
      stage.style.removeProperty('--run-foreground');
      if(mode==='trigger')foregroundControls.forEach(node=>{node.inert=false;node.removeAttribute('aria-hidden');});
      stage.querySelector('[data-tracked-runner]')?.dispatchEvent(new CustomEvent('eva-runner-reverse', {detail:null}));
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pageshow', schedule);
      document.removeEventListener('visibilitychange', schedule);
      approach.removeEventListener('loadeddata', readyA);
      approach.removeEventListener('progress',schedule);
      nativeRun?.removeEventListener('progress',schedule);
      forwardLight.current?.removeEventListener('progress',schedule);
      forwardLight.current?.removeEventListener('error',schedule);
      reverseLight.current?.removeEventListener('progress',schedule);
      reverseLight.current?.removeEventListener('error',schedule);
      light?.removeEventListener('loadeddata', readyB);
      still?.removeEventListener('load',readyStill);
      approach.removeEventListener('error', errorA);
      light?.removeEventListener('error', errorB);
      approach.removeEventListener('seeked', schedule);
      light?.removeEventListener('seeked', schedule);
    };
  }, [format, mode, onBypass, locale, scenePosition, originalActive, ownerNativeZoom]);


  return <><div className="runner-arc" ref={layer} data-arc-beat="hero" data-arc-mode={mode} data-runner-scene={scenePosition} data-runner-source-profile={originalActive?'original-continuity':undefined} data-original-runner-packed={originalPacked||undefined} data-original-native-composite={originalComposited||undefined} data-native-a-direction={originalComposited?'forward':undefined} data-runner-refinement={mode==='trigger'?'review-b02':undefined} style={mode==='trigger'?{'--runner-a-width':supportLayout.sourceWidth,'--runner-a-height':supportLayout.sourceHeight,'--runner-a-left':supportLayout.sourceLeft} as CSSProperties:undefined}>
    <div className="runner-arc-visual" aria-hidden="true">
      {topazActive&&<canvas ref={topazViewport} data-runner-topaz-viewport style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}/>}
      {originalActive&&<canvas ref={originalBridgeViewport} data-original-runner-bridge style={{position:'absolute',inset:0,width:'100%',height:'100%',zIndex:8,pointerEvents:'none'}}/>}
      <div className="runner-arc-approach">
        {mode==='trigger'?<canvas className="runner-arc-entry runner-arc-a-surface" ref={entryPlate} style={hiddenTopazSource}/>:<img alt="" src={file('entry')}/>}
        <video className={mode==='trigger'?'runner-arc-a-surface':undefined} ref={a} style={hiddenTopazSource} data-runner-source={approachPath} src={approachSrc} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback/>
        {mode==='trigger'&&<video className="runner-arc-approach-return runner-arc-a-surface" ref={reverseA} style={hiddenTopazSource} data-runner-source={returnPath('approach-unpaced-reverse-60')} src={returnASrc} preload="metadata" muted playsInline disablePictureInPicture disableRemotePlayback/>}
        {mode==='trigger' && <canvas hidden className="runner-arc-entry runner-arc-focus-frames runner-arc-a-surface" ref={focusFrames} style={{zIndex:2,...hiddenTopazSource}}/>}
        {mode==='trigger'&&<canvas className="runner-arc-entry runner-held-approach runner-arc-a-surface" ref={approachHold} style={hiddenTopazSource}/>}
        <img className={'runner-arc-settle'+(mode==='trigger'?' runner-arc-a-surface':'')} alt="" style={hiddenTopazSource} src={mode==='trigger'?(needsApproachPlate?cameraFile('final-20261204/approach-complete-hold-60','png'):undefined):file('portrait')}/>
        {mode==='trigger' && <canvas ref={litTopEdge} hidden className="runner-arc-lit-top-edge" style={topazLightingStyle}/>}
        {mode==='trigger' && <canvas ref={litPortrait} hidden className="runner-arc-entry runner-arc-lit-portrait" style={topazLightingStyle}/>}
        {mode==='trigger' && <div className="runner-arc-lit-field" style={topazLightingStyle}/>}
        {mode==='trigger' && !topazActive && !originalActive && <img ref={originalHand} className="runner-arc-original-hand" alt="" data-runner-arm-handoff={`${supportLayout.assetBase}hand-handoff.png?v=${originalHandoff.assetVersion}`} style={{left:`${originalHandoff.x/1920*100}%`,top:`${originalHandoff.y/1080*100}%`,width:`${originalHandoff.width/1920*100}%`}}/>}
      </div>
      {mode==='trigger' && <div className="runner-light-decoders" aria-hidden="true">
        <video ref={forwardLight} data-light-track="forward" src={lightingFormat===format?cameraFile('light-60'):undefined} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback/>
        <video ref={reverseLight} data-light-track="reverse" src={lightingReturnFormat===format?cameraFile('light-reverse-60'):undefined} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback/>
        <img ref={litEndpoint} alt="" data-runner-endpoint={ownerNativeZoom?ownerSource.ownerLighting?.endpoint??`${originalSource.assetBase}hold-native.png`:`${base}/review-b02/hold-native.png`}/>
      </div>}
      {mode!=='trigger' && <div className="runner-arc-backlight">
        <img alt="" src={file('portrait')}/>
        <video ref={b} data-runner-source={lightPath} src={lightSrc} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback/>
        <img ref={finalPlate} className="runner-arc-backlight-end" alt="" src={file('backlight')}/>
      </div>}
      {mode==='scroll' && <canvas className="runner-arc-frame" ref={canvas}/>}
    </div>
    {mode==='trigger'&&<div className="runner-arc-photo-field" aria-hidden="true"/>}
    {mode==='trigger'&&<div className="runner-arc-ink" aria-hidden="true"/>}
    <div className="runner-arc-copy">
      <h2 className="runner-arc-question" aria-hidden="true" inert={originalActive||undefined}>
        {mode==='trigger' ? <>
          {locale==='es'?<><span data-question-line="first">¿Qué significa</span><span data-question-line="second">estar «sano»</span></>
            :<span data-question-line="first">{copy.heading[0]}</span>}
          <em>{copy.heading[1]}</em>
        </> : <>{locale==='es'?<>¿Qué significa<br/>estar «sano»</>:copy.heading[0]} <em>{copy.heading[1]}</em></>}
      </h2>
      <div className="runner-arc-evidence" ref={report} aria-hidden="true">
        <div className="runner-arc-evidence-intro">
        <p className="runner-arc-kicker">{copy.heading.join(' ')}</p>
        <h2>{copy.takeaway}</h2>
        <p className="runner-arc-lead">{copy.lead}</p>
        </div>
        <ul>
          {copy.statistics.map((stat, index) => <li key={stat.value} data-arc-row={index + 1}>
            <span className="runner-arc-value">{stat.value}</span>
            <div>
              <p>{stat.text}</p>
              <a href={stat.sourceHref} aria-label={stat.sourceDescription}>{stat.sourceLabel}</a>
            </div>
          </li>)}
        </ul>
        <p className="runner-arc-source">{copy.sourceContext}</p>
      </div>
    </div>
  </div>
  {ownerNativeZoom&&<canvas ref={ownerEntryViewport} aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',zIndex:10,pointerEvents:'none',opacity:0}}/>}
  {originalComposited&&<canvas ref={heroReturnViewport} className="runner-native-return-cover" aria-hidden="true"/>}
  {mobileTrigger && <>
    <div ref={stalledCover} aria-hidden="true" style={{position:'absolute',inset:0,zIndex:10,pointerEvents:'none',opacity:0,background:'var(--runner-field,#0b1010)'}}/>
  </>}
  {mode==='trigger'&&<div className="runner-arc-controls" ref={controls} data-active="false" data-original-runner-review={originalActive||undefined} aria-label={locale==='es'?'Controles de la animación':'Animation controls'}>
    <button type="button" data-motion-step data-ready="false" aria-disabled="true">{locale==='es'?'Ver datos':'See the data'}</button>
    <a href="#runner-motion-static" onClick={event=>{event.preventDefault();cancelHeroReturn.current();onBypass?.(true);}}>
      {locale==='es'?'Saltar animación':'Skip animation'}
    </a>
  </div>}
  {mode==='scroll'&&scrubUnavailable&&<a href="?motion=trigger" className="runner-scrub-fallback">
    {locale==='es'?'Este navegador no admite el vídeo ligado al desplazamiento. Prueba la opción B.':
      'This browser cannot scrub the video. Try option B.'}
  </a>}
  </>;
}
