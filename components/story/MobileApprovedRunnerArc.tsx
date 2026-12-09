'use client';

import {useEffect,useRef} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {HERO_ENTRANCE_RATE} from '@/lib/story-scroll-timing';
import {signalStart} from '@/lib/runner-signals';
import {signalTravelMs} from './runner-signal-clock';
import media from './mobile-approved-source.json';
import {selectedLightMatrix} from './mobile-selected-framing';
import {nativeMoviePose,nativeEntryPose,nativeEntryFromHero,entryDefocus,entryFieldMix} from './native-entry-framing';
import './mobile-approved-runner.css';
import {MobileTailShadowMatch, tailShadowFilter} from './MobileTailShadowMatch';

type Beat='hero'|'outro'|'entry'|'approach'|'question'|'backlight'|'evidence'|'reverse'|'return'|'exit';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const ease5=(n:number)=>{const t=clamp(n);return t*t*t*(10+t*(-15+6*t));};
type Registration={scale:number;x:number;y:number};
const identity:Registration={scale:1,x:0,y:0};
const MOTION_STOP=media.motionStopFrame;
const HOLD=MOTION_STOP;
const REVERSE_START=media.reversePickup;
// The exported pixels already contain the selected camera, focus and native
// 650 ms taper. Source frame cues are mapped from the actual presentation PTS.
const frameAt=(time:number,times:readonly number[])=>{
 let lo=0,hi=times.length-1;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(times[mid]<=time+1/120000)lo=mid;else hi=mid-1;}
 return lo;
};
const sourceTimeAt=(time:number)=>frameAt(time,media.forwardFrameTimes)/24;

/** Isolated phone-only integration. Each option uses its selected baked
 * aperture, actual terminal decoded movie picture and authentic light film. */
