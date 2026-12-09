'use client';

import {useEffect,useRef} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {HERO_ENTRANCE_RATE} from '@/lib/story-scroll-timing';
import {signalStart} from '@/lib/runner-signals';
import {signalTravelMs} from './runner-signal-clock';
import {mobileApprovedPose,mobileEntryRegistration,mobileHandoffRegistration,MOBILE_HANDOFF_FRAMES} from './mobile-approved-framing';
import media from './mobile-approved-source.json';
import {endpointAt} from './runner-selected-a-camera';
import './mobile-approved-runner.css';

type Beat='hero'|'outro'|'entry'|'approach'|'question'|'backlight'|'evidence'|'reverse'|'return'|'exit';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const ease5=(n:number)=>{const t=clamp(n);return t*t*t*(10+t*(-15+6*t));};
type Registration={scale:number;x:number;y:number};
const identity:Registration={scale:1,x:0,y:0};
const MOTION_STOP=media.motionStopFrame;
const REVERSE_START=150-MOTION_STOP;
// The approved H264 pictures are unchanged. Only the final moving beat's
// frames have longer MP4 presentation intervals; keep every camera/copy cue
// on its original source frame while native playback stays at1x on all engines.
const sourceTimeAt=(time:number)=>{
 const times=media.momentumFrameTimes,last=times[times.length-1];
 if(time<=times[0])return time;
 if(time>=last)return time-(last-MOTION_STOP/24);
 for(let i=1;i<times.length;i++)if(time<=times[i])return(MOTION_STOP-(times.length-1)+i-1+(time-times[i-1])/(times[i]-times[i-1]))/24;
 return time;
};

/** Phone-only controller. The exact approved film owns its authored move;
 * a late uniform stage registration lands on the approved original B02 crop. */
