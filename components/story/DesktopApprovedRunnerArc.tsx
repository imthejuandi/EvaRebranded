'use client';

import {useEffect,useRef} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {HERO_ENTRANCE_RATE} from '@/lib/story-scroll-timing';
import {signalStart} from '@/lib/runner-signals';
import {signalTravelMs} from './runner-signal-clock';
import media from './desktop-approved-source.json';
import './runner-scroll-arc.css';
import './selected-runner-arc.css';
import './desktop-approved-runner.css';

type Beat='hero'|'outro'|'pickup'|'focus'|'approach'|'question'|'backlight'|'evidence'|'exit';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const LOOP_A_LAST_FRAME=media.holdFrame;

/** The approved composition already contains focus, the push-in and the light.
 * Native players display those exact pictures with ONE fixed uniform projection. */
export function DesktopApprovedRunnerArc({onBypass}:{onBypass?:(jump:boolean)=>void}){
 const {locale}=useSiteLanguage(),copy=reportUnderstanding[locale];
 const layer=useRef<HTMLDivElement>(null),video=useRef<HTMLVideoElement>(null),reverseVideo=useRef<HTMLVideoElement>(null);
 const question=useRef<HTMLHeadingElement>(null),evidence=useRef<HTMLDivElement>(null),controls=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null);
 const bypass=useRef<()=>void>(()=>{});
 useEffect(()=>{
  const el=layer.current,v=video.current,r=reverseVideo.current,q=question.current,e=evidence.current;
  const stage=el?.closest<HTMLElement>('.stage'),root=stage?.closest<HTMLElement>('.opening-runner');
  if(!el||!v||!r||!q||!e||!stage||!root)return;
  let beat:Beat='hero',frame=0,disposed=false,failed=false,shown=false,raf=0,vfc=0,rfc=0;
  let width=stage.clientWidth,height=stage.clientHeight,top=root.getBoundingClientRect().top+scrollY;
  let at=0,outroMS=0,readAt=0,readStart=0,lastPictureAt=0,lastNativeV=0,lastNativeR=0,lastForward=-1,lastReverse=-1;
  let goingBack=false,reverseTarget=0,reverseAt=0,pendingReverse=false,reverseGoal=0,active:'forward'|'reverse'='forward';
  let entryReady=false,signalsDone=false,gateWaitingAt=0,entryTargetAbs:number|null=null,heroLastNative:number|null=null,heroCycle=0;
  let heroGateCallback=0,heroGateVideo:HTMLVideoElement|null=null,outgoingCover:HTMLVideoElement|null=null;
  let holdPending=false,epoch=0,projectionLocked=false,projection={scale:1,x:0,y:0};
  let forwardResume=false,forwardResumePacket=-1,forwardResumePackets=0;
  let reversePromise:Promise<boolean>|null=null,reverseBlob:string|null=null;
  const reverseAbort=new AbortController();
  let wheelAt=0,wheelBegan=0,wheelSum=0,lastY=scrollY,internalScroll=false,topHoldUntil=0,lastNativeAt=-Infinity,lastNativeDirection=0,lastNativeWheelAt=-Infinity,nativeTouchY:number|null=null;
  let touch:{y:number;startY:number;began:number;target:EventTarget|null}|null=null;
  const entryGate=0,oldHeight=root.style.height,oldForeground=stage.style.getPropertyValue('--run-foreground');
  const foreground=[...stage.querySelectorAll<HTMLElement>('.runner-headline,.hero-kit-slot,.chapter-nav,.stage-note')];
  const masthead=root.parentElement?.querySelector<HTMLElement>(':scope > .masthead');
  const chrome=[...(masthead?[masthead]:[]),...foreground].map(node=>({node,opacity:node.style.getPropertyValue('opacity'),priority:node.style.getPropertyPriority('opacity'),transition:node.style.getPropertyValue('transition'),transitionPriority:node.style.getPropertyPriority('transition'),inert:node.inert,aria:node.getAttribute('aria-hidden'),hidden:node.hasAttribute('data-runner-hidden')}));
  const tracked=()=>stage.querySelector<HTMLElement>('[data-tracked-runner]');
  const signal=(value:number|null)=>tracked()?.dispatchEvent(new CustomEvent('eva-runner-reverse',{detail:value}));
  const announce=()=>stage.dispatchEvent(new Event('eva-arc-cut'));
  const setBeat=(value:Beat)=>{beat=value;el.dataset.arcBeat=value;el.dataset.direction=goingBack?'reverse':'forward';};
  const foregroundAt=(progress:number)=>{
   const alpha=1-ease(progress);stage.style.setProperty('--run-foreground',String(alpha));
   for(const prior of chrome){const n=prior.node;if(progress>0)n.style.setProperty('transition','none','important');else if(prior.transition)n.style.setProperty('transition',prior.transition,prior.transitionPriority);else n.style.removeProperty('transition');n.style.setProperty('opacity',String(alpha),'important');n.inert=progress>=1;n.setAttribute('aria-hidden',String(progress>=1));if(n===masthead)n.toggleAttribute('data-runner-hidden',progress>=1);}
  };
  const captureProjection=()=>{
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video'),a=hv?.getBoundingClientRect(),b=stage.getBoundingClientRect();
   if(a&&a.width>0&&hv?.videoWidth===media.heroEmbedding.width){
    const scale=Math.max(a.width/hv.videoWidth,a.height/hv.videoHeight);
    projection={scale,x:a.left-b.left+(a.width-hv.videoWidth*scale)/2-media.heroEmbedding.x*scale,y:a.top-b.top+(a.height-hv.videoHeight*scale)/2};
   }else{const scale=Math.min(width/media.width,height*.82/media.height);projection={scale,x:(width-media.width*scale)/2,y:(height-media.height*scale)/2};}
  };
  const picture=(f:number)=>{
   frame=Math.max(0,Math.min(media.lastFrame,f));
   const {scale,x,y}=projection;
   for(const player of [v,r]){player.style.width=media.width+'px';player.style.height=media.height+'px';player.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;}
   el.dataset.cameraPose=JSON.stringify(projection);el.dataset.mediaFrame=String(frame);el.dataset.transportFrame=String(frame);
   el.dataset.sourceIdentity=active==='reverse'?r.currentSrc||r.src:v.currentSrc||v.src;
   el.dataset.sourceDefocus='0';el.dataset.lightProgress=String(clamp((frame-media.lightStartFrame)/(media.lastFrame-media.lightStartFrame)));
  };
  const ink=(qa:number,ea:number)=>{
   el.style.setProperty('--selected-q',String(qa));el.style.setProperty('--selected-e',String(ea));
   q.setAttribute('aria-hidden',String(qa<.99));q.inert=qa<.99;e.setAttribute('aria-hidden',String(ea<.99));e.inert=ea<.99;
   // Copy opacity only. The exact film owns its own photographic field.
   el.dataset.readingShade='0';
  };
  const paintCopy=()=>{
   let qa=0,ea=0;
   if(beat==='approach')qa=ease((frame-165)/8.4);
   else if(beat==='question')qa=ease((performance.now()-readAt+readStart)/350);
   else if(beat==='backlight'){qa=1-ease((frame-media.lightStartFrame)/16);ea=ease((frame-media.lightStartFrame-8)/25);}
   else if(beat==='evidence'||beat==='exit')ea=1;
   ink(qa,ea);
  };
  const syncControls=()=>{
   if(!next.current||!controls.current)return;const allowed=!goingBack&&(beat==='question'||beat==='evidence');
   next.current.disabled=!allowed;next.current.dataset.ready=String(allowed);
   next.current.textContent=locale==='es'?(beat==='evidence'?'Volver a la pregunta':'Ver datos'):(beat==='evidence'?'Back to the question':'See the data');
   controls.current.dataset.active=String(beat!=='hero'&&beat!=='exit');
  };
  const reveal=(show:boolean)=>{shown=show;el.style.opacity=show?'1':'0.001';el.dataset.arcCut=show?'live':'original';el.dataset.ownerLiveHandoff='false';announce();};
  const stopHeroGate=()=>{if(heroGateCallback)heroGateVideo?.cancelVideoFrameCallback?.(heroGateCallback);heroGateCallback=0;heroGateVideo=null;};
  const markEntryReady=()=>{if(v.readyState>=2&&!v.seeking&&v.currentTime<1/media.fps){const token=epoch;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!disposed&&token===epoch&&v.readyState>=2&&!v.seeking&&v.currentTime<1/media.fps)entryReady=true;}));}};
  const reset=(systemTop=false)=>{
   epoch++;holdPending=false;forwardResume=false;goingBack=false;pendingReverse=false;stopHeroGate();outgoingCover=null;signalsDone=false;entryTargetAbs=null;heroLastNative=null;heroCycle=0;projectionLocked=false;
   v.pause();r.pause();active='forward';v.style.opacity='1';r.style.opacity='0';
   if(systemTop)topHoldUntil=performance.now()+1500;
   setBeat('hero');ink(0,0);foregroundAt(0);signal(null);reveal(false);syncControls();
   entryReady=false;try{v.currentTime=.25/media.fps;}catch{};captureProjection();picture(0);markEntryReady();
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');void hv?.play().catch(()=>{});
  };
  const fail=(reason:string,jump=true)=>{
   if(disposed||failed)return;failed=true;epoch++;holdPending=false;forwardResume=false;touch=null;nativeTouchY=null;goingBack=false;pendingReverse=false;stopHeroGate();el.dataset.failure=reason;
   v.pause();r.pause();setBeat('exit');ink(0,0);reveal(false);foregroundAt(0);signal(null);root.style.height=height+'px';syncControls();onBypass?.(jump);
  };
  bypass.current=()=>fail('explicit-skip');
  const play=(player=v)=>{
   player.defaultPlaybackRate=1;player.playbackRate=1;lastPictureAt=performance.now();const token=epoch;
   void player.play().catch(error=>{
    if(disposed||failed||token!==epoch)return;
    const needsPlayback=player===r?goingBack:!goingBack&&!holdPending&&(beat==='approach'||beat==='backlight');
    // An owned pause/reset can reject an outstanding WebKit play promise.
    // It is not an autoplay failure and must never discard the held scene.
    if(error?.name==='AbortError'&&(!needsPlayback||document.hidden))return;
    fail('playback-blocked');
   });
  };
  const primeReverse=()=>{
   if(!reverseBlob)return;
   if(r.src!==reverseBlob||r.error){r.src=reverseBlob;r.load();}
  };
  const loadReverse=()=>{
   if(reversePromise)return reversePromise;
   reversePromise=(async()=>{try{
    const response=await fetch(media.reverse,{signal:reverseAbort.signal,cache:'force-cache'});if(!response.ok)throw Error('reverse-unavailable');
    const bytes=await response.arrayBuffer();if(bytes.byteLength!==media.reverseBytes)throw Error('reverse-size');
    const hash=await crypto.subtle.digest('SHA-256',bytes);if([...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')!==media.reverseSHA256)throw Error('reverse-identity');
    if(disposed)return false;reverseBlob=URL.createObjectURL(new Blob([bytes],{type:media.reverseMime}));el.dataset.reverseTransport='verified-video-mp4-blob';
    // Warm transport early; initialize the second HD decoder at a reading
    // hold or reverse request, after the running forward player has paused.
    if(goingBack||beat==='question'||beat==='evidence')primeReverse();return true;
   }catch{el.dataset.reverseTransport='unavailable';if(goingBack&&!disposed)fail('reverse-unavailable');return false;}})();return reversePromise;
  };
  const beginFilm=(nativeHeroFrame:number)=>{
   if(!entryReady||v.seeking||v.readyState<2)return;
   outgoingCover=heroGateVideo;stopHeroGate();goingBack=false;active='forward';setBeat('approach');picture(0);ink(0,0);foregroundAt(1);v.style.opacity='1';r.style.opacity='0';
   el.dataset.entryHeroNativeFrame=String(nativeHeroFrame);el.dataset.entrySourceFrame='0';reveal(true);play();syncControls();void loadReverse();schedule();
  };
  const observeHero=(time:number)=>{
   if(beat!=='outro'||!signalsDone||!entryReady)return;
   const n=((Math.floor(time*media.heroFPS)%media.heroFrames)+media.heroFrames)%media.heroFrames;
   if(heroLastNative!==null&&heroLastNative-n>150)heroCycle++;heroLastNative=n;
   const absolute=n+heroCycle*media.heroFrames;
   if(entryTargetAbs===null)entryTargetAbs=Math.ceil((absolute+3)/media.heroFrames)*media.heroFrames;
   el.dataset.heroNativeFrame=String(n);
   if(absolute>=entryTargetAbs&&absolute-entryTargetAbs<=2)beginFilm(n);
   else if(absolute>entryTargetAbs+2)entryTargetAbs=(Math.floor(absolute/media.heroFrames)+1)*media.heroFrames;
  };
  const watchHeroGate=()=>{
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(!hv||disposed||failed||beat!=='outro')return;
   heroGateVideo=hv;if(heroGateCallback||!hv.requestVideoFrameCallback)return;
   heroGateCallback=hv.requestVideoFrameCallback((_,m)=>{heroGateCallback=0;if(beat==='outro'){el.dataset.heroPacketFrame=String(Math.round(m.mediaTime*media.heroFPS)%media.heroFrames);observeHero(hv.currentTime);watchHeroGate();}});
  };
  const beginOutro=()=>{
   if(beat!=='hero'||failed)return;captureProjection();projectionLocked=true;
   // Never crop a portrait window into this deliberately landscape composition.
   if(projection.x<-1||projection.y<-1||projection.x+media.width*projection.scale>width+1){fail('wide-composition-unavailable',false);return;}
   top=root.getBoundingClientRect().top+scrollY;internalScroll=true;scrollTo({top:top+2,behavior:'instant'});lastY=scrollY;internalScroll=false;
   const tr=tracked(),start=Math.min(Number(tr?.dataset.signalReveal)||0,Number(tr?.dataset.signalEnd)||0);
   outroMS=signalTravelMs(start,signalStart.head/24,HERO_ENTRANCE_RATE);at=performance.now();signalsDone=false;gateWaitingAt=0;entryTargetAbs=null;heroLastNative=null;heroCycle=0;setBeat('outro');markEntryReady();watchHeroGate();syncControls();schedule();
  };
  const requestHold=()=>{
   if(holdPending||goingBack||beat!=='approach'||v.seeking||v.readyState<2||v.currentTime<media.holdFrame/media.fps)return;
   holdPending=true;v.pause();const token=epoch;const alpha=clamp((frame-165)/8.4);
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(disposed||failed||token!==epoch||!holdPending)return;
    holdPending=false;picture(Math.max(media.holdFrame,Math.min(180,Math.floor(v.currentTime*media.fps))));setBeat('question');readAt=performance.now();readStart=alpha*350;paintCopy();syncControls();primeReverse();schedule();
   }));
  };
  const beginLight=()=>{
   if(beat!=='question'||goingBack)return;
   forwardResume=active==='reverse';forwardResumePacket=-1;forwardResumePackets=0;
   setBeat('backlight');readAt=0;play();syncControls();schedule();
  };
  const release=()=>{if(beat!=='evidence')return;setBeat('exit');el.dataset.arcScrollReleased='true';root.style.height=height+2+'px';syncControls();};
  const finishReverse=()=>{
   r.pause();goingBack=false;pendingReverse=false;
   if(reverseTarget===entryGate){reset();return;}
   // Keep the native reverse photograph that actually reached this pose.
   // WebKit can retain an old painted surface after a hidden paused seek.
   // The original forward player takes over only after advancing native frames.
   active='reverse';v.style.opacity='0';r.style.opacity='1';picture(media.holdFrame);setBeat('question');readAt=performance.now()-350;readStart=0;paintCopy();syncControls();schedule();
  };
  const startReverse=()=>{
   if(!goingBack||r.readyState<2)return;
   try{
    r.pause();
    // A WebKit Blob decoder can stall seeking back across its first keyframe.
    // Reopen the same verified bytes for frame0; never seek a running scene.
    if(r.currentTime>(reverseGoal+1)/media.fps){r.load();return;}
    if(reverseGoal===0){
     if(r.currentTime>.5/media.fps||r.seeking){r.load();return;}
    }else if(Math.abs(r.currentTime-(reverseGoal+.25)/media.fps)>.75/media.fps)r.currentTime=(reverseGoal+.25)/media.fps;
    play(r);
   }catch{fail('reverse-unavailable');}
  };
  const reverse=(target:number)=>{
   if(!shown){reset();return;}epoch++;holdPending=false;v.pause();goingBack=true;pendingReverse=true;reverseTarget=target;reverseGoal=media.lastFrame-frame;reverseAt=performance.now();
   setBeat(target===LOOP_A_LAST_FRAME?'backlight':'approach');paintCopy();syncControls();
   if(reverseBlob){primeReverse();startReverse();}else void loadReverse().then(ok=>{if(ok&&goingBack){primeReverse();if(r.readyState>=2)startReverse();}});schedule();
  };
  const presented=(time:number)=>{
   const f=Math.max(0,Math.min(media.lastFrame,Math.round(time*media.fps)));lastNativeV=performance.now();
   if(f!==lastForward){lastForward=f;lastPictureAt=performance.now();}
   if(!shown){markEntryReady();return;}if(goingBack)return;
   if(forwardResume){
    if(v.paused||v.seeking||v.readyState<2||f<media.holdFrame||f>media.lightStartFrame)return;
    if(f>forwardResumePacket){forwardResumePacket=f;forwardResumePackets++;}
    if(forwardResumePackets<2)return;
    forwardResume=false;active='forward';v.style.opacity='1';r.style.opacity='0';
   }
   if(active!=='forward')return;
   picture(f);if(outgoingCover){outgoingCover.pause();outgoingCover=null;}
   if(beat==='approach'&&f>=media.holdFrame)requestHold();
   else if(beat==='backlight'&&f>=media.lastFrame&&v.currentTime>=media.lastFrame/media.fps){v.pause();setBeat('evidence');readAt=performance.now();syncControls();}
   paintCopy();schedule();
  };
  const presentedReverse=(time:number)=>{
   const rf=Math.max(0,Math.min(media.lastFrame,Math.round(time*media.fps)));lastNativeR=performance.now();
   if(!goingBack)return;
   if(pendingReverse){if(r.seeking||r.paused||r.readyState<2||rf<reverseGoal-1||rf>reverseGoal+3)return;
    pendingReverse=false;active='reverse';r.style.opacity='1';v.style.opacity='0';
    // Prepare the SAME original photograph, never a replacement image.
    try{v.currentTime=((reverseTarget===media.holdFrame?media.holdFrame:0)+.25)/media.fps;}catch{}
    const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(hv){hv.pause();try{hv.currentTime=0;}catch{}}
   }
   if(rf!==lastReverse){lastReverse=rf;lastPictureAt=performance.now();}
   picture(media.lastFrame-rf);paintCopy();
   if(frame<=reverseTarget)finishReverse();schedule();
  };
  const requestForward=()=>{if(!disposed&&v.requestVideoFrameCallback)vfc=v.requestVideoFrameCallback((_,m)=>{presented(m.mediaTime);requestForward();});};
  const requestReverse=()=>{if(!disposed&&r.requestVideoFrameCallback)rfc=r.requestVideoFrameCallback((_,m)=>{presentedReverse(m.mediaTime);requestReverse();});};
  const loadedReverse=()=>{if(goingBack)startReverse();};
  const tick=()=>{
   raf=0;if(disposed||failed||document.hidden)return;const now=performance.now();
   if(beat==='outro'){
    const u=outroMS?clamp((now-at)/outroMS):1;signal(u);foregroundAt(u);
    if(u>=1){signalsDone=true;if(!gateWaitingAt)gateWaitingAt=now;watchHeroGate();const hv=heroGateVideo;if(hv)observeHero(hv.currentTime);}
    if(gateWaitingAt&&now-gateWaitingAt>6500)fail('native-hero-match-unavailable');
   }
   if(shown&&!goingBack&&(active==='forward'||forwardResume)){
    if(!v.paused&&v.readyState>=2&&!v.seeking&&now-lastNativeV>90)presented(v.currentTime);
    if(beat==='approach'&&v.currentTime>=media.holdFrame/media.fps)requestHold();paintCopy();
    if(beat==='backlight'&&v.currentTime>=media.lastFrame/media.fps)presented(media.lastFrame/media.fps);
    if(['approach','backlight'].includes(beat)&&!holdPending&&now-lastPictureAt>5000)fail('native-video-stalled');
   }
   if(goingBack){
    if(!r.paused&&r.readyState>=2&&!r.seeking&&now-lastNativeR>90)presentedReverse(r.currentTime);
    if(!pendingReverse&&reverseTarget===media.holdFrame&&r.currentTime>=(media.lastFrame-media.holdFrame)/media.fps)finishReverse();
    if(pendingReverse&&now-reverseAt>7000||!pendingReverse&&now-lastPictureAt>5000)fail('reverse-loading');
   }
   if(beat!=='hero'&&beat!=='exit'&&beat!=='evidence'&&!(beat==='question'&&now-readAt>400))schedule();
  };
  function schedule(){if(!raf&&!disposed)raf=requestAnimationFrame(tick);}
  // The established pointer/wheel/keyboard/top/reading-panel semantics follow.
  const pinned=()=>!failed&&scrollY>=top-1&&scrollY<=top+3&&!location.hash;
  const isControl=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('a,button,input,select,textarea,[contenteditable=true]');
  const panelCanScroll=(target:EventTarget|null,delta:number)=>{
   if(beat!=='evidence'||!(target instanceof Node)||!e.contains(target)||e.scrollHeight<=e.clientHeight+1)return false;
   return delta>0?e.scrollTop<e.scrollHeight-e.clientHeight-1:e.scrollTop>1;
  };
  const intent=(delta:number,began:number)=>{
   if(!delta||!pinned())return false;if(goingBack)return true;
   if(delta>0){
    if(beat==='hero')beginOutro();
    else if(beat==='question'&&began>readAt)beginLight();
    else if(beat==='evidence'&&(began>readAt||performance.now()-readAt>150)){release();return false;}
    return beat!=='exit';
   }
   if(beat==='outro'){reset();return true;}
   if(beat==='pickup'||beat==='focus'||beat==='approach'||beat==='question'){reverse(entryGate);return true;}
   if(beat==='backlight'||beat==='evidence'){reverse(LOOP_A_LAST_FRAME);return true;}
   return false;
  };
  const wheel=(event:WheelEvent)=>{
   if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||isControl(event.target)||panelCanScroll(event.target,event.deltaY))return;
   const now=performance.now();lastNativeAt=now;lastNativeDirection=Math.sign(event.deltaY);
   if(now<topHoldUntil){if(now-lastNativeWheelAt>180)topHoldUntil=0;else{event.preventDefault();return;}}
   if(now-wheelAt>180||Math.sign(event.deltaY)!==Math.sign(wheelSum)){wheelBegan=now;wheelSum=0;}
   wheelAt=now;wheelSum+=event.deltaY;
   if(Math.abs(wheelSum)>=8&&intent(wheelSum,wheelBegan))event.preventDefault();
  };
  const touchStart=(event:TouchEvent)=>{
   if(event.touches.length!==1||isControl(event.target)){touch=null;return;}
   lastNativeAt=performance.now();lastNativeDirection=0;topHoldUntil=0;
   touch={y:event.touches[0].clientY,startY:event.touches[0].clientY,began:performance.now(),target:event.target};
  };
  const touchMove=(event:TouchEvent)=>{
   if(!touch||event.touches.length!==1)return;
   lastNativeAt=performance.now();const y=event.touches[0].clientY,delta=touch.y-y,total=touch.startY-y;touch.y=y;lastNativeDirection=Math.sign(delta);
   if(Math.abs(total)<8||panelCanScroll(touch.target,delta))return;
   if(intent(delta,touch.began))event.preventDefault();
  };
  const touchEnd=()=>{touch=null;nativeTouchY=null;};
  const key=(event:KeyboardEvent)=>{
   if(failed)return;
   if(isControl(event.target)||event.altKey||event.ctrlKey||event.metaKey)return;
   const delta=['ArrowDown','PageDown',' '].includes(event.key)?1:['ArrowUp','PageUp'].includes(event.key)?-1:0;
   lastNativeAt=performance.now();lastNativeDirection=0;topHoldUntil=0;
   if(event.key==='Home'){reset(true);return;}
   if(delta){lastNativeDirection=delta;lastNativeAt=performance.now();if(intent(delta,event.timeStamp))event.preventDefault();}
  };
  const scroll=()=>{
   if(failed)return;
   const y=scrollY,now=performance.now();
   const recentNativeReverse=lastNativeDirection<0&&now-lastNativeAt<250;
   if(now<topHoldUntil&&y>top+.5&&y<top+height*.5){window.scrollTo({top,behavior:'instant'});lastY=top;return;}
   if(!internalScroll&&beat!=='hero'&&lastY>top+.5&&y<=top+.5&&(beat!=='exit'||!recentNativeReverse)){reset(true);}
   else if(!internalScroll&&beat==='exit'&&lastY-y>height*.1&&y<=top+32&&!recentNativeReverse){reset(true);window.scrollTo({top,behavior:'instant'});}
   // Native scrollbar/assistive scroll can enter without a captured gesture.
   else if(beat==='hero'&&y>top+1&&y<top+height*.5)beginOutro();
   else if(beat==='exit'&&y<=top+2&&y<lastY){setBeat('evidence');syncControls();}
   lastY=y;
  };
  const noteWheel=(event:WheelEvent)=>{lastNativeWheelAt=lastNativeAt=performance.now();lastNativeDirection=Math.sign(event.deltaY);};
  const noteTouchStart=(event:TouchEvent)=>{if(event.touches.length===1){nativeTouchY=event.touches[0].clientY;topHoldUntil=0;}else nativeTouchY=null;};
  const noteTouchMove=(event:TouchEvent)=>{if(nativeTouchY!==null&&event.touches.length===1){lastNativeAt=performance.now();lastNativeDirection=Math.sign(nativeTouchY-event.touches[0].clientY);nativeTouchY=event.touches[0].clientY;}else if(event.touches.length!==1)nativeTouchY=null;};
  const error=()=>fail('native-media-error',beat!=='hero');
  const reverseError=()=>{el.dataset.reverseTransport='decode-unavailable';if(goingBack)fail('reverse-media-error');};
  const measure=()=>{width=stage.clientWidth;height=stage.clientHeight;top=root.getBoundingClientRect().top+scrollY;root.style.height=height+2+'px';if(!projectionLocked)captureProjection();picture(frame);};
  const visibility=()=>{if(document.hidden){v.pause();r.pause();}else if(shown){if(goingBack&&!pendingReverse)play(r);else if(!goingBack&&!holdPending&&(beat==='approach'||beat==='backlight'))play();}schedule();};
  const explicitNext=()=>{if(beat==='question')beginLight();else if(beat==='evidence')reverse(LOOP_A_LAST_FRAME);};
  v.defaultMuted=r.defaultMuted=true;v.muted=r.muted=true;v.playbackRate=r.playbackRate=1;v.loop=r.loop=false;
  active='forward';measure();reveal(false);ink(0,0);syncControls();markEntryReady();requestForward();requestReverse();
  v.addEventListener('loadeddata',markEntryReady);v.addEventListener('seeked',markEntryReady);v.addEventListener('error',error);
  r.addEventListener('loadeddata',loadedReverse);r.addEventListener('error',reverseError);
  // An eager browser may fail the resource before this effect subscribes.
  if(v.error)error();
  const ended=()=>presented(media.lastFrame/media.fps),reverseEnded=()=>presentedReverse(media.lastFrame/media.fps);v.addEventListener('ended',ended);r.addEventListener('ended',reverseEnded);
  stage.addEventListener('wheel',wheel,{passive:false});stage.addEventListener('touchstart',touchStart,{passive:true});stage.addEventListener('touchmove',touchMove,{passive:false});stage.addEventListener('touchend',touchEnd,{passive:true});stage.addEventListener('touchcancel',touchEnd,{passive:true});
  window.addEventListener('wheel',noteWheel,{passive:true});window.addEventListener('touchstart',noteTouchStart,{passive:true});window.addEventListener('touchmove',noteTouchMove,{passive:true});window.addEventListener('touchend',touchEnd,{passive:true});window.addEventListener('touchcancel',touchEnd,{passive:true});window.addEventListener('keydown',key);window.addEventListener('scroll',scroll);document.addEventListener('visibilitychange',visibility);
  next.current?.addEventListener('click',explicitNext);const resize=new ResizeObserver(measure);resize.observe(stage);
  return()=>{
   disposed=true;epoch++;bypass.current=()=>{};stopHeroGate();reverseAbort.abort();v.pause();r.pause();cancelAnimationFrame(raf);v.cancelVideoFrameCallback?.(vfc);r.cancelVideoFrameCallback?.(rfc);resize.disconnect();if(reverseBlob)URL.revokeObjectURL(reverseBlob);
   v.removeEventListener('loadeddata',markEntryReady);v.removeEventListener('seeked',markEntryReady);v.removeEventListener('error',error);v.removeEventListener('ended',ended);r.removeEventListener('loadeddata',loadedReverse);r.removeEventListener('error',reverseError);r.removeEventListener('ended',reverseEnded);
   stage.removeEventListener('wheel',wheel);stage.removeEventListener('touchstart',touchStart);stage.removeEventListener('touchmove',touchMove);stage.removeEventListener('touchend',touchEnd);stage.removeEventListener('touchcancel',touchEnd);
   window.removeEventListener('wheel',noteWheel);window.removeEventListener('touchstart',noteTouchStart);window.removeEventListener('touchmove',noteTouchMove);window.removeEventListener('touchend',touchEnd);window.removeEventListener('touchcancel',touchEnd);window.removeEventListener('keydown',key);window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',visibility);next.current?.removeEventListener('click',explicitNext);
   root.style.height=oldHeight;stage.style.setProperty('--run-foreground',oldForeground);signal(null);
   for(const prior of chrome){const n=prior.node;if(prior.opacity)n.style.setProperty('opacity',prior.opacity,prior.priority);else n.style.removeProperty('opacity');if(prior.transition)n.style.setProperty('transition',prior.transition,prior.transitionPriority);else n.style.removeProperty('transition');n.inert=prior.inert;if(prior.aria===null)n.removeAttribute('aria-hidden');else n.setAttribute('aria-hidden',prior.aria);n.toggleAttribute('data-runner-hidden',prior.hidden);}
  };
 },[locale,onBypass]);
 return <><div ref={layer} className="runner-arc selected-runner-arc desktop-approved-runner-arc" data-selected-runner-a="true" data-desktop-approved="true" data-arc-mode="trigger" data-arc-beat="hero" data-arc-cut="original">
  <video ref={video} data-selected-runner-video src={media.src} crossOrigin="anonymous" preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
  <video ref={reverseVideo} data-desktop-runner-reverse crossOrigin="anonymous" preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true" style={{opacity:0}}/>
  <div className="selected-runner-copy">
   <h2 ref={question} className="runner-arc-question" aria-hidden="true" inert>{locale==='es'?<>¿Qué significa<br/>estar «sano»</>:copy.heading[0]}<em>{copy.heading[1]}</em></h2>
   <div ref={evidence} className="runner-arc-evidence" aria-hidden="true" inert>
    <div className="runner-arc-evidence-intro"><p className="runner-arc-kicker">{copy.heading.join(' ')}</p><h2>{copy.takeaway}</h2><p className="runner-arc-lead">{copy.lead}</p></div>
    <ul>{copy.statistics.map(stat=><li key={stat.value}><span className="runner-arc-value">{stat.value}</span><div><p>{stat.text}</p><a href={stat.sourceHref} aria-label={stat.sourceDescription}>{stat.sourceLabel}</a></div></li>)}</ul>
    <p className="runner-arc-source">{copy.sourceContext}</p>
   </div>
  </div>
 </div><div ref={controls} className="runner-arc-controls selected-runner-controls" data-active="false" aria-label={locale==='es'?'Controles de la animación':'Animation controls'}>
  <button ref={next} data-selected-runner-action="next" type="button" disabled>{locale==='es'?'Ver datos':'See the data'}</button>
  <a data-selected-runner-action="skip" href="#runner-motion-static" onClick={event=>{event.preventDefault();bypass.current();}}>{locale==='es'?'Saltar animación':'Skip animation'}</a>
 </div></>;
}