export function MobileApprovedRunnerArc({onBypass}:{onBypass?:(jump:boolean)=>void}){
 const {locale}=useSiteLanguage(),copy=reportUnderstanding[locale];
 const layer=useRef<HTMLDivElement>(null),plane=useRef<HTMLDivElement>(null);
 const forward=useRef<HTMLVideoElement>(null),backward=useRef<HTMLVideoElement>(null);
 const forwardSurface=useRef<HTMLCanvasElement>(null);
 const lightForward=useRef<HTMLVideoElement>(null),lightBackward=useRef<HTMLVideoElement>(null),lightWall=useRef<HTMLCanvasElement>(null),lightCover=useRef<HTMLCanvasElement>(null);
 const light=useRef<HTMLImageElement>(null),lightGroup=useRef<HTMLDivElement>(null),question=useRef<HTMLHeadingElement>(null),evidence=useRef<HTMLDivElement>(null);
 const controls=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null),retry=useRef<HTMLButtonElement>(null),still=useRef<HTMLImageElement>(null),veil=useRef<HTMLDivElement>(null),skip=useRef<()=>void>(()=>{}),skipLink=useRef<HTMLAnchorElement>(null);
 useEffect(()=>{
  const lf=lightForward.current,lr=lightBackward.current;
  const el=layer.current,p=plane.current,v=forward.current,r=backward.current,img=light.current,q=question.current,e=evidence.current,screen=forwardSurface.current;
  const stage=el?.closest<HTMLElement>('.stage'),root=stage?.closest<HTMLElement>('.opening-runner');
  if(!lf||!lr||!el||!p||!v||!r||!img||!q||!e||!stage||!root||!screen)return;
  let firstPictureReady=false,lastHeroNative=-Infinity,entrySourcePose:Registration|null=null;
  let lightVisible=false,lfc=0,lrc=0,lightEpoch=0,lastLightNative=-Infinity,lastLightClock=-1,lightClockSamples=0,lightExpected=0,returnRestoreAt=0,lightCoverValid=false;
  let pendingLightSeek:{player:HTMLVideoElement,epoch:number,generation:number,time:number}|null=null;
  let exitOrigin:'evidence'|'native'='evidence',heroReadAt=performance.now(),runwayExtended=false;
  let beat:Beat='hero',disposed=false,failed=false,shown=false,raf=0,vfc=0,rfc=0,hfc=0;
  let incomingPainted=false,pendingEntry=false,pendingReverse=false,retrying=false,hardRecovery=false,playingForward=false,playingReverse=false;
  let retryTarget:'forward'|'reverse'|'hero'|'light'='forward',retryShownAt=0,recoveryAllowsLeave=false,restartNeeded=false,entryReprimes=0,imageAttempts=0,lastRetryActivation=-Infinity,lastNextActivation=-Infinity,lastSkipActivation=-Infinity,lastPresentedForwardFrame:number|null=null;
  const sourceGenerations=new WeakMap<HTMLVideoElement,number>();
  let entryStarted=0,entrySeekAt=0,lastVClock=-1,lastRClock=-1,lastNativeV=-Infinity,lastNativeR=-Infinity,epoch=0;
  let lockedHeight:number|null=null,lockedWidth=0,returnStarted=0,returnClock=-1,returnPaintedAt=0;const forwardBlobURLs=new Set<string>(),blobURLs:string[]=[],localTried=new Set<HTMLVideoElement>();
  let w=stage.clientWidth,h=stage.clientHeight,top=root.getBoundingClientRect().top+scrollY;
  let at=0,outroMS=0,readAt=0,questionLeadAt=0,questionLeadAlpha=0,lightAt=0,lightFrom=0,lightTo=0,lightMix=0;
  let vReady=false,rReady=false,imgReady=false,frame=0,lastForward=-1,lastReverse=-1,lastPictureAt=0,reverseCoverUntil=0;
  let holdPending=false,outgoing:HTMLVideoElement|null=null,heroVideo:HTMLVideoElement|null=null;
  let gate:97|195|292=97,gateAbs:number|null=null,lastH:number|null=null,hCycle=0,entryAt=0,entryDeadline=0;
  let registration:Registration={...identity},entryFrom:Registration={...identity},entryTo:Registration={...identity},returnFrom:Registration={...identity};
  let wheelAt=0,wheelBegan=0,wheelSum=0,lastY=scrollY,lastNativeAt=-Infinity,lastNativeDirection=0,lastNativeWheelAt=-Infinity;
  let nativeGestureBegan=0,nativeTouchY:number|null=null,touch:{x:number;y:number;startX:number;startY:number;began:number;target:EventTarget|null;eligible:boolean;control:boolean;axis:'pending'|'vertical'|'horizontal'}|null=null;
  const oldHeight=root.style.height;
  const baseRunway=()=>Math.max(240,Math.min(480,h*.6));
  const bootstrapReserve=Number.parseFloat(root.style.getPropertyValue('--eva-entry-reserve'));
  const inheritedHeight=Math.max(/px$/.test(oldHeight)?Number.parseFloat(oldHeight):0,Number.isFinite(bootstrapReserve)&&bootstrapReserve>0?h+bootstrapReserve:0);
  let runwayHeight=Math.max(h+baseRunway(),Math.min(inheritedHeight,h*3.5));
  runwayExtended=runwayHeight>h+baseRunway()+1;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const openingVisible=()=>{const b=stage.getBoundingClientRect();return b.bottom>h*.25&&b.top<h*.75;};
  const withinOpening=()=>{
   const b=stage.getBoundingClientRect(),r=root.getBoundingClientRect();
   return !location.hash&&scrollY>=top-1&&scrollY<=top+Math.max(0,r.height-h)+3&&b.top>=-3&&b.top<=3&&b.bottom>=h-3;
  };
  const writeRunway=()=>{runwayHeight=Math.max(runwayHeight,h+baseRunway());root.style.height=runwayHeight+'px';el.dataset.scrollRunway=String(Math.max(0,runwayHeight-h));};
  const reserveNativeRunway=()=>{
   if(runwayExtended||!openingVisible())return;
   const offset=Math.max(0,scrollY-top);if(offset<1)return;
   runwayExtended=true;runwayHeight=Math.max(runwayHeight,h+Math.min(h*2.5,offset+h));writeRunway();
   el.dataset.nativeRunwayReserved=String(offset);
  };
  // Only this sticky opening owns vertical gestures. A native browser pan can
  // settle inside its bounded runway; no scroll correction or global lock.
  const syncTouchPolicy=()=>stage.toggleAttribute('data-mobile-scroll-owned',!disposed&&!failed&&!retrying&&!document.hidden&&!reduced()&&beat!=='exit'&&beat!=='evidence'&&withinOpening());
  let nativeIntroTouch:{began:number;at:number;startX:number;startY:number;lastX:number;lastY:number;startScroll:number;eligible:boolean;consumed:boolean}|null=null;
  let nativeIntroWheelAt=-Infinity,nativeIntroWheelBegan=0,nativeIntroWheelSum=0,nativeIntroWheelConsumed=false;
  const foreground=[...stage.querySelectorAll<HTMLElement>('.runner-headline,.hero-kit-slot,.chapter-nav,.stage-note')];
  const masthead=root.parentElement?.querySelector<HTMLElement>(':scope > .masthead');
  const oldMastheadPointer=masthead?.style.pointerEvents??'';
  const chrome=[...(masthead?[masthead]:[]),...foreground].map(node=>({node,opacity:node.style.getPropertyValue('opacity'),priority:node.style.getPropertyPriority('opacity'),transition:node.style.getPropertyValue('transition'),transitionPriority:node.style.getPropertyPriority('transition'),inert:node.inert,aria:node.getAttribute('aria-hidden'),hidden:node.hasAttribute('data-runner-hidden')}));
  const human=stage.querySelector<HTMLElement>('[data-layer="human"]');
  const oldHuman={transform:human?.style.getPropertyValue('transform')??'',priority:human?.style.getPropertyPriority('transform')??'',origin:human?.style.transformOrigin??''};
  const tracked=()=>stage.querySelector<HTMLElement>('[data-tracked-runner]');
  const signal=(n:number|null)=>tracked()?.dispatchEvent(new CustomEvent('eva-runner-reverse',{detail:n}));
  const announce=()=>stage.dispatchEvent(new Event('eva-arc-cut'));
  let clearOutgoingFade:(()=>void)|null=null;
  const fadeOriginalHero=(old:HTMLVideoElement|null)=>{
   const film=old?.closest<HTMLElement>('.film');
   if(!old||!film||!film.animate)return false;
   const priorZ=film.style.getPropertyValue('z-index'),priority=film.style.getPropertyPriority('z-index');
   film.style.setProperty('z-index','11');
   const fade=film.animate([{opacity:1},{opacity:0}],{duration:600,easing:'ease-in-out',fill:'forwards'});
   clearOutgoingFade=()=>{
    clearOutgoingFade=null;fade.cancel();
    if(priorZ)film.style.setProperty('z-index',priorZ,priority);else film.style.removeProperty('z-index');
    old.pause();releaseHeroPaint();el.dataset.ownerLiveHandoff='false';announce();
   };
   fade.onfinish=()=>clearOutgoingFade?.();
   return true;
  };
  const setBeat=(b:Beat)=>{if(b!=='approach')clearOutgoingFade?.();beat=b;syncTouchPolicy();el.dataset.arcBeat=b;el.dataset.direction=b==='reverse'||b==='return'||lightTo<lightFrom?'reverse':'forward';};
  const foregroundAt=(progress:number)=>{
   const alpha=1-ease(progress);
   for(const prior of chrome){
    const n=prior.node;
    if(progress>0)n.style.setProperty('transition','none','important');
    else if(prior.transition)n.style.setProperty('transition',prior.transition,prior.transitionPriority);
    else n.style.removeProperty('transition');
    n.style.setProperty('opacity',String(alpha),'important');n.inert=progress>=1;
    n.setAttribute('aria-hidden',String(progress>=1));
    if(n===masthead)n.toggleAttribute('data-runner-hidden',progress>=1);
   }
  };
  const register=(value:Registration)=>{
   registration=value;
   if(human){human.style.setProperty('transform','matrix('+value.scale+',0,0,'+value.scale+','+value.x+','+value.y+')','important');human.style.transformOrigin='0 0';}
   el.dataset.heroRegistration=JSON.stringify(value);
  };
  const restoreRegistration=()=>{
   registration={...identity};
   if(!human)return;
   if(oldHuman.transform)human.style.setProperty('transform',oldHuman.transform,oldHuman.priority);else human.style.removeProperty('transform');
   human.style.transformOrigin=oldHuman.origin;
  };
  const measure=()=>{
   w=stage.clientWidth;h=stage.clientHeight;top=root.getBoundingClientRect().top+scrollY;
   if(lockedHeight!==null&&lockedWidth!==w){lockedHeight=h;lockedWidth=w;}
   const m=selectedLightMatrix(w,lockedHeight??h,h);
   for(const picture of [img,lf,lr,...(lightCover.current?[lightCover.current]:[])])Object.assign(picture.style,{width:media.lightWidth+'px',height:media.lightHeight+'px',transformOrigin:'0 0',transform:'matrix('+m.join(',')+')'});
   if(lightCover.current&&(lightCover.current.width!==media.lightWidth||lightCover.current.height!==media.lightHeight)){lightCover.current.width=media.lightWidth;lightCover.current.height=media.lightHeight;lightCoverValid=false;}
   el.dataset.backlightPose=JSON.stringify(m);
   p.style.width=media.width+'px';p.style.height=media.height+'px';
   projectMovie(frame);if(originVisible)extendLightBackground(origin);else if(lightVisible)extendLightBackground(lightTo===1?lf:lr);writeRunway();
  };
  // H never inherits this matrix. M0 is measured against the actual untouched
  // H, focus completes at that size, then only the one clear film can zoom.
  const projectMovie=(f:number)=>{
   p.style.filter=tailShadowFilter(f);
   const pose=nativeMoviePose(w,lockedHeight??h,f,gate,h,entrySourcePose??undefined);
   p.style.transform='matrix('+[pose.scale,0,0,pose.scale,pose.x,pose.y].join(',')+')';
   el.dataset.cameraPose=JSON.stringify(pose);el.dataset.landingProgress=String(ease5((f-64)/48));
   const floor=entryFieldMix(f);
   if(floor>0)el.style.backgroundColor='rgb('+[11,16,16].map(c=>c*floor).join(',')+')';else el.style.removeProperty('background-color');
  };
  const paintApproach=(video:HTMLVideoElement,f:number)=>{
   if(video.readyState<2||video.seeking)return false;
   const cx=screen.getContext('2d',{alpha:false});if(!cx)return false;
   try{
    cx.drawImage(video,0,0,1080,1920);
    const floor=entryFieldMix(f);
    const sigma=entryDefocus(f);screen.style.filter=sigma>0?'blur('+sigma+'px)':'none';screen.style.opacity='1';
    el.dataset.approachSurfaceFrame=String(f);el.dataset.entryFocus=String(sigma);el.dataset.entryFieldFloor=String(floor);
    if(video===v&&f===0)firstPictureReady=true;
    return true;
   }catch{return false;}
  };
  const extendLightBackground=(video:HTMLVideoElement|HTMLCanvasElement)=>{
   const cv=lightWall.current;if(!cv||(video instanceof HTMLVideoElement&&video.readyState<2))return;
   const m=selectedLightMatrix(w,lockedHeight??h,h),height=Math.max(0,m[5]+1),ratio=Math.min(devicePixelRatio||1,2);
   const width=Math.max(1,Math.ceil(w*ratio)),pixels=Math.max(1,Math.ceil(height*ratio));
   if(cv.width!==width)cv.width=width;if(cv.height!==pixels)cv.height=pixels;
   cv.style.width=w+'px';cv.style.height=height+'px';
   const cx=cv.getContext('2d');if(!cx||height<=0)return;
   cx.setTransform(ratio,0,0,ratio,0,0);cx.clearRect(0,0,w,height);
   // Only the certified empty first source row is extended. Its registered
   // colour profile spans the stage, with edge pixels filling aspect margins.
   if(m[4]>0)cx.drawImage(video,0,0,1,1,0,0,m[4],height);
   cx.drawImage(video,0,0,media.lightWidth,1,m[4],0,media.lightWidth*m[0],height);
   const right=m[4]+media.lightWidth*m[0];
   if(right<w)cx.drawImage(video,media.lightWidth-1,0,1,1,Math.max(0,right),0,w-Math.max(0,right),height);
  };
  // An immutable native F0, decoded by the same player as the light reveal.
  // The projected canvas stays mounted across question, entry, and reversal.
  const origin=document.createElement('canvas');
  origin.width=media.lightWidth;origin.height=media.lightHeight;
  let hasOrigin=false,originVisible=false;
  const captureOrigin=()=>{
   if(hasOrigin||lf.readyState<2||lf.seeking||!lf.paused||lf.currentTime!==0)return;
   const ctx=origin.getContext('2d',{alpha:false});if(!ctx)return;
   ctx.drawImage(lf,0,0);hasOrigin=true;
  };
  const paintOrigin=()=>{
   captureOrigin();
   const cv=lightCover.current,ctx=cv?.getContext('2d',{alpha:false});
   if(!cv||!ctx||!hasOrigin)return false;
   ctx.drawImage(origin,0,0);extendLightBackground(origin);
   cv.style.opacity='1';originVisible=true;lightCoverValid=true;
   el.dataset.heldPhotoAuthority='decoded-authentic-mobile-light-F0';
   return true;
  };
  const cacheLight=(video:HTMLVideoElement)=>{
   const cv=lightCover.current;if(!cv||video.readyState<2)return false;
   const cx=cv.getContext('2d',{alpha:false});if(!cx)return false;
   try{
    // One continuously populated visible surface. Native video remains the
    // true decode/PTS transport; a compositor startup gap cannot reveal black.
    cx.drawImage(video,0,0,media.lightWidth,media.lightHeight);
    extendLightBackground(video);originVisible=false;lightCoverValid=true;cv.style.opacity='1';return true;
   }catch{return false;}
  };

  const setReading=(qa:number,ea:number)=>{
   el.style.setProperty('--mobile-q',String(qa));el.style.setProperty('--mobile-e',String(ea));
   el.dataset.readingShade=String(Math.max(qa,ea));
   q.inert=qa<.99;q.setAttribute('aria-hidden',String(qa<.99));
   e.inert=ea<.99;e.setAttribute('aria-hidden',String(ea<.99));
  };
  const setLight=(mix:number)=>{
   lightMix=clamp(mix);const active=originVisible&&['question','backlight','reverse'].includes(beat)||(lightVisible||lightCoverValid&&lightMix>0)&&(beat==='backlight'||beat==='evidence'||beat==='exit'||lightMix>0);
   if(lightGroup.current)lightGroup.current.style.opacity=active?'1':'0';
   // Hard ownership switch only after a real light picture is ready. Hide the
   // entire approach so native-light bounds cannot expose a second clear actor.
   p.style.visibility=active?'hidden':'visible';
   el.dataset.photoOpacity=active?'1':'0';el.dataset.lightProgress=String(lightMix);
   el.style.setProperty('--mobile-field','#000');if(veil.current)veil.current.style.opacity='0';
   if(beat==='question')setReading(ease((performance.now()-questionLeadAt)/350),0);
   else if(beat==='evidence'||beat==='exit')setReading(0,1);
   else if(beat==='backlight')setReading(1-ease(lightMix/.38),ease((lightMix-.2)/.8));
   else setReading(0,0);
  };
  const sync=()=>{
   syncTouchPolicy();
   if(!next.current||!controls.current)return;
   next.current.disabled=!(beat==='question'||beat==='evidence');
   next.current.dataset.ready=String(!next.current.disabled);
   next.current.textContent=locale==='es'?(beat==='evidence'?'Volver a la pregunta':'Ver datos'):(beat==='evidence'?'Back to the question':'See the data');
   controls.current.dataset.active=String(retrying||beat!=='hero'&&beat!=='exit');
   if(retry.current){retry.current.hidden=!retrying;retry.current.disabled=false;}
   el.dataset.retryVisible=String(retrying);
   if(masthead){masthead.style.pointerEvents=retrying||beat!=='hero'&&beat!=='exit'?'none':oldMastheadPointer;if(retrying){masthead.style.setProperty('opacity','0','important');masthead.inert=true;}}
  };
  const reveal=(active:boolean,liveHero=false)=>{
   shown=active;el.style.opacity=active?'1':'0.001';el.dataset.arcCut=active?'live':'original';
   el.dataset.ownerLiveHandoff=active&&liveHero?'true':'false';announce();
  };
  const stopH=()=>{if(hfc)heroVideo?.cancelVideoFrameCallback?.(hfc);hfc=0;heroVideo=null;};
  const localCopy=async(video:HTMLVideoElement)=>{
   if(localTried.has(video))return;localTried.add(video);
   const local=video===r?media.reverseLocal:media.forwardLocal,expected=video===r?media.reverseSHA256:media.sha256,generation=sourceGenerations.get(video)||0;
   try{
    const response=await fetch(local,{cache:'force-cache'});if(!response.ok)throw Error('local-unavailable');
    const bytes=await response.arrayBuffer();
    if(crypto.subtle){const digest=await crypto.subtle.digest('SHA-256',bytes);const hash=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==expected)throw Error('local-identity');}
    if(disposed||failed||generation!==(sourceGenerations.get(video)||0))return;
    const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));blobURLs.push(url);sourceGenerations.set(video,generation+1);if(video===v){restartNeeded=true;forwardBlobURLs.add(url);}video.src=url;video.load();el.dataset.localMediaFallback=video===r?'reverse':'forward';
   }catch{localTried.delete(video);el.dataset.localMediaFallback='unavailable';}
  };
  const recover=(reason:string,target:'forward'|'reverse'|'hero'|'light'='forward',hard=true)=>{
   if(disposed||failed)return;
   retryTarget=target;if(!retrying)retryShownAt=performance.now();retrying=true;recoveryAllowsLeave=false;hardRecovery=hard;el.dataset.recoveryReason=reason;el.dataset.mediaState=hard?'retry':'loading';
   if(hard&&target==='light'&&lightCoverValid&&lightCover.current){lightCover.current.style.opacity='1';lf.style.opacity=lr.style.opacity='0';}
   if(hard){epoch++;lightEpoch++;v.pause();r.pause();lf.pause();lr.pause();pendingEntry=false;pendingReverse=false;holdPending=false;}
   if(target==='forward'&&!incomingPainted&&hard){
    stopH();setBeat('hero');foregroundAt(0);signal(null);restoreRegistration();lockedHeight=null;
    setLight(0);setReading(0,0);reveal(false);measure();
   }else if(hard&&(target==='reverse'||target==='forward'&&v.error)){
    // This is the original held photograph decoded from the approved movie,
    // never the rejected relit portrait. It stays in this scene, not a detour.
    frame=HOLD;projectMovie(frame);if(still.current)still.current.style.opacity='1';r.style.opacity='0';v.style.opacity='1';el.dataset.heldPhotoAuthority='approved-question-still';setBeat('question');paintOrigin();readAt=performance.now()-350;questionLeadAt=readAt;setLight(0);setReading(1,0);reveal(true);
   }
   if(hard&&reason==='video-paused'&&(target==='forward'||target==='reverse'))void localCopy(target==='reverse'?r:v);
   sync();if(!hard)schedule();
  };
  const play=(video:HTMLVideoElement,target:'forward'|'reverse'|'hero'=video===r?'reverse':video===v?'forward':'hero',prime=false)=>{
   video.defaultMuted=true;video.muted=true;video.defaultPlaybackRate=1;video.playbackRate=1;
   const token=epoch,generation=sourceGenerations.get(video)||0;lastPictureAt=performance.now();
   // Deliberately invoke play before any await. Manual retry calls this from
   // the trusted button event, without a frame gate or timer in between.
   try{const result=video.play();if(prime)void result?.then(()=>{
    if(disposed||failed||token!==epoch||generation!==(sourceGenerations.get(video)||0)||pendingEntry||!['outro','entry'].includes(beat))return;
    video.pause();try{rewindForward();}catch{}el.dataset.forwardGesturePrimed='true';
   },()=>{});void result?.catch(error=>{
    if(disposed||failed||token!==epoch||generation!==(sourceGenerations.get(video)||0))return;
    if(document.hidden||target==='hero'&&beat!=='return')return;
    if(error?.name==='AbortError'&&video.paused)return;
    recover(error?.name==='NotAllowedError'?'playback-not-allowed':'playback-unavailable',target);
   });}catch{recover('playback-unavailable',target);}
  };
  const rewindForward=()=>{
   if(forwardBlobURLs.has(v.currentSrc||v.src)){
    // Reset the same verified Blob without a decoder seek. Its native file
    // starts at zero; H keeps running while this hidden player prepares.
    sourceGenerations.set(v,(sourceGenerations.get(v)||0)+1);v.pause();vReady=false;v.load();
   }else if(v.readyState>=1)v.currentTime=.25/24;
  };
  const reverseStartTime=media.reverseFrameTimes[REVERSE_START]+.005;
  const cueReverse=()=>{
   if(!r.seeking&&r.readyState>=1&&Math.abs(r.currentTime-reverseStartTime)>.022)r.currentTime=reverseStartTime;
  };
  const prepare=()=>{
   vReady=v.readyState>=2&&!v.seeking;rReady=r.readyState>=2&&!r.seeking;
   try{rewindForward();cueReverse();}catch{/* later loaded/seeked events settle readiness */}
  };
  const reset=(systemTop=false)=>{
   epoch++;stopH();v.pause();r.pause();lf.pause();lr.pause();lightVisible=false;originVisible=false;lightCoverValid=false;if(lightCover.current)lightCover.current.style.opacity='0';holdPending=false;delete el.dataset.pendingHold;outgoing=null;gateAbs=null;lastH=null;hCycle=0;
   pendingEntry=pendingReverse=incomingPainted=retrying=hardRecovery=recoveryAllowsLeave=false;entryReprimes=0;playingForward=playingReverse=false;lockedHeight=null;
   if(still.current)still.current.style.opacity='0';
   // A native Home/top gesture owns its own scroll position.
   heroReadAt=performance.now();nativeIntroTouch=null;nativeIntroWheelConsumed=true;questionLeadAt=questionLeadAlpha=0;setBeat('hero');v.style.opacity='1';r.style.opacity='0';v.style.filter='none';frame=0;
   setLight(0);setReading(0,0);foregroundAt(0);signal(null);reveal(false);restoreRegistration();sync();measure();prepare();
  };
  const bypass=(jump:boolean)=>{
   if(disposed||failed)return;failed=true;epoch++;holdPending=false;touch=null;nativeTouchY=null;
   stopH();v.pause();r.pause();lf.pause();lr.pause();lightVisible=false;setBeat('exit');setReading(0,0);reveal(false);
   foregroundAt(0);signal(null);restoreRegistration();writeRunway();retrying=false;sync();onBypass?.(jump);
  };
  skip.current=()=>bypass(true);
  const picture=(f:number,mode:'forward'|'reverse')=>{
   frame=f;projectMovie(f);el.dataset.mediaFrame=String(f);el.dataset.playbackMode=mode;
   el.dataset.sourceIdentity=mode==='reverse'?(r.currentSrc||r.src):(v.currentSrc||v.src);
   v.style.filter=r.style.filter='none';el.dataset.sourceDefocus='0';
  };
  const questionAuthority=()=>{
   holdPending=false;delete el.dataset.pendingHold;const clockFrame=Math.max(MOTION_STOP,Math.min(media.frames-1,Math.floor(sourceTimeAt(v.currentTime)*24)));el.dataset.heldClockFrame=String(clockFrame);el.dataset.heldPacketFrame=lastPresentedForwardFrame===null?'unavailable':String(lastPresentedForwardFrame);el.dataset.heldPhotoAuthority='owned-source-'+MOTION_STOP+'-'+(media.frames-1);picture(MOTION_STOP,'forward');setBeat('question');readAt=performance.now();questionLeadAt=readAt-questionLeadAlpha*350;v.pause();v.style.filter='none';
   v.style.opacity='1';r.style.opacity='0';retrying=false;hardRecovery=false;paintOrigin();setLight(0);setReading(ease(questionLeadAlpha),0);sync();r.preload='auto';schedule();
  };
  // Native video planes may leave a transparent compositor frame as the
  // full-screen approach uncovers them. Mirror only the exact running H video
  // in its own existing crop, below its original ink overlay, for that transfer.
  let releaseHeroPaint=()=>{};
  const protectHeroPaint=(hv:HTMLVideoElement)=>{
   releaseHeroPaint();
   const holder=hv.parentElement;if(!holder||!hv.videoWidth||hv.readyState<2)return;
   const cover=document.createElement('canvas');cover.width=hv.videoWidth;cover.height=hv.videoHeight;
   cover.setAttribute('aria-hidden','true');cover.dataset.mobileReturnHeroPaint='true';
   Object.assign(cover.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'cover',pointerEvents:'none'});
   const cx=cover.getContext('2d',{alpha:false});if(!cx)return;
   const sample=document.createElement('canvas');sample.width=16;sample.height=20;
   const pixels=sample.getContext('2d',{willReadFrequently:true});
   const drawVerified=()=>{
    if(!pixels||hv.readyState<2||hv.seeking)return false;
    pixels.drawImage(hv,0,0,16,20);
    const d=pixels.getImageData(0,0,16,20).data;
    for(let i=0;i<d.length;i+=4){
     if(d[i]>45&&d[i]>d[i+1]*1.05&&d[i]>d[i+2]*1.15){cx.drawImage(hv,0,0);return true;}
    }
    return false;
   };
   let nativeHandle=0,animationHandle=0,lastTime=-1,active=true;
   const clear=()=>{active=false;hv.cancelVideoFrameCallback?.(nativeHandle);cancelAnimationFrame(animationHandle);cover.remove();};
   const draw=()=>{
    if(!active||disposed)return;
    if(lastTime!==hv.currentTime&&drawVerified())lastTime=hv.currentTime;
    if(beat==='hero'&&performance.now()-heroReadAt>360){
     // The true H stays on top; this real raster backs its initial paint.
     if(cover.previousSibling===hv)holder.insertBefore(cover,hv);
     if(performance.now()-heroReadAt>950){clear();return;}
    }
    if(hv.requestVideoFrameCallback)nativeHandle=hv.requestVideoFrameCallback(draw);else animationHandle=requestAnimationFrame(draw);
   };
   if(!drawVerified())return;holder.insertBefore(cover,hv.nextSibling);draw();releaseHeroPaint=clear;
  };
  const finishReturn=()=>{
   heroReadAt=performance.now();nativeIntroTouch=null;nativeIntroWheelConsumed=true;setBeat('hero');reveal(false);foregroundAt(0);signal(null);restoreRegistration();retrying=false;lockedHeight=null;sync();measure();
   v.pause();r.pause();prepare();outgoing=null;
  };
  const returnToHero=()=>{
   r.pause();returnRestoreAt=0;setBeat('return');at=0;returnStarted=performance.now();restoreRegistration();setReading(0,0);
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
   if(!hv){reset();return;}
   outgoing=hv;protectHeroPaint(hv);returnClock=hv.currentTime;returnPaintedAt=0;el.dataset.ownerLiveHandoff='true';announce();
   // Make the real hero eligible underneath the still-opaque reverse surface.
   // An advancing media clock alone can precede the remounted compositor layer.
   const token=epoch;
   if(hv.requestVideoFrameCallback)hv.requestVideoFrameCallback(()=>{
    if(!disposed&&epoch===token&&beat==='return')returnPaintedAt=performance.now();
   });
   play(hv);
   // Keep the one defocused M0 surface until the original H actually advances.
   // No simultaneous actor dissolve, H zoom, or forward M restart is needed.
   schedule();
  };
  const beginReverse=()=>{
   if(beat!=='question')return;
   v.pause();setReading(0,0);setLight(0);pendingReverse=true;entrySeekAt=performance.now();hardRecovery=false;retryTarget='reverse';
   // The opaque light holds the pose above the original reverse movie. Keep
   // its decoder eligible for WebKit presentation while awaiting the first
   // moving picture. Seeking again here can stall a correctly cued decoder.
   p.style.visibility='visible';r.style.opacity='1';v.style.opacity='0';
   try{if(r.error)r.load();cueReverse();}catch{}
   // Keep the actual question picture visible until reverse is painting.
   setBeat('reverse');play(r,'reverse');sync();schedule();
  };
  const playLight=(player:HTMLVideoElement,to:number)=>{
   const token=epoch,generation=lightEpoch;player.muted=true;player.playbackRate=1;
   const rejected=(error:unknown)=>{
    if(disposed||failed||document.hidden||token!==epoch||generation!==lightEpoch||beat!=='backlight'||lightTo!==to)return;
    if(error instanceof DOMException&&error.name==='AbortError'&&player.paused)return;
    recover('backlight-playback-unavailable','light');
   };
   try{void player.play()?.catch(rejected);}catch(error){rejected(error);}
  };
  const beginLight=(to:number)=>{
   if(to===1&&beat!=='question'||to===0&&beat!=='evidence')return;
   const player=to===1?lf:lr;retrying=false;hardRecovery=false;epoch++;lightEpoch++;v.pause();r.pause();lf.pause();lr.pause();lightFrom=lightMix;lightTo=to;lightAt=performance.now();
   lightExpected=(to===1?lightMix:1-lightMix)*media.lightDuration;
   if(lightCover.current)lightCover.current.style.opacity=originVisible||lightCoverValid&&lightMix>0?'1':'0';
   lightVisible=false;lastLightNative=-Infinity;lastLightClock=-1;lightClockSamples=0;setBeat('backlight');sync();
   pendingLightSeek=null;
   // Re-arm with this playback epoch before play, so the first decoded native
   // light picture is eligible rather than discarded as a stale callback.
   if(to===1){lf.cancelVideoFrameCallback?.(lfc);requestLightForward();}
   else{lr.cancelVideoFrameCallback?.(lrc);requestLightReverse();}
   try{
    if(player.error)player.load();
    if(player.readyState>=1){if(Math.abs(player.currentTime-lightExpected)>.012)player.currentTime=lightExpected;}
    else pendingLightSeek={player,epoch,generation:lightEpoch,time:lightExpected};
   }catch{recover('backlight-seek-unavailable','light');return;}
   playLight(player,to);schedule();
  };
  const release=()=>{
   if(beat!=='evidence')return;exitOrigin='evidence';setBeat('exit');el.dataset.arcScrollReleased='true';
   writeRunway();sync();
  };
  const chooseGate=(absolute:number)=>{
   const future=absolute+24;
   gateAbs=Math.min(...[97,195,292].map(g=>g+Math.ceil((future-g)/300)*300));
   gate=(((gateAbs%300)+300)%300) as 97|195|292;
   entryFrom={...identity};entryTo={...identity};entryAt=performance.now();restoreRegistration();
   el.dataset.entryGate=String(gate);
  };
  const startApproach=(nativeH:number)=>{
   if(pendingEntry||hardRecovery||beat!=='entry')return;
   // Some WebKit loads deliver loadeddata before the preceding seek settles.
   // Reacquire the actual paused opening picture at its native phase gate.
   if(!firstPictureReady&&v.readyState>=2&&!v.seeking&&v.currentTime<=.025)paintApproach(v,0);
   if(!firstPictureReady||v.readyState<2||v.seeking||v.currentTime>.025){try{rewindForward();}catch{};return;}
   outgoing=heroVideo||stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');stopH();
   const hv=outgoing;
   if(hv){const b=hv.getBoundingClientRect(),a=stage.getBoundingClientRect(),s=Math.max(b.width/864,b.height/1080);entrySourcePose=nativeEntryFromHero({scale:s,x:b.left-a.left+(b.width-864*s)/2,y:b.top-a.top+(b.height-1080*s)/2},gate);}
   else entrySourcePose=nativeEntryPose(w,h,gate);
   lockedHeight=h;lockedWidth=w;restoreRegistration();
   pendingEntry=true;entrySeekAt=performance.now();el.dataset.entryHeroNativeFrame=String(nativeH);el.dataset.entrySourceFrame='0';
   if(v.paused)play(v,'forward');
   if(!hardRecovery&&paintApproach(v,0))admitApproach(0,'decoded-source-zero-at-native-H-gate');
   schedule();
  };
  const admitApproach=(time:number,authority:string)=>{
   if(!pendingEntry||v.seeking||v.readyState<2||v.paused)return;
   if(time>.25){
    if(entryReprimes++<2){entrySeekAt=performance.now();try{rewindForward();if(v.paused)play(v,'forward');}catch{};return;}
    recover('video-ready-to-retry','forward');return;
   }
   pendingEntry=false;incomingPainted=true;retrying=hardRecovery=false;setBeat('approach');at=performance.now();
   el.dataset.presentationAuthority=authority;v.style.opacity='1';r.style.opacity='0';
   if(still.current)still.current.style.opacity='0';
   const old=outgoing;outgoing=null;
   const fading=fadeOriginalHero(old);
   picture(Math.max(0,Math.round(time*24)),'forward');setReading(0,0);reveal(true,fading);el.style.opacity='1';setLight(0);restoreRegistration();
   el.dataset.entryOpacity='1';el.dataset.handoffProgress='1';el.dataset.handoffCameraFrame='0';
   if(!fading){old?.pause();releaseHeroPaint();}sync();schedule();
  };
  const watchH=(mediaTime?:number)=>{
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
   if(!hv||disposed||failed||beat!=='entry'||pendingEntry||hardRecovery)return;
   heroVideo=hv;const n=((Math.round((mediaTime??hv.currentTime)*60)%300)+300)%300;
   if(lastH!==null&&lastH-n>150)hCycle++;lastH=n;const absolute=n+hCycle*300;
   el.dataset.heroNativeFrame=String(n);if(gateAbs===null)chooseGate(absolute);
   // The exact native gate remains preferred, but sparse/missing rVFC does
   // not invalidate healthy media. A bounded native-clock crossing is enough.
   if(gateAbs!==null&&absolute>=gateAbs&&absolute-gateAbs<=1&&performance.now()-entryAt>=300)startApproach(n);
   else if(gateAbs!==null&&absolute>gateAbs+1)chooseGate(absolute);
  };
  const requestHero=()=>{
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(!hv||!hv.requestVideoFrameCallback||disposed||beat!=='entry'||pendingEntry)return;
   heroVideo=hv;hfc=hv.requestVideoFrameCallback((_,m)=>{lastHeroNative=performance.now();watchH(m.mediaTime);requestHero();});
  };
  const beginOutro=()=>{
   releaseHeroPaint();
   if(beat!=='hero'||failed||hardRecovery||document.hidden||reduced())return;
   lockedHeight=h;lockedWidth=w;incomingPainted=false;pendingEntry=false;entryReprimes=0;entryStarted=performance.now();
   entrySourcePose=null;restoreRegistration();
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(hv?.paused)play(hv,'hero');
   // Authorize this actual element in the trusted gesture/retry stack. Pause
   // and re-prime its hidden opening as soon as play resolves, before the gate.
   play(v,'forward',true);
   if(hardRecovery||retrying)return;
   top=root.getBoundingClientRect().top+scrollY;lastY=scrollY;syncTouchPolicy();
   const tr=tracked(),start=Math.min(Number(tr?.dataset.signalReveal)||0,Number(tr?.dataset.signalEnd)||0);
   outroMS=signalTravelMs(start,signalStart.head/24,HERO_ENTRANCE_RATE);
   at=performance.now();gateAbs=null;lastH=null;hCycle=0;setBeat('outro');if(hv)protectHeroPaint(hv);reserveNativeRunway();sync();schedule();
  };
  const requestOwnedHold=()=>{
   if(holdPending||beat!=='approach'||v.seeking||v.readyState<2)return;
   const time=v.currentTime,source=v.currentSrc||v.src;
   if(sourceTimeAt(time)<MOTION_STOP/24)return;
   if(source!==new URL(media.forward,location.href).href&&!forwardBlobURLs.has(source)){recover('unverified-media-source','forward');return;}
   if(time>media.duration+.003){recover('held-photo-unavailable','forward');return;}
   // The photograph is already stationary from source112 (small
   // codec-only differences). Avoid a costly seek for an already valid hold.
   holdPending=true;v.pause();el.dataset.pendingHold='approved-source-tail';
   captureOrigin();if(hasOrigin){questionAuthority();return;}
   const token=epoch,generation=sourceGenerations.get(v)||0;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(disposed||failed||token!==epoch||generation!==(sourceGenerations.get(v)||0)||beat!=='approach'||!holdPending)return;
    if(v.paused&&!v.seeking&&v.readyState>=2&&sourceTimeAt(v.currentTime)>=MOTION_STOP/24&&v.currentTime<=media.duration+.003){captureOrigin();if(hasOrigin)questionAuthority();else recover('backlight-origin-loading','forward',false);}
    else recover('held-photo-unavailable','forward');
   }));
  };
  const forwardFrame=(time:number,native=true)=>{
   if(disposed||failed)return;
   const sourceTime=sourceTimeAt(time),f=Math.max(0,Math.min(media.frames-1,native?Math.round(sourceTime*24):Math.floor(sourceTime*24)));
   if(f===0&&!v.seeking)vReady=true;
   if(f!==lastForward){lastPictureAt=performance.now();lastForward=f;}
   if(!incomingPainted&&f===0)paintApproach(v,0);
   if(pendingEntry){admitApproach(time,'native-rvfc');}
   if(beat==='return')return;
   if(beat!=='approach')return;
   if(f>=MOTION_STOP){requestOwnedHold();return;}
   if(!paintApproach(v,f)){recover('forward-surface-unavailable','forward');return;}
   picture(f,'forward');
   questionLeadAlpha=clamp((sourceTime-(MOTION_STOP-5)/24)/.35);setReading(ease(questionLeadAlpha),0);
   // The hard cut already transferred ownership at the matched native H gate.
   // H remains untouched; only this one real M surface resolves and enlarges.
  };
  const reverseFrame=(time:number)=>{
   if(disposed||failed)return;
   const f=Math.max(0,frameAt(time,media.reverseFrameTimes)-REVERSE_START);
   if(f===0&&!r.seeking)rReady=true;
   if(f!==lastReverse){lastPictureAt=performance.now();lastReverse=f;}
   if(beat!=='reverse')return;
   if(r.seeking||r.readyState<2||r.paused&&!r.ended||pendingReverse&&f<1)return;
   if(!paintApproach(r,HOLD-f)){recover('reverse-surface-unavailable','reverse');return;}
   if(pendingReverse){if(r.seeking||r.readyState<2||r.paused||f<1)return;originVisible=false;lightVisible=false;setLight(0);pendingReverse=false;retrying=hardRecovery=false;r.style.opacity='1';reverseCoverUntil=f+3;
    const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(hv){hv.pause();try{hv.currentTime=(gate+.25)/60;}catch{}}
    sync();}
   // Keep the already painted Q surface while the reverse compositor warms.
   // Rewinding its decoder on the first reverse packet can briefly clear it.
   if(f>=reverseCoverUntil&&v.style.opacity!=='0'){
    v.style.opacity='0';if(still.current)still.current.style.opacity='0';
    vReady=false;try{v.currentTime=.25/24;}catch{}
   }
   el.dataset.reverseTransportFrame=String(f);picture(HOLD-f,'reverse');
   if(f>=HOLD){r.pause();returnToHero();}
  };
  const requestForward=()=>{if(!disposed&&v.requestVideoFrameCallback)vfc=v.requestVideoFrameCallback((_,m)=>{lastNativeV=performance.now();lastPresentedForwardFrame=Math.round(sourceTimeAt(m.mediaTime)*24);forwardFrame(m.mediaTime);requestForward();});};
  const requestReverse=()=>{if(!disposed&&r.requestVideoFrameCallback)rfc=r.requestVideoFrameCallback((_,m)=>{lastNativeR=performance.now();reverseFrame(m.mediaTime);requestReverse();});};
  const loadedForward=()=>{vReady=v.readyState>=2&&!v.seeking;if(vReady&&!incomingPainted&&sourceTimeAt(v.currentTime)<1/24)paintApproach(v,0);};
  const loadedReverse=()=>{if(r.paused&&!pendingReverse&&beat!=='reverse')cueReverse();rReady=r.readyState>=2&&!r.seeking;};
  const seekedForward=()=>{loadedForward();};
  const seekedReverse=()=>{loadedReverse();};
  const onImage=()=>{void img.decode().then(()=>{if(disposed)return;imgReady=true;measure();}).catch(()=>{if(!disposed)imgReady=false;});};
  const update=()=>{
   raf=0;if(disposed||failed||document.hidden)return;const now=performance.now();
   if(beat==='outro'){
    const u=outroMS?clamp((now-at)/outroMS):1;signal(u);foregroundAt(u);
    if(u>=1){setBeat('entry');entryStarted=now;entryDeadline=now+15000;watchH();requestHero();}
   }
   if(beat==='entry'&&!hardRecovery){
    const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
    // Sample the real playback clock between sparse native callbacks. A
    // 120ms blind interval can skip the calibrated two-frame gait window.
    if(!hv?.requestVideoFrameCallback||now-lastHeroNative>34)watchH();
    restoreRegistration();
    if(now-entryStarted>3000&&!retrying)recover('video-loading','forward',false);
    if(now>entryDeadline)recover('video-loading','forward');
   }
   if(beat==='question')setReading(ease((now-questionLeadAt)/350),0);
   if(beat==='backlight'&&!hardRecovery){
    const player=lightTo===1?lf:lr,u=clamp(player.currentTime/media.lightDuration);
    if(player.currentTime-lastLightClock>1/30){lastLightClock=player.currentTime;lightClockSamples++;}
    // Sparse native callbacks are not themselves a decoder failure. Require
    // an advancing nonseeking player; label the bounded fallback honestly.
    if(now-lastLightNative>120&&now-lightAt>120&&lightClockSamples>=2&&player.readyState>=2&&!player.seeking&&!player.paused&&player.currentTime>=lightExpected+.025){if(cacheLight(player)){lightVisible=true;el.dataset.lightAuthority='advancing-clock-fallback';}else recover('backlight-surface-unavailable','light');}
    if(lightVisible){lf.style.opacity=lr.style.opacity='0';setLight(lightTo===1?u:1-u);}
    if(player.ended){
     if(!lightVisible){recover('backlight-not-presented','light');}
     else{player.pause();setLight(lightTo);if(lightTo===1){setBeat('evidence');readAt=now;setReading(0,1);}else{lightVisible=false;setBeat('question');paintOrigin();readAt=now-350;questionLeadAt=readAt;setLight(0);setReading(1,0);}sync();}
    }
    if(now-lightAt>15000&&!player.ended)recover('backlight-loading','light');
   }
   if(beat==='return'&&!hardRecovery){
    if(!at&&outgoing&&!outgoing.paused&&outgoing.readyState>=2&&Math.abs(outgoing.currentTime-returnClock)>.015){
     const nativeReady=returnPaintedAt>0&&now-returnPaintedAt>=16;
     const clockReady=!outgoing.requestVideoFrameCallback&&now-returnStarted>=66;
     if((nativeReady||clockReady)&&outgoing.closest('[data-glow-state="playing"]'))at=now;
    }
    if(!at&&now-returnStarted>3000)recover('opening-paused','hero');
    restoreRegistration();
    if(at&&!returnRestoreAt){returnRestoreAt=now;reveal(false);}
    if(returnRestoreAt){const u=clamp((now-returnRestoreAt)/350);foregroundAt(1-u);if(u>=1)finishReturn();}
   }
   // rVFC enhances the presented-frame clock. Its absence/sparsity is not a
   // media failure: playing plus an advancing currentTime supplies continuity.
   const vc=v.currentTime,rc=r.currentTime;
   if(vc!==lastVClock){lastVClock=vc;if(!v.paused)lastPictureAt=now;}
   if(rc!==lastRClock){lastRClock=rc;if(!r.paused)lastPictureAt=now;}
   if(pendingEntry&&!v.paused&&v.readyState>=2&&!v.seeking&&vc>.022&&now-entrySeekAt>35)admitApproach(vc,'playing-media-clock');
   if((beat==='approach'||beat==='return')&&!v.paused&&v.readyState>=2&&!v.seeking&&now-lastNativeV>90)forwardFrame(vc,false);
   if(beat==='reverse'&&!r.paused&&r.readyState>=2&&!r.seeking&&now-lastNativeR>90)reverseFrame(rc);
   if(beat==='approach'&&holdPending&&hasOrigin&&!hardRecovery)questionAuthority();
   if(beat==='approach'&&!holdPending&&sourceTimeAt(vc)>=MOTION_STOP/24)requestOwnedHold();
   if((beat==='approach'||beat==='reverse')&&!hardRecovery&&now-lastPictureAt>5000)recover('video-paused',beat==='reverse'?'reverse':'forward');
   if(pendingReverse&&now-entrySeekAt>3000&&!retrying)recover('reverse-loading','reverse',false);
   if(!hardRecovery&&beat!=='hero'&&beat!=='exit'&&!(beat==='question'&&now-readAt>400)&&beat!=='evidence')schedule();
  };
  function schedule(){if(!raf&&!disposed)raf=requestAnimationFrame(update);}
  const pinned=()=>!failed&&!reduced()&&withinOpening();
  const isControl=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('a,button,input,select,textarea,[contenteditable=true]');
  const isNativePanel=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('input,select,textarea,[contenteditable]:not([contenteditable=false]),[role=dialog],[aria-modal=true],[data-mobile-native-scroll]');
  const panelCanScroll=(target:EventTarget|null,delta:number)=>{
   if(beat!=='evidence'||!(target instanceof Node)||!e.contains(target)||e.scrollHeight<=e.clientHeight+1)return false;
   return delta>0?e.scrollTop<e.scrollHeight-e.clientHeight-1:e.scrollTop>1;
  };
  const intent=(delta:number,began:number)=>{
   if(!delta||!pinned())return false;
   if(retrying){
    // Momentum from the failed first gesture is not consent to skip ahead.
    if(began<=retryShownAt)return true;
    if(delta>0&&beat==='question'){beginLight(1);return true;}
    if(delta>0)recoveryAllowsLeave=true;
    return false;
   }
   if(delta>0){
    if(beat==='hero'&&began>heroReadAt)beginOutro();
    else if(beat==='question'&&began>readAt)beginLight(1);
    else if(beat==='evidence'&&began>readAt){release();return false;}
    return beat!=='exit';
   }
   if(beat==='outro'||beat==='entry'){reset();return true;}
   if(beat==='question'){if(began>readAt)beginReverse();return true;}
   if(beat==='evidence'){if(began>readAt)beginLight(0);return true;}
   if(beat==='backlight'||beat==='approach'||beat==='reverse'||beat==='return')return true;
   return false;
  };
  const wheel=(ev:WheelEvent)=>{
   if(ev.ctrlKey||Math.abs(ev.deltaX)>Math.abs(ev.deltaY)||isNativePanel(ev.target)||panelCanScroll(ev.target,ev.deltaY))return;
   const now=performance.now();lastNativeAt=now;lastNativeDirection=Math.sign(ev.deltaY);
   if(now-wheelAt>180||Math.sign(ev.deltaY)!==Math.sign(wheelSum)){wheelBegan=now;wheelSum=0;}
   wheelAt=now;wheelSum+=ev.deltaY;
   if(!pinned()||beat==='exit')return;
   if(Math.abs(wheelSum)<8){if(ev.cancelable)ev.preventDefault();return;}
   if(intent(wheelSum,wheelBegan)&&ev.cancelable)ev.preventDefault();
  };
  const touchStart=(ev:TouchEvent)=>{
   if(ev.touches.length!==1||isNativePanel(ev.target)){touch=null;return;}
   const point=ev.touches[0],now=performance.now();
   lastNativeAt=now;lastNativeDirection=0;
   touch={x:point.clientX,y:point.clientY,startX:point.clientX,startY:point.clientY,began:now,target:ev.target,eligible:pinned()&&beat!=='exit',control:isControl(ev.target),axis:'pending'};
  };
  const touchMove=(ev:TouchEvent)=>{
   if(!touch||ev.touches.length!==1)return;
   const point=ev.touches[0],total=touch.startY-point.clientY,across=touch.startX-point.clientX,delta=touch.y-point.clientY;
   touch.x=point.clientX;touch.y=point.clientY;
   lastNativeAt=performance.now();lastNativeDirection=Math.sign(delta);
   if(!touch.eligible||!pinned()||beat==='exit')return;
   if(touch.axis==='pending'&&Math.max(Math.abs(total),Math.abs(across))>=8)touch.axis=Math.abs(total)>=Math.abs(across)?'vertical':'horizontal';
   if(touch.axis==='horizontal'||panelCanScroll(touch.target,delta))return;
   // A fresh onward/recovery swipe must remain native from its first move.
   // Once canceled, a browser cannot relatch panning halfway through a touch.
   if(total>0&&Math.abs(total)>=Math.abs(across)&&(beat==='evidence'&&touch.began>readAt||retrying&&beat!=='question'&&touch.began>retryShownAt)){
    if(intent(delta,touch.began)){if(ev.cancelable)ev.preventDefault();}else touch.eligible=false;
    return;
   }
   // Consume even the sub-threshold vertical moves. Letting those scroll
   // first latches native panning before the animation can claim the swipe.
   if(touch.axis==='pending'){if(!touch.control&&Math.abs(total)>=Math.abs(across)&&ev.cancelable)ev.preventDefault();return;}
   if(intent(delta,touch.began)&&ev.cancelable)ev.preventDefault();
  };
  const touchEnd=()=>{touch=null;nativeTouchY=null;};
  const key=(ev:KeyboardEvent)=>{
   if(failed||isControl(ev.target)||ev.altKey||ev.ctrlKey||ev.metaKey)return;
   if(ev.key==='Home'){reset(true);return;}
   const delta=['ArrowDown','PageDown',' '].includes(ev.key)?1:['ArrowUp','PageUp'].includes(ev.key)?-1:0;
   if(delta){lastNativeAt=performance.now();lastNativeDirection=delta;if(intent(delta,ev.timeStamp))if(ev.cancelable)ev.preventDefault();}
  };
  const abandonNative=()=>{
   if(failed||beat==='exit'&&exitOrigin==='native')return;
   epoch++;lightEpoch++;stopH();v.pause();r.pause();lf.pause();lr.pause();holdPending=false;pendingEntry=pendingReverse=false;retrying=hardRecovery=false;
   exitOrigin='native';setBeat('exit');lightVisible=false;setLight(0);setReading(0,0);reveal(false);foregroundAt(0);signal(null);restoreRegistration();sync();onBypass?.(false);
  };
  const consumeNativeIntro=(source:string)=>{
   if(beat!=='hero'||failed||retrying||document.hidden||reduced()||!withinOpening())return false;
   const now=performance.now(),t=nativeIntroTouch;
   const touchIntent=!!t&&t.eligible&&!t.consumed&&t.began>heroReadAt&&now-t.at<700&&Math.max(t.startY-t.lastY,scrollY-t.startScroll)>=8&&Math.abs(t.startX-t.lastX)<=Math.max(8,t.startY-t.lastY);
   const wheelIntent=!nativeIntroWheelConsumed&&nativeIntroWheelBegan>heroReadAt&&now-nativeIntroWheelAt<250&&nativeIntroWheelSum>=8;
   if(!touchIntent&&!wheelIntent)return false;
   if(touchIntent&&t)t.consumed=true;if(wheelIntent)nativeIntroWheelConsumed=true;
   el.dataset.nativeIntroSource=source;beginOutro();return true;
  };
  const scroll=()=>{
   if(failed)return;
   const y=scrollY;
   // A first native pan may have latched before JS/touch-action ownership.
   // Its one fresh intent can start H; inertia never advances Q or E.
   const t=nativeIntroTouch,nativeRecent=!!t&&t.eligible&&t.began>heroReadAt&&performance.now()-t.at<700&&Math.max(t.startY-t.lastY,y-t.startScroll)>=8&&Math.abs(t.startX-t.lastX)<=Math.max(8,t.startY-t.lastY);
   if(nativeRecent&&['hero','outro','entry','approach','question'].includes(beat)&&y>top)reserveNativeRunway();
   consumeNativeIntro('native-scroll');
   if(retrying&&recoveryAllowsLeave&&y>lastY){abandonNative();}
   else if(y>top+Math.max(0,root.getBoundingClientRect().height-h)+3){if(beat==='evidence')release();else if(beat!=='exit')abandonNative();}
   else if(beat==='exit'&&y<lastY&&withinOpening()){
    if(exitOrigin==='native')reset(true);else{setBeat('evidence');sync();}
   }
   lastY=y;syncTouchPolicy();
  };
  const noteWheel=(ev:WheelEvent)=>{
   const now=performance.now();if(retrying&&ev.deltaY>0&&now-lastNativeWheelAt>180&&now>retryShownAt)recoveryAllowsLeave=true;
   lastNativeWheelAt=lastNativeAt=now;lastNativeDirection=Math.sign(ev.deltaY);
   if(!ev.isTrusted||ev.ctrlKey||Math.abs(ev.deltaX)>Math.abs(ev.deltaY)||isNativePanel(ev.target)||panelCanScroll(ev.target,ev.deltaY))return;
   if(now-nativeIntroWheelAt>180||Math.sign(ev.deltaY)!==Math.sign(nativeIntroWheelSum)){nativeIntroWheelBegan=now;nativeIntroWheelSum=0;nativeIntroWheelConsumed=false;}
   nativeIntroWheelAt=now;nativeIntroWheelSum+=ev.deltaY;consumeNativeIntro('native-wheel');
  };
  const noteTouchStart=(ev:TouchEvent)=>{
   nativeGestureBegan=performance.now();nativeTouchY=ev.touches.length===1?ev.touches[0].clientY:null;
   if(!ev.isTrusted||ev.touches.length!==1||isNativePanel(ev.target)){nativeIntroTouch=null;return;}
   const p=ev.touches[0];nativeIntroTouch={began:nativeGestureBegan,at:nativeGestureBegan,startX:p.clientX,startY:p.clientY,lastX:p.clientX,lastY:p.clientY,startScroll:scrollY,eligible:openingVisible(),consumed:false};
  };
  const noteTouchMove=(ev:TouchEvent)=>{
   if(nativeTouchY!==null&&ev.touches.length===1){lastNativeAt=performance.now();lastNativeDirection=Math.sign(nativeTouchY-ev.touches[0].clientY);if(retrying&&nativeGestureBegan>retryShownAt&&lastNativeDirection>0)recoveryAllowsLeave=true;nativeTouchY=ev.touches[0].clientY;}else nativeTouchY=null;
   if(!ev.isTrusted||!nativeIntroTouch||ev.touches.length!==1)return;
   const p=ev.touches[0];nativeIntroTouch.at=performance.now();nativeIntroTouch.lastX=p.clientX;nativeIntroTouch.lastY=p.clientY;consumeNativeIntro('trusted-touch-move');
  };
  const noteTouchEnd=(ev:TouchEvent)=>{
   touch=null;nativeTouchY=null;
   if(!ev.isTrusted||!nativeIntroTouch)return;
   const p=ev.changedTouches[0];if(p){nativeIntroTouch.lastX=p.clientX;nativeIntroTouch.lastY=p.clientY;}
   nativeIntroTouch.at=performance.now();consumeNativeIntro(ev.type==='touchcancel'?'trusted-touch-cancel':'trusted-touch-end');
  };
  const entrySwipe=()=>{if(!failed&&!retrying&&beat==='hero'&&openingVisible()&&!document.hidden&&!reduced())beginOutro();};
  const forwardError=()=>{restartNeeded=true;el.dataset.forwardError=String(v.error?.code??0);void localCopy(v);if(['outro','entry','approach','return'].includes(beat))recover('forward-media-unavailable','forward');else if(beat==='question'&&still.current)still.current.style.opacity='1';};
  const reverseError=()=>{rReady=false;el.dataset.reverseError=String(r.error?.code??0);void localCopy(r);if(beat==='reverse')recover('reverse-media-unavailable','reverse');};
  const visibility=()=>{syncTouchPolicy();if(document.hidden){v.pause();r.pause();lf.pause();lr.pause();}else{if(!hardRecovery&&['outro','entry','approach'].includes(beat)&&!holdPending)play(v);if(!hardRecovery&&beat==='reverse')play(r);if(!hardRecovery&&beat==='backlight')playLight(lightTo===1?lf:lr,lightTo);schedule();}};
  const retryPlayback=()=>{
   const target=retryTarget;epoch++;hardRecovery=false;retrying=false;recoveryAllowsLeave=false;sync();
   if(target==='light'){
    const to=lightTo;setBeat(to===1?'question':'evidence');beginLight(to);return;
   }
   if(target==='reverse'){
    if(beat!=='question')setBeat('question');beginReverse();return;
   }
   if(target==='hero'){
    const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(hv)play(hv,'hero');returnToHero();return;
   }
   if(!incomingPainted||restartNeeded||v.error){
    const reload=!!v.error;reset();restartNeeded=false;
    if(reload){sourceGenerations.set(v,(sourceGenerations.get(v)||0)+1);localTried.delete(v);v.load();}
    beginOutro();
   }else{setBeat('approach');lastPictureAt=performance.now();play(v,'forward');schedule();}
  };
  const activateRetry=(event:Event)=>{
   if(event.type==='touchend'&&event.cancelable)event.preventDefault();
   if(!retrying||performance.now()-lastRetryActivation<500)return;
   lastRetryActivation=performance.now();
   if(event.type==='touchend'&&event.cancelable)event.preventDefault();
   retryPlayback();
  };
  const explicitNext=()=>{if(beat==='question')beginLight(1);else if(beat==='evidence')beginLight(0);};
  const activateNext=(event:Event)=>{
   if(event.type==='touchend'&&event.cancelable)event.preventDefault();
   if(next.current?.disabled||performance.now()-lastNextActivation<500)return;
   lastNextActivation=performance.now();if(event.type==='touchend'&&event.cancelable)event.preventDefault();explicitNext();
  };
  const activateSkip=(event:Event)=>{
   if(event.cancelable)event.preventDefault();if(performance.now()-lastSkipActivation<500)return;
   lastSkipActivation=performance.now();skip.current();
  };
  v.defaultMuted=r.defaultMuted=true;v.muted=r.muted=true;v.playbackRate=r.playbackRate=1;v.loop=r.loop=false;
  const lightFrame=(video:HTMLVideoElement,reverse:boolean,token:number,time:number)=>{
   if(disposed||failed||hardRecovery||retrying||token!==lightEpoch||video.seeking||video.readyState<2||time<lightExpected-.025)return;
   if(beat==='backlight'&&(lightTo===0)===reverse){if(!cacheLight(video)){recover('backlight-surface-unavailable','light');return;}lastLightNative=performance.now();lightVisible=true;lf.style.opacity=lr.style.opacity='0';el.dataset.lightAuthority='native-rvfc';el.dataset.lightFrame=String(Math.round(time*24));schedule();}
  };
  const requestLightForward=()=>{const token=lightEpoch;if(!disposed&&lf.requestVideoFrameCallback)lfc=lf.requestVideoFrameCallback((_,m)=>{lightFrame(lf,false,token,m.mediaTime);requestLightForward();})};
  const requestLightReverse=()=>{const token=lightEpoch;if(!disposed&&lr.requestVideoFrameCallback)lrc=lr.requestVideoFrameCallback((_,m)=>{lightFrame(lr,true,token,m.mediaTime);requestLightReverse();})};
  const lightMetadata=(event:Event)=>{
   const seek=pendingLightSeek;
   if(!seek||event.currentTarget!==seek.player)return;
   pendingLightSeek=null;
   if(disposed||failed||hardRecovery||seek.epoch!==epoch||seek.generation!==lightEpoch||beat!=='backlight')return;
   try{if(Math.abs(seek.player.currentTime-seek.time)>.012)seek.player.currentTime=seek.time;}catch{recover('backlight-seek-unavailable','light');}
  };
  const lightError=(event:Event)=>{
   if(beat==='backlight'&&!hardRecovery&&event.currentTarget===(lightTo===1?lf:lr))recover('backlight-media-unavailable','light');
   else if(beat==='evidence'&&event.currentTarget===lf&&lightCoverValid&&lightCover.current){lightCover.current.style.opacity='1';lf.style.opacity='0';el.dataset.recoveryReason='held-light-surface-preserved';}
  };lf.addEventListener('loadeddata',captureOrigin);lf.addEventListener('seeked',captureOrigin);captureOrigin();lf.addEventListener('error',lightError);lr.addEventListener('error',lightError);lf.addEventListener('loadedmetadata',lightMetadata);lr.addEventListener('loadedmetadata',lightMetadata);
  lf.muted=lr.muted=true;lf.defaultMuted=lr.defaultMuted=true;lf.playbackRate=lr.playbackRate=1;lf.style.opacity='0';lr.style.opacity='0';img.style.opacity='0';if(lightCover.current)lightCover.current.style.opacity='0';requestLightForward();requestLightReverse();
  measure();syncTouchPolicy();if(scrollY>top+Math.max(0,root.getBoundingClientRect().height-h)+3)abandonNative();el.style.opacity='0.001';setLight(0);sync();requestForward();requestReverse();onImage();loadedForward();loadedReverse();
  v.addEventListener('loadeddata',loadedForward);v.addEventListener('seeked',seekedForward);v.addEventListener('error',forwardError);
  r.addEventListener('loadeddata',loadedReverse);r.addEventListener('seeked',seekedReverse);r.addEventListener('error',reverseError);
  const endedForward=()=>forwardFrame(v.currentTime),endedReverse=()=>reverseFrame(media.reverseDuration);
  v.addEventListener('ended',endedForward);r.addEventListener('ended',endedReverse);img.addEventListener('load',onImage);
  stage.addEventListener('wheel',wheel,{passive:false});stage.addEventListener('touchstart',touchStart,{passive:true});stage.addEventListener('touchmove',touchMove,{passive:false});stage.addEventListener('touchend',touchEnd,{passive:true});stage.addEventListener('touchcancel',touchEnd,{passive:true});
  window.addEventListener('wheel',noteWheel,{passive:true});window.addEventListener('touchstart',noteTouchStart,{passive:true});window.addEventListener('touchmove',noteTouchMove,{passive:true});window.addEventListener('touchend',noteTouchEnd,{passive:true});window.addEventListener('touchcancel',noteTouchEnd,{passive:true});window.addEventListener('keydown',key);window.addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',visibility);
  retry.current?.addEventListener('click',activateRetry);retry.current?.addEventListener('pointerup',activateRetry);retry.current?.addEventListener('touchend',activateRetry,{passive:false});
  next.current?.addEventListener('click',activateNext);next.current?.addEventListener('pointerup',activateNext);next.current?.addEventListener('touchend',activateNext,{passive:false});skipLink.current?.addEventListener('click',activateSkip);skipLink.current?.addEventListener('pointerup',activateSkip);skipLink.current?.addEventListener('touchend',activateSkip,{passive:false});const resize=new ResizeObserver(measure);resize.observe(stage);
  stage.addEventListener('eva-mobile-entry-swipe',entrySwipe);stage.dataset.mobileEntryReady='true';
  const bridge=(window as typeof window&{__evaMobileEntry?:{take:(stage:HTMLElement)=>boolean}}).__evaMobileEntry;
  if(bridge?.take(stage))entrySwipe();
  return()=>{
   stage.removeEventListener('eva-mobile-entry-swipe',entrySwipe);delete stage.dataset.mobileEntryReady;
   disposed=true;clearOutgoingFade?.();releaseHeroPaint();pendingLightSeek=null;skip.current=()=>{};stopH();cancelAnimationFrame(raf);v.cancelVideoFrameCallback?.(vfc);r.cancelVideoFrameCallback?.(rfc);v.pause();r.pause();lf.pause();lr.pause();lf.cancelVideoFrameCallback?.(lfc);lr.cancelVideoFrameCallback?.(lrc);resize.disconnect();lf.removeEventListener('loadeddata',captureOrigin);lf.removeEventListener('seeked',captureOrigin);lf.removeEventListener('error',lightError);lr.removeEventListener('error',lightError);lf.removeEventListener('loadedmetadata',lightMetadata);lr.removeEventListener('loadedmetadata',lightMetadata);
   v.removeEventListener('loadeddata',loadedForward);v.removeEventListener('seeked',seekedForward);v.removeEventListener('error',forwardError);v.removeEventListener('ended',endedForward);
   r.removeEventListener('loadeddata',loadedReverse);r.removeEventListener('seeked',seekedReverse);r.removeEventListener('error',reverseError);r.removeEventListener('ended',endedReverse);img.removeEventListener('load',onImage);
   stage.removeEventListener('wheel',wheel);stage.removeEventListener('touchstart',touchStart);stage.removeEventListener('touchmove',touchMove);stage.removeEventListener('touchend',touchEnd);stage.removeEventListener('touchcancel',touchEnd);
   window.removeEventListener('wheel',noteWheel);window.removeEventListener('touchstart',noteTouchStart);window.removeEventListener('touchmove',noteTouchMove);window.removeEventListener('touchend',noteTouchEnd);window.removeEventListener('touchcancel',noteTouchEnd);window.removeEventListener('keydown',key);window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',visibility);next.current?.removeEventListener('click',activateNext);next.current?.removeEventListener('pointerup',activateNext);next.current?.removeEventListener('touchend',activateNext);skipLink.current?.removeEventListener('click',activateSkip);skipLink.current?.removeEventListener('pointerup',activateSkip);skipLink.current?.removeEventListener('touchend',activateSkip);
   retry.current?.removeEventListener('click',activateRetry);retry.current?.removeEventListener('pointerup',activateRetry);retry.current?.removeEventListener('touchend',activateRetry);if(masthead)masthead.style.pointerEvents=oldMastheadPointer;for(const url of blobURLs)URL.revokeObjectURL(url);
   root.style.height=oldHeight;stage.removeAttribute('data-mobile-scroll-owned');restoreRegistration();signal(null);
   for(const prior of chrome){const n=prior.node;if(prior.opacity)n.style.setProperty('opacity',prior.opacity,prior.priority);else n.style.removeProperty('opacity');if(prior.transition)n.style.setProperty('transition',prior.transition,prior.transitionPriority);else n.style.removeProperty('transition');n.inert=prior.inert;if(prior.aria===null)n.removeAttribute('aria-hidden');else n.setAttribute('aria-hidden',prior.aria);n.toggleAttribute('data-runner-hidden',prior.hidden);}
  };
 },[locale,onBypass]);
 return <><style>{'.mobile-approved-runner-arc .mobile-runner-plane>[data-mobile-runner-video],.mobile-approved-runner-arc .mobile-runner-plane>[data-mobile-runner-reverse]{opacity:0!important}'}</style><div ref={layer} className="runner-arc mobile-approved-runner-arc" data-mobile-runner="true" data-arc-mode="trigger" data-arc-beat="hero" data-arc-cut="original" data-light-origin-frame="authentic-v4-native-mobile" data-selected-option={media.option} data-backlight-source={media.backlight}>

  <MobileTailShadowMatch/>
  <div ref={plane} className="mobile-runner-plane">
   <video ref={forward} data-mobile-runner-video src={media.forward} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
   <video ref={backward} data-mobile-runner-reverse src={media.reverse} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
   <img ref={still} data-mobile-question-still src={media.question} width={media.width} height={media.height} alt="" loading="eager" decoding="async"/>
   <canvas ref={forwardSurface} data-mobile-approach-surface width={1080} height={1920} aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',zIndex:2,opacity:0,pointerEvents:'none'}}/>
  </div>
  <div ref={lightGroup} className="mobile-original-backlight-group">
   <canvas ref={lightWall} data-mobile-light-background className="mobile-light-background" aria-hidden="true"/>
   <video ref={lightForward} data-mobile-light-forward className="mobile-original-backlight" src={media.lightForward} preload="auto" muted playsInline aria-hidden="true"/>
   <video ref={lightBackward} data-mobile-light-reverse className="mobile-original-backlight" src={media.lightReverse} preload="auto" muted playsInline aria-hidden="true"/>
   <canvas ref={lightCover} data-mobile-light-cover className="mobile-original-backlight mobile-light-cover" aria-hidden="true"/>
   <img ref={light} data-mobile-backlight className="mobile-original-backlight" src={media.backlight} width={media.lightWidth} height={media.lightHeight} alt="" loading="eager" decoding="async"/>
  </div>
  <div ref={veil} className="mobile-lighting-veil" aria-hidden="true"/>
  <div className="mobile-reading-ink" data-mobile-reading-shade aria-hidden="true"/>
  <div className="mobile-runner-copy">
   <h2 ref={question} className="runner-arc-question" aria-hidden="true" inert>{locale==='es'?<>¿Qué significa<br/>estar «sano»</>:copy.heading[0]}<em>{copy.heading[1]}</em></h2>
   <div ref={evidence} className="runner-arc-evidence" aria-hidden="true" inert>
    <div className="mobile-evidence-intro"><p className="runner-arc-kicker">{copy.heading.join(' ')}</p><h2>{copy.takeaway}</h2><p className="runner-arc-lead">{copy.lead}</p></div>
    <ul>{copy.statistics.map(stat=><li key={stat.value}><span className="runner-arc-value">{stat.value}</span><div><p>{stat.text}</p><a href={stat.sourceHref} aria-label={stat.sourceDescription}>{stat.sourceLabel}</a></div></li>)}</ul>
    <p className="runner-arc-source">{copy.sourceContext}</p>
   </div>
  </div>
 </div><div ref={controls} className="runner-arc-controls mobile-approved-controls" data-active="false" aria-label={locale==='es'?'Controles de la animación':'Animation controls'}>
  <button ref={retry} data-mobile-runner-action="retry" type="button" hidden>{locale==='es'?'Reproducir animación':'Play animation'}</button>
  <button ref={next} data-mobile-runner-action="next" type="button" disabled>{locale==='es'?'Ver datos':'See the data'}</button>
  <a ref={skipLink} data-mobile-runner-action="skip" href="#runner-motion-static">{locale==='es'?'Saltar animación':'Skip animation'}</a>
 </div></>;
}