export function MobileApprovedRunnerArc({onBypass}:{onBypass?:(jump:boolean)=>void}){
 const {locale}=useSiteLanguage(),copy=reportUnderstanding[locale];
 const layer=useRef<HTMLDivElement>(null),plane=useRef<HTMLDivElement>(null);
 const forward=useRef<HTMLVideoElement>(null),backward=useRef<HTMLVideoElement>(null);
 const light=useRef<HTMLImageElement>(null),lightGroup=useRef<HTMLDivElement>(null),question=useRef<HTMLHeadingElement>(null),evidence=useRef<HTMLDivElement>(null);
 const controls=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null),retry=useRef<HTMLButtonElement>(null),still=useRef<HTMLImageElement>(null),veil=useRef<HTMLDivElement>(null),wall=useRef<HTMLCanvasElement>(null),skip=useRef<()=>void>(()=>{}),skipLink=useRef<HTMLAnchorElement>(null);
 useEffect(()=>{
  const el=layer.current,p=plane.current,v=forward.current,r=backward.current,img=light.current,q=question.current,e=evidence.current;
  const stage=el?.closest<HTMLElement>('.stage'),root=stage?.closest<HTMLElement>('.opening-runner');
  if(!el||!p||!v||!r||!img||!q||!e||!stage||!root)return;
  let beat:Beat='hero',disposed=false,failed=false,shown=false,raf=0,vfc=0,rfc=0,hfc=0;
  let incomingPainted=false,pendingEntry=false,pendingReverse=false,retrying=false,hardRecovery=false,playingForward=false,playingReverse=false;
  let retryTarget:'forward'|'reverse'|'hero'|'light'='forward',retryShownAt=0,recoveryAllowsLeave=false,restartNeeded=false,entryReprimes=0,imageAttempts=0,lastRetryActivation=-Infinity,lastNextActivation=-Infinity,lastSkipActivation=-Infinity,lastPresentedForwardFrame:number|null=null;
  const sourceGenerations=new WeakMap<HTMLVideoElement,number>();
  let entryStarted=0,entrySeekAt=0,lastVClock=-1,lastRClock=-1,lastNativeV=-Infinity,lastNativeR=-Infinity,epoch=0;
  let lockedHeight:number|null=null,lockedWidth=0,returnStarted=0,returnClock=-1;const forwardBlobURLs=new Set<string>(),blobURLs:string[]=[],localTried=new Set<HTMLVideoElement>();
  let w=stage.clientWidth,h=stage.clientHeight,top=root.getBoundingClientRect().top+scrollY;
  let at=0,outroMS=0,readAt=0,questionLeadAt=0,questionLeadAlpha=0,lightAt=0,lightFrom=0,lightTo=0,lightMix=0;
  let vReady=false,rReady=false,imgReady=false,frame=0,lastForward=-1,lastReverse=-1,lastPictureAt=0,reverseCoverUntil=0;
  let holdPending=false,outgoing:HTMLVideoElement|null=null,heroVideo:HTMLVideoElement|null=null;
  let gate:97|195|292=97,gateAbs:number|null=null,lastH:number|null=null,hCycle=0,entryAt=0,entryDeadline=0;
  let registration:Registration={...identity},entryFrom:Registration={...identity},entryTo:Registration={...identity},returnFrom:Registration={...identity};
  let wheelAt=0,wheelBegan=0,wheelSum=0,lastY=scrollY,internalScroll=false,topHold=0,lastNativeAt=-Infinity,lastNativeDirection=0,lastNativeWheelAt=-Infinity;
  let nativeGestureBegan=0,nativeTouchY:number|null=null,touch:{y:number;startY:number;began:number;target:EventTarget|null}|null=null;
  const oldHeight=root.style.height;
  const foreground=[...stage.querySelectorAll<HTMLElement>('.runner-headline,.hero-kit-slot,.chapter-nav,.stage-note')];
  const masthead=root.parentElement?.querySelector<HTMLElement>(':scope > .masthead');
  const oldMastheadPointer=masthead?.style.pointerEvents??'';
  const chrome=[...(masthead?[masthead]:[]),...foreground].map(node=>({node,opacity:node.style.getPropertyValue('opacity'),priority:node.style.getPropertyPriority('opacity'),transition:node.style.getPropertyValue('transition'),transitionPriority:node.style.getPropertyPriority('transition'),inert:node.inert,aria:node.getAttribute('aria-hidden'),hidden:node.hasAttribute('data-runner-hidden')}));
  const human=stage.querySelector<HTMLElement>('[data-layer="human"]');
  const oldHuman={transform:human?.style.getPropertyValue('transform')??'',priority:human?.style.getPropertyPriority('transform')??'',origin:human?.style.transformOrigin??''};
  const tracked=()=>stage.querySelector<HTMLElement>('[data-tracked-runner]');
  const signal=(n:number|null)=>tracked()?.dispatchEvent(new CustomEvent('eva-runner-reverse',{detail:n}));
  const announce=()=>stage.dispatchEvent(new Event('eva-arc-cut'));
  const setBeat=(b:Beat)=>{beat=b;el.dataset.arcBeat=b;el.dataset.direction=b==='reverse'||b==='return'||lightTo<lightFrom?'reverse':'forward';};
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
   const pose=mobileApprovedPose(w,lockedHeight??h);
   const b=endpointAt(w,lockedHeight??h);
   Object.assign(img.style,{width:'1920px',height:'1080px',transformOrigin:'0 0',transform:'translate3d('+b.x+'px,'+b.y+'px,0) scale('+b.scale+')'});
   el.dataset.backlightPose=JSON.stringify(b);
   // Extend only the exact photograph's empty top row. Its own plane is
   // uniformly registered; no portrait pixels are stretched or generated.
   if(wall.current&&img.complete&&img.naturalWidth){
    const cv=wall.current,ratio=Math.min(devicePixelRatio||1,2),height=Math.max(0,b.y+1);
    cv.width=Math.max(1,Math.ceil(w*ratio));cv.height=Math.max(1,Math.ceil(height*ratio));
    cv.style.width=w+'px';cv.style.height=height+'px';
    const cx=cv.getContext('2d');if(cx&&height>0){cx.setTransform(ratio,0,0,ratio,0,0);cx.drawImage(img,0,0,1920,1,b.x,0,1920*b.scale,height);}
   }
   p.style.width='1080px';p.style.height='1920px';
   projectMovie(frame,pose);
   root.style.height=(h+2)+'px';
  };
  // v124's exact original B02 crop is the landing authority. Only the
  // two native seconds BEFORE the actual source stop guide the film there.
  const projectMovie=(f:number,start=mobileApprovedPose(w,lockedHeight??h))=>{
   const b=endpointAt(w,lockedHeight??h),scale=b.scale/1.25038831935;
   const end={scale,x:b.x-scale*(-160.456608739),y:b.y-scale*555.518575371};
   const u=ease5((f-(MOTION_STOP-48))/48),pose={scale:start.scale+(end.scale-start.scale)*u,x:start.x+(end.x-start.x)*u,y:start.y+(end.y-start.y)*u};
   p.style.transform='translate3d('+pose.x+'px,'+pose.y+'px,0) scale('+pose.scale+')';
   el.dataset.cameraPose=JSON.stringify(pose);el.dataset.landingProgress=String(u);
  };
  const setReading=(qa:number,ea:number)=>{
   el.style.setProperty('--mobile-q',String(qa));el.style.setProperty('--mobile-e',String(ea));
   el.dataset.readingShade=String(Math.max(qa,ea));
   q.inert=qa<.99;q.setAttribute('aria-hidden',String(qa<.99));
   e.inert=ea<.99;e.setAttribute('aria-hidden',String(ea<.99));
  };
  const setLight=(mix:number)=>{
   lightMix=clamp(mix);const photoAlpha=ease5(clamp((lightMix-.12)/.76));if(lightGroup.current)lightGroup.current.style.opacity=String(photoAlpha);el.dataset.photoOpacity=String(photoAlpha);el.dataset.lightProgress=String(lightMix);
   // The moving/held field is black. Rejoin B02's existing reading field
   // through its own photographic reveal; the photo, veil and timing stay intact.
   el.style.setProperty('--mobile-field','rgb('+[4,16,14].map(channel=>channel*photoAlpha).join(',')+')');
   if(veil.current)veil.current.style.opacity=String(.52*Math.sin(Math.PI*lightMix)**2);
   if(beat==='question')setReading(ease((performance.now()-questionLeadAt)/350),0);
   else if(beat==='evidence'||beat==='exit')setReading(0,1);
   else if(beat==='backlight')setReading(1-ease(lightMix/.38),ease((lightMix-.2)/.8));
   else setReading(0,0);
  };
  const sync=()=>{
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
   if(hard){epoch++;v.pause();r.pause();pendingEntry=false;pendingReverse=false;holdPending=false;}
   if(target==='forward'&&!incomingPainted&&hard){
    stopH();setBeat('hero');foregroundAt(0);signal(null);restoreRegistration();lockedHeight=null;
    setLight(0);setReading(0,0);reveal(false);measure();
   }else if(hard&&(target==='reverse'||target==='forward'&&v.error)){
    // This is the original held photograph decoded from the approved movie,
    // never the rejected relit portrait. It stays in this scene, not a detour.
    frame=150;projectMovie(frame);if(still.current)still.current.style.opacity='1';r.style.opacity='0';v.style.opacity='1';el.dataset.heldPhotoAuthority='approved-question-still';setBeat('question');readAt=performance.now()-350;questionLeadAt=readAt;setLight(0);setReading(1,0);reveal(true);
   }
   if(hard&&reason==='video-paused'&&(target==='forward'||target==='reverse'))void localCopy(target==='reverse'?r:v);
   sync();if(!hard)schedule();
  };
  const play=(video:HTMLVideoElement,target:'forward'|'reverse'|'hero'=video===r?'reverse':video===v?'forward':'hero')=>{
   video.defaultMuted=true;video.muted=true;video.defaultPlaybackRate=1;video.playbackRate=1;
   const token=epoch,generation=sourceGenerations.get(video)||0;lastPictureAt=performance.now();
   // Deliberately invoke play before any await. Manual retry calls this from
   // the trusted button event, without a frame gate or timer in between.
   try{const result=video.play();void result?.catch(error=>{
    if(disposed||failed||token!==epoch||generation!==(sourceGenerations.get(video)||0))return;
    if(document.hidden||target==='hero'&&beat!=='return')return;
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
  const prepare=()=>{
   vReady=v.readyState>=2&&!v.seeking;rReady=r.readyState>=2&&!r.seeking;
   try{rewindForward();if(r.readyState>=1)r.currentTime=(REVERSE_START+.25)/24;}catch{/* later loaded/seeked events settle readiness */}
  };
  const reset=(systemTop=false)=>{
   epoch++;stopH();v.pause();r.pause();holdPending=false;delete el.dataset.pendingHold;outgoing=null;gateAbs=null;lastH=null;hCycle=0;
   pendingEntry=pendingReverse=incomingPainted=retrying=hardRecovery=recoveryAllowsLeave=false;entryReprimes=0;playingForward=playingReverse=false;lockedHeight=null;
   if(still.current)still.current.style.opacity='0';
   if(systemTop)topHold=performance.now()+1500;
   questionLeadAt=questionLeadAlpha=0;setBeat('hero');v.style.opacity='1';r.style.opacity='0';v.style.filter='none';frame=0;
   setLight(0);setReading(0,0);foregroundAt(0);signal(null);reveal(false);restoreRegistration();sync();measure();prepare();
  };
  const bypass=(jump:boolean)=>{
   if(disposed||failed)return;failed=true;epoch++;holdPending=false;touch=null;nativeTouchY=null;topHold=0;
   stopH();v.pause();r.pause();setBeat('exit');setReading(0,0);reveal(false);
   foregroundAt(0);signal(null);restoreRegistration();root.style.height=h+'px';retrying=false;sync();onBypass?.(jump);
  };
  skip.current=()=>bypass(true);
  const picture=(f:number,mode:'forward'|'reverse')=>{
   frame=f;projectMovie(f);el.dataset.mediaFrame=String(f);el.dataset.playbackMode=mode;
   el.dataset.sourceIdentity=mode==='reverse'?(r.currentSrc||r.src):(v.currentSrc||v.src);
   const sigma=mode==='forward'&&beat==='approach'?8*(1-ease5(f/MOBILE_HANDOFF_FRAMES)):0;
   v.style.filter=sigma>0?'blur('+sigma+'px)':'none';el.dataset.sourceDefocus=String(sigma);
  };
  const questionAuthority=()=>{
   holdPending=false;delete el.dataset.pendingHold;const clockFrame=Math.max(MOTION_STOP,Math.min(173,Math.floor(sourceTimeAt(v.currentTime)*24)));el.dataset.heldClockFrame=String(clockFrame);el.dataset.heldPacketFrame=lastPresentedForwardFrame===null?'unavailable':String(lastPresentedForwardFrame);el.dataset.heldPhotoAuthority='owned-source-'+MOTION_STOP+'-173';picture(frame>=MOTION_STOP&&frame<=173?frame:clockFrame,'forward');setBeat('question');readAt=performance.now();questionLeadAt=readAt-questionLeadAlpha*350;v.pause();v.style.filter='none';
   v.style.opacity='1';r.style.opacity='0';retrying=false;hardRecovery=false;setLight(0);setReading(ease(questionLeadAlpha),0);sync();r.preload='auto';schedule();
  };
  const finishReturn=()=>{
   setBeat('hero');reveal(false);foregroundAt(0);signal(null);restoreRegistration();retrying=false;lockedHeight=null;sync();measure();
   v.pause();r.pause();prepare();outgoing=null;
  };
  const returnToHero=()=>{
   r.pause();setBeat('return');at=0;returnStarted=performance.now();register(entryTo);returnFrom={...entryTo};setReading(0,0);
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
   if(!hv){reset();return;}
   outgoing=hv;returnClock=hv.currentTime;el.dataset.ownerLiveHandoff='true';announce();
   play(hv);
   // Native forward motion continues under the reverse-to-opening focus bridge.
   if(vReady){v.style.opacity='1';r.style.opacity='0';play(v,'hero');}
   schedule();
  };
  const beginReverse=()=>{
   if(beat!=='question')return;
   v.pause();setReading(0,0);setLight(0);pendingReverse=true;entrySeekAt=performance.now();hardRecovery=false;retryTarget='reverse';
   try{if(r.error)r.load();if(r.readyState>=1)r.currentTime=(REVERSE_START+.25)/24;}catch{}
   // Keep the actual question picture visible until reverse is painting.
   setBeat('reverse');play(r,'reverse');sync();schedule();
  };
  const beginLight=(to:number)=>{
   if(to===1&&beat!=='question'||to===0&&beat!=='evidence')return;
   if(!imgReady){el.dataset.recoveryReason='backlight-loading';const token=epoch;void img.decode().then(()=>{if(disposed||failed||token!==epoch)return;imgReady=true;if(beat==='question'&&to===1)beginLight(1);}).catch(()=>{if(!disposed&&!failed&&token===epoch)recover('backlight-unavailable','light');});return;}
   retrying=false;hardRecovery=false;epoch++;v.pause();r.pause();lightFrom=lightMix;lightTo=to;lightAt=performance.now();setBeat('backlight');sync();schedule();
  };
  const release=()=>{
   if(beat!=='evidence')return;setBeat('exit');el.dataset.arcScrollReleased='true';
   root.style.height=(h+2)+'px';sync();
  };
  const chooseGate=(absolute:number)=>{
   const future=absolute+24;
   gateAbs=Math.min(...[97,195,292].map(g=>g+Math.ceil((future-g)/300)*300));
   gate=(((gateAbs%300)+300)%300) as 97|195|292;
   entryFrom={...registration};entryTo=mobileEntryRegistration(w,h,gate,lockedHeight??h);entryAt=performance.now();
   el.dataset.entryGate=String(gate);
  };
  const startApproach=(nativeH:number)=>{
   if(pendingEntry||hardRecovery||beat!=='entry')return;
   outgoing=heroVideo||stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');stopH();
   pendingEntry=true;entrySeekAt=performance.now();el.dataset.entryHeroNativeFrame=String(nativeH);el.dataset.entrySourceFrame='0';
   try{rewindForward();}catch{}
   if(v.paused)play(v,'forward');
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
   picture(Math.max(0,Math.round(time*24)),'forward');setReading(0,0);reveal(true,true);el.style.opacity='0';setLight(0);sync();schedule();
  };
  const watchH=()=>{
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
   if(!hv||disposed||failed||beat!=='entry'||pendingEntry||hardRecovery)return;
   heroVideo=hv;const n=((Math.floor(hv.currentTime*60)%300)+300)%300;
   if(lastH!==null&&lastH-n>150)hCycle++;lastH=n;const absolute=n+hCycle*300;
   el.dataset.heroNativeFrame=String(n);if(gateAbs===null)chooseGate(absolute);
   // The exact native gate remains preferred, but sparse/missing rVFC does
   // not invalidate healthy media. A bounded native-clock crossing is enough.
   if(gateAbs!==null&&absolute>=gateAbs&&absolute-gateAbs<=12&&performance.now()-entryAt>=300)startApproach(n);
   else if(gateAbs!==null&&absolute>gateAbs+12)chooseGate(absolute);
   if(performance.now()-entryStarted>2200&&!pendingEntry){gate=n<145?97:n<244?195:292;entryTo=mobileEntryRegistration(w,h,gate,lockedHeight??h);register(entryTo);startApproach(n);}
  };
  const beginOutro=()=>{
   if(beat!=='hero'||failed||hardRecovery)return;
   lockedHeight=h;lockedWidth=w;incomingPainted=false;pendingEntry=false;entryReprimes=0;entryStarted=performance.now();
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(hv?.paused)play(hv,'hero');
   play(v,'forward');
   top=root.getBoundingClientRect().top+scrollY;internalScroll=true;window.scrollTo({top:top+2,behavior:'instant'});lastY=scrollY;internalScroll=false;
   const tr=tracked(),start=Math.min(Number(tr?.dataset.signalReveal)||0,Number(tr?.dataset.signalEnd)||0);
   outroMS=signalTravelMs(start,signalStart.head/24,HERO_ENTRANCE_RATE);
   at=performance.now();gateAbs=null;lastH=null;hCycle=0;setBeat('outro');sync();schedule();
  };
  const requestOwnedHold=()=>{
   if(holdPending||beat!=='approach'||v.seeking||v.readyState<2)return;
   const time=v.currentTime,source=v.currentSrc||v.src;
   if(sourceTimeAt(time)<MOTION_STOP/24)return;
   if(source!==media.forward&&!forwardBlobURLs.has(source)){recover('unverified-media-source','forward');return;}
   if(time>media.duration+.003){recover('held-photo-unavailable','forward');return;}
   // The photograph is already stationary from source112 (small
   // codec-only differences). Avoid a costly seek for an already valid hold.
   holdPending=true;v.pause();el.dataset.pendingHold='approved-source-tail';
   const token=epoch,generation=sourceGenerations.get(v)||0;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(disposed||failed||token!==epoch||generation!==(sourceGenerations.get(v)||0)||beat!=='approach'||!holdPending)return;
    if(v.paused&&!v.seeking&&v.readyState>=2&&sourceTimeAt(v.currentTime)>=MOTION_STOP/24&&v.currentTime<=media.duration+.003)questionAuthority();
    else recover('held-photo-unavailable','forward');
   }));
  };
  const forwardFrame=(time:number,native=true)=>{
   if(disposed||failed)return;
   const sourceTime=sourceTimeAt(time),f=Math.max(0,Math.min(173,native?Math.round(sourceTime*24):Math.floor(sourceTime*24)));
   if(f===0&&!v.seeking)vReady=true;
   if(f!==lastForward){lastPictureAt=performance.now();lastForward=f;}
   if(pendingEntry){admitApproach(time,'native-rvfc');}
   if(beat==='return'){picture(f,'forward');return;}
   if(beat!=='approach')return;
   picture(f,'forward');
   questionLeadAlpha=clamp((sourceTime-(MOTION_STOP-5)/24)/.35);setReading(ease(questionLeadAlpha),0);
   if(outgoing){
    // Both photographic layers use this SAME native-frame camera clock.
    // Previously H stayed at M0 while the incoming movie was already zooming.
    register(mobileHandoffRegistration(w,h,gate,f,lockedHeight??h));
    const progress=clamp(f/MOBILE_HANDOFF_FRAMES),alpha=ease5(progress);
    el.style.opacity=String(alpha);el.dataset.entryOpacity=String(alpha);el.dataset.handoffCameraFrame=String(f);el.dataset.handoffProgress=String(progress);
    if(alpha>=1){const old=outgoing;outgoing=null;el.dataset.ownerLiveHandoff='false';announce();old.pause();register(entryTo);}
   }
   if(f>=MOTION_STOP)requestOwnedHold();
  };
  const reverseFrame=(time:number)=>{
   if(disposed||failed)return;
   const f=Math.max(0,Math.min(150,Math.round(time*24)));
   if(f===0&&!r.seeking)rReady=true;
   if(f!==lastReverse){lastPictureAt=performance.now();lastReverse=f;}
   if(beat!=='reverse')return;
   if(pendingReverse){if(r.seeking||r.readyState<2||r.paused)return;pendingReverse=false;retrying=hardRecovery=false;r.style.opacity='1';reverseCoverUntil=f+3;
    const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(hv){hv.pause();try{hv.currentTime=(gate+.25)/60;}catch{}}
    sync();}
   // Keep the already painted Q surface while the reverse compositor warms.
   // Rewinding its decoder on the first reverse packet can briefly clear it.
   if(f>=reverseCoverUntil&&v.style.opacity!=='0'){
    v.style.opacity='0';if(still.current)still.current.style.opacity='0';
    vReady=false;try{v.currentTime=.25/24;}catch{}
   }
   el.dataset.reverseTransportFrame=String(f);picture(150-f,'reverse');
   if(f>=150){r.pause();returnToHero();}
  };
  const requestForward=()=>{if(!disposed&&v.requestVideoFrameCallback)vfc=v.requestVideoFrameCallback((_,m)=>{lastNativeV=performance.now();lastPresentedForwardFrame=Math.round(sourceTimeAt(m.mediaTime)*24);forwardFrame(m.mediaTime);requestForward();});};
  const requestReverse=()=>{if(!disposed&&r.requestVideoFrameCallback)rfc=r.requestVideoFrameCallback((_,m)=>{lastNativeR=performance.now();reverseFrame(m.mediaTime);requestReverse();});};
  const loadedForward=()=>{vReady=v.readyState>=2&&!v.seeking;};
  const loadedReverse=()=>{rReady=r.readyState>=2&&!r.seeking;};
  const seekedForward=()=>{loadedForward();};
  const seekedReverse=()=>{loadedReverse();};
  const onImage=()=>{void img.decode().then(()=>{if(disposed)return;imgReady=true;measure();}).catch(()=>{if(!disposed)imgReady=false;});};
  const update=()=>{
   raf=0;if(disposed||failed||document.hidden)return;const now=performance.now();
   if(beat==='outro'){
    const u=outroMS?clamp((now-at)/outroMS):1;signal(u);foregroundAt(u);
    if(u>=1){setBeat('entry');entryStarted=now;entryDeadline=now+15000;watchH();}
   }
   if(beat==='entry'&&!hardRecovery){
    watchH();
    const u=clamp((now-entryAt)/350);
    register({scale:entryFrom.scale+(entryTo.scale-entryFrom.scale)*ease5(u),x:entryFrom.x+(entryTo.x-entryFrom.x)*ease5(u),y:entryFrom.y+(entryTo.y-entryFrom.y)*ease5(u)});
    if(now-entryStarted>3000&&!retrying)recover('video-loading','forward',false);
    if(now>entryDeadline)recover('video-loading','forward');
   }
   if(beat==='question')setReading(ease((now-questionLeadAt)/350),0);
   if(beat==='backlight'){
    const u=clamp((now-lightAt)/1200);setLight(lightFrom+(lightTo-lightFrom)*ease5(u));
    if(u>=1){if(lightTo===1){setBeat('evidence');readAt=now;setReading(0,1);}else{setBeat('question');readAt=now-350;questionLeadAt=readAt;setReading(1,0);}sync();}
   }
   if(beat==='return'&&!hardRecovery){
    if(!at&&outgoing&&!outgoing.paused&&outgoing.readyState>=2&&Math.abs(outgoing.currentTime-returnClock)>.015)at=now;
    if(!at&&now-returnStarted>3000)recover('opening-paused','hero');
    const u=at?clamp((now-at)/350):0;el.style.opacity=String(1-ease(u));foregroundAt(1-u);
    register({scale:returnFrom.scale+(1-returnFrom.scale)*ease5(u),x:returnFrom.x*(1-ease5(u)),y:returnFrom.y*(1-ease5(u))});
    if(u>=1)finishReturn();
   }
   // rVFC enhances the presented-frame clock. Its absence/sparsity is not a
   // media failure: playing plus an advancing currentTime supplies continuity.
   const vc=v.currentTime,rc=r.currentTime;
   if(vc!==lastVClock){lastVClock=vc;if(!v.paused)lastPictureAt=now;}
   if(rc!==lastRClock){lastRClock=rc;if(!r.paused)lastPictureAt=now;}
   if(pendingEntry&&!v.paused&&v.readyState>=2&&!v.seeking&&vc>.022&&now-entrySeekAt>35)admitApproach(vc,'playing-media-clock');
   if((beat==='approach'||beat==='return')&&!v.paused&&v.readyState>=2&&!v.seeking&&now-lastNativeV>90)forwardFrame(vc,false);
   if(beat==='reverse'&&!r.paused&&r.readyState>=2&&!r.seeking&&now-lastNativeR>90)reverseFrame(rc);
   if(beat==='approach'&&!holdPending&&sourceTimeAt(vc)>=MOTION_STOP/24)requestOwnedHold();
   if((beat==='approach'||beat==='reverse')&&!hardRecovery&&now-lastPictureAt>5000)recover('video-paused',beat==='reverse'?'reverse':'forward');
   if(pendingReverse&&now-entrySeekAt>3000&&!retrying)recover('reverse-loading','reverse',false);
   if(!hardRecovery&&beat!=='hero'&&beat!=='exit'&&!(beat==='question'&&now-readAt>400)&&beat!=='evidence')schedule();
  };
  function schedule(){if(!raf&&!disposed)raf=requestAnimationFrame(update);}
  const pinned=()=>!failed&&scrollY>=top-1&&scrollY<=top+3&&!location.hash;
  const isControl=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('a,button,input,select,textarea,[contenteditable=true]');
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
    if(beat==='hero')beginOutro();
    else if(beat==='question'&&began>readAt)beginLight(1);
    else if(beat==='evidence'&&began>readAt){release();return false;}
    return beat!=='exit';
   }
   if(beat==='outro'||beat==='entry'){reset();return true;}
   if(beat==='question'){beginReverse();return true;}
   if(beat==='evidence'){beginLight(0);return true;}
   if(beat==='backlight'||beat==='approach'||beat==='reverse'||beat==='return')return true;
   return false;
  };
  const wheel=(ev:WheelEvent)=>{
   if(ev.ctrlKey||Math.abs(ev.deltaX)>Math.abs(ev.deltaY)||isControl(ev.target)||panelCanScroll(ev.target,ev.deltaY))return;
   const now=performance.now();lastNativeAt=now;lastNativeDirection=Math.sign(ev.deltaY);
   if(now<topHold){if(now-lastNativeWheelAt>180)topHold=0;else{if(ev.cancelable)ev.preventDefault();return;}}
   if(now-wheelAt>180||Math.sign(ev.deltaY)!==Math.sign(wheelSum)){wheelBegan=now;wheelSum=0;}
   wheelAt=now;wheelSum+=ev.deltaY;if(Math.abs(wheelSum)>=8&&intent(wheelSum,wheelBegan))if(ev.cancelable)ev.preventDefault();
  };
  const touchStart=(ev:TouchEvent)=>{
   if(ev.touches.length!==1||isControl(ev.target)){touch=null;return;}
   lastNativeAt=performance.now();lastNativeDirection=0;topHold=0;touch={y:ev.touches[0].clientY,startY:ev.touches[0].clientY,began:performance.now(),target:ev.target};
  };
  const touchMove=(ev:TouchEvent)=>{
   if(!touch||ev.touches.length!==1)return;
   lastNativeAt=performance.now();const y=ev.touches[0].clientY,delta=touch.y-y,total=touch.startY-y;touch.y=y;lastNativeDirection=Math.sign(delta);
   if(Math.abs(total)<8||panelCanScroll(touch.target,delta))return;
   if(intent(delta,touch.began))if(ev.cancelable)ev.preventDefault();
  };
  const touchEnd=()=>{touch=null;nativeTouchY=null;};
  const key=(ev:KeyboardEvent)=>{
   if(failed||isControl(ev.target)||ev.altKey||ev.ctrlKey||ev.metaKey)return;
   topHold=0;
   if(ev.key==='Home'){reset(true);return;}
   const delta=['ArrowDown','PageDown',' '].includes(ev.key)?1:['ArrowUp','PageUp'].includes(ev.key)?-1:0;
   if(delta){lastNativeAt=performance.now();lastNativeDirection=delta;if(intent(delta,ev.timeStamp))if(ev.cancelable)ev.preventDefault();}
  };
  const scroll=()=>{
   if(failed)return;const y=scrollY,now=performance.now(),recentReverse=lastNativeDirection<0&&now-lastNativeAt<250;
   if(now<topHold&&y>top+.5&&y<top+h*.5){window.scrollTo({top,behavior:'instant'});lastY=top;return;}
   // A swipe beginning on a citation retains native link behaviour. Its
   // document scroll must still release cinematic ownership and top cleanup.
   if(!internalScroll&&retrying&&recoveryAllowsLeave&&y>top+5){bypass(false);lastY=y;return;}
   if(!internalScroll&&beat==='evidence'&&y>top+3)release();
   if(!internalScroll&&beat!=='hero'&&lastY>top+1.5&&y<=top+1.5&&!recentReverse)reset(true);
   else if(!internalScroll&&beat==='exit'&&lastY-y>h*.1&&y<=top+32&&!recentReverse){reset(true);window.scrollTo({top,behavior:'instant'});}
   else if(beat==='hero'&&y>top+1&&y<top+h*.5)beginOutro();
   else if(beat==='exit'&&y<=top+2&&y<lastY){setBeat('evidence');sync();}
   if(!failed&&!internalScroll&&((!retrying&&['outro','entry','approach','backlight','reverse','return'].includes(beat))||(retrying&&!recoveryAllowsLeave))&&y>top+3){internalScroll=true;window.scrollTo({top:top+2,behavior:'instant'});lastY=top+2;internalScroll=false;return;}
   lastY=y;
  };
  const noteWheel=(ev:WheelEvent)=>{const now=performance.now();if(retrying&&ev.deltaY>0&&now-lastNativeWheelAt>180&&now>retryShownAt)recoveryAllowsLeave=true;lastNativeWheelAt=lastNativeAt=now;lastNativeDirection=Math.sign(ev.deltaY);};
  const noteTouchStart=(ev:TouchEvent)=>{nativeGestureBegan=performance.now();nativeTouchY=ev.touches.length===1?ev.touches[0].clientY:null;topHold=0;};
  const noteTouchMove=(ev:TouchEvent)=>{if(nativeTouchY!==null&&ev.touches.length===1){lastNativeAt=performance.now();lastNativeDirection=Math.sign(nativeTouchY-ev.touches[0].clientY);if(retrying&&nativeGestureBegan>retryShownAt&&lastNativeDirection>0)recoveryAllowsLeave=true;nativeTouchY=ev.touches[0].clientY;}else nativeTouchY=null;};
  const forwardError=()=>{restartNeeded=true;el.dataset.forwardError=String(v.error?.code??0);void localCopy(v);if(['outro','entry','approach','return'].includes(beat))recover('forward-media-unavailable','forward');else if(beat==='question'&&still.current)still.current.style.opacity='1';};
  const reverseError=()=>{rReady=false;el.dataset.reverseError=String(r.error?.code??0);void localCopy(r);if(beat==='reverse')recover('reverse-media-unavailable','reverse');};
  const visibility=()=>{if(document.hidden){v.pause();r.pause();}else{if(!hardRecovery&&['outro','entry','approach'].includes(beat)&&!holdPending)play(v);if(!hardRecovery&&beat==='reverse')play(r);schedule();}};
  const retryPlayback=()=>{
   const target=retryTarget;epoch++;hardRecovery=false;retrying=false;recoveryAllowsLeave=false;sync();
   if(target==='light'){
    const token=epoch,url=new URL(media.backlight,location.href);url.searchParams.set('eva-retry',String(++imageAttempts));img.src=url.href;
    void img.decode().then(()=>{if(disposed||failed||token!==epoch)return;imgReady=true;measure();beginLight(1);}).catch(()=>{if(!disposed&&!failed&&token===epoch)recover('backlight-unavailable','light');});return;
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
  measure();el.style.opacity='0.001';setLight(0);sync();requestForward();requestReverse();onImage();loadedForward();loadedReverse();
  v.addEventListener('loadeddata',loadedForward);v.addEventListener('seeked',seekedForward);v.addEventListener('error',forwardError);
  r.addEventListener('loadeddata',loadedReverse);r.addEventListener('seeked',seekedReverse);r.addEventListener('error',reverseError);
  const endedForward=()=>forwardFrame(v.currentTime),endedReverse=()=>reverseFrame(150/24);
  v.addEventListener('ended',endedForward);r.addEventListener('ended',endedReverse);img.addEventListener('load',onImage);
  stage.addEventListener('wheel',wheel,{passive:false});stage.addEventListener('touchstart',touchStart,{passive:true});stage.addEventListener('touchmove',touchMove,{passive:false});stage.addEventListener('touchend',touchEnd,{passive:true});stage.addEventListener('touchcancel',touchEnd,{passive:true});
  window.addEventListener('wheel',noteWheel,{passive:true});window.addEventListener('touchstart',noteTouchStart,{passive:true});window.addEventListener('touchmove',noteTouchMove,{passive:true});window.addEventListener('touchend',touchEnd,{passive:true});window.addEventListener('touchcancel',touchEnd,{passive:true});window.addEventListener('keydown',key);window.addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',visibility);
  retry.current?.addEventListener('click',activateRetry);retry.current?.addEventListener('pointerup',activateRetry);retry.current?.addEventListener('touchend',activateRetry,{passive:false});
  next.current?.addEventListener('click',activateNext);next.current?.addEventListener('pointerup',activateNext);next.current?.addEventListener('touchend',activateNext,{passive:false});skipLink.current?.addEventListener('click',activateSkip);skipLink.current?.addEventListener('pointerup',activateSkip);skipLink.current?.addEventListener('touchend',activateSkip,{passive:false});const resize=new ResizeObserver(measure);resize.observe(stage);
  return()=>{
   disposed=true;skip.current=()=>{};stopH();cancelAnimationFrame(raf);v.cancelVideoFrameCallback?.(vfc);r.cancelVideoFrameCallback?.(rfc);v.pause();r.pause();resize.disconnect();
   v.removeEventListener('loadeddata',loadedForward);v.removeEventListener('seeked',seekedForward);v.removeEventListener('error',forwardError);v.removeEventListener('ended',endedForward);
   r.removeEventListener('loadeddata',loadedReverse);r.removeEventListener('seeked',seekedReverse);r.removeEventListener('error',reverseError);r.removeEventListener('ended',endedReverse);img.removeEventListener('load',onImage);
   stage.removeEventListener('wheel',wheel);stage.removeEventListener('touchstart',touchStart);stage.removeEventListener('touchmove',touchMove);stage.removeEventListener('touchend',touchEnd);stage.removeEventListener('touchcancel',touchEnd);
   window.removeEventListener('wheel',noteWheel);window.removeEventListener('touchstart',noteTouchStart);window.removeEventListener('touchmove',noteTouchMove);window.removeEventListener('touchend',touchEnd);window.removeEventListener('touchcancel',touchEnd);window.removeEventListener('keydown',key);window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',visibility);next.current?.removeEventListener('click',activateNext);next.current?.removeEventListener('pointerup',activateNext);next.current?.removeEventListener('touchend',activateNext);skipLink.current?.removeEventListener('click',activateSkip);skipLink.current?.removeEventListener('pointerup',activateSkip);skipLink.current?.removeEventListener('touchend',activateSkip);
   retry.current?.removeEventListener('click',activateRetry);retry.current?.removeEventListener('pointerup',activateRetry);retry.current?.removeEventListener('touchend',activateRetry);if(masthead)masthead.style.pointerEvents=oldMastheadPointer;for(const url of blobURLs)URL.revokeObjectURL(url);
   root.style.height=oldHeight;restoreRegistration();signal(null);
   for(const prior of chrome){const n=prior.node;if(prior.opacity)n.style.setProperty('opacity',prior.opacity,prior.priority);else n.style.removeProperty('opacity');if(prior.transition)n.style.setProperty('transition',prior.transition,prior.transitionPriority);else n.style.removeProperty('transition');n.inert=prior.inert;if(prior.aria===null)n.removeAttribute('aria-hidden');else n.setAttribute('aria-hidden',prior.aria);n.toggleAttribute('data-runner-hidden',prior.hidden);}
  };
 },[locale,onBypass]);
 return <><div ref={layer} className="runner-arc mobile-approved-runner-arc" data-mobile-runner="true" data-arc-mode="trigger" data-arc-beat="hero" data-arc-cut="original" data-light-origin-frame="approved-B02" data-backlight-source={media.backlight}>
  <div ref={plane} className="mobile-runner-plane">
   <video ref={forward} data-mobile-runner-video src={media.forward} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
   <video ref={backward} data-mobile-runner-reverse src={media.reverse} preload="metadata" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
   <img ref={still} data-mobile-question-still src={media.question} width="1080" height="1920" alt="" loading="eager" decoding="async"/>
  </div>
  <div ref={lightGroup} className="mobile-original-backlight-group">
   <canvas ref={wall} className="mobile-original-backlight-wall" aria-hidden="true"/>
   <img ref={light} data-mobile-backlight className="mobile-original-backlight" src={media.backlight} width="1920" height="1080" alt="" loading="eager" decoding="async"/>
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
