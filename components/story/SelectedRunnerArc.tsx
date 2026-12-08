'use client';

import {useEffect,useRef} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {HERO_ENTRANCE_RATE} from '@/lib/story-scroll-timing';
import {signalStart} from '@/lib/runner-signals';
import {signalTravelMs} from './runner-signal-clock';
import {loopZoomStateAt,loopTransitionDefocusAt,loopHeroMaskRect,LOOP_H_FIT,LOOP_PREFIX_FRAMES,LOOP_LAST_FRAME,LOOP_A_LAST_FRAME} from './runner-looped-camera';
import selected from './runner-looped-source.json';
import './runner-scroll-arc.css';
import './selected-runner-arc.css';

type Beat='hero'|'outro'|'pickup'|'focus'|'approach'|'question'|'backlight'|'evidence'|'exit';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};

/** One mounted forward decoder owns focus, the complete selected A zoom and
 * the approved lighting continuation. Copy is independent, never in the film. */
export function SelectedRunnerArc({onBypass}:{onBypass?:(jump:boolean)=>void}){
 const {locale}=useSiteLanguage(),copy=reportUnderstanding[locale];
 const layer=useRef<HTMLDivElement>(null),video=useRef<HTMLVideoElement>(null);
 const question=useRef<HTMLHeadingElement>(null),evidence=useRef<HTMLDivElement>(null);
 const controls=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null);
 const bypass=useRef<()=>void>(()=>{});
 useEffect(()=>{
  const el=layer.current,v=video.current,q=question.current,e=evidence.current;
  const stage=el?.closest<HTMLElement>('.stage'),root=stage?.closest<HTMLElement>('.opening-runner');
  if(!el||!v||!q||!e||!stage||!root)return;
  let beat:Beat='hero',frame=0,disposed=false,raf=0,rvfc=0,reverseRaf=0;
  let width=stage.clientWidth,height=stage.clientHeight,top=root.getBoundingClientRect().top+scrollY;
  let at=0,outroMS=0,readAt=0,readyAt=0,lastPictureAt=0,lastPresented=-1,readStart=0;
  let goingBack=false,reverseTarget=0,reverseAt=0,reverseFrame=0,reverseBusy=false,reverseProgressAt=0;
  let wheelAt=0,wheelBegan=0,wheelSum=0,lastY=scrollY,internalScroll=false,topHoldUntil=0,lastNativeAt=-Infinity,lastNativeDirection=0,lastNativeWheelAt=-Infinity,nativeTouchY:number|null=null;
  let heroGateCallback=0,heroGateVideo:HTMLVideoElement|null=null,signalsDone=false,gateWaitingAt=0;
  let touch:{y:number;startY:number;began:number;target:EventTarget|null}|null=null;
  let entryGate=195,entryTargetAbs:number|null=null,heroLastNative:number|null=null,heroCycle=0;
  let outgoingCover:HTMLVideoElement|null=null;
  let endpointHold:number|null=null,holdFadeAt=0,holdFadeStart=0;
  let failed=false,shown=false,entryReady=false;
  const oldHeight=root.style.height,oldForeground=stage.style.getPropertyValue('--run-foreground');
  const foreground=[...stage.querySelectorAll<HTMLElement>('.runner-headline,.hero-kit-slot,.chapter-nav,.stage-note')];
  const foregroundOriginal=foreground.map(node=>({node,opacity:node.style.getPropertyValue('opacity'),priority:node.style.getPropertyPriority('opacity'),transition:node.style.getPropertyValue('transition'),transitionPriority:node.style.getPropertyPriority('transition'),inert:node.inert,aria:node.getAttribute('aria-hidden')}));
  const masthead=root.parentElement?.querySelector<HTMLElement>(':scope > .masthead');
  const mastheadStyle=masthead?.style.getPropertyValue('opacity')??'',mastheadPriority=masthead?.style.getPropertyPriority('opacity')??'',mastheadTransition=masthead?.style.getPropertyValue('transition')??'',mastheadTransitionPriority=masthead?.style.getPropertyPriority('transition')??'',mastheadInert=masthead?.inert??false,mastheadHidden=masthead?.hasAttribute('data-runner-hidden')??false;
  const tracked=()=>stage.querySelector<HTMLElement>('[data-tracked-runner]');
  const signal=(value:number|null)=>tracked()?.dispatchEvent(new CustomEvent('eva-runner-reverse',{detail:value}));
  const announce=()=>stage.dispatchEvent(new Event('eva-arc-cut'));
  const setBeat=(value:Beat)=>{beat=value;el.dataset.arcBeat=value;el.dataset.direction=goingBack?'reverse':'forward';};
  const foregroundAt=(progress:number)=>{
   stage.style.setProperty('--run-foreground',String(1-ease(progress)));
   if(masthead){if(progress>0)masthead.style.setProperty('transition','none','important');else if(mastheadTransition)masthead.style.setProperty('transition',mastheadTransition,mastheadTransitionPriority);else masthead.style.removeProperty('transition');masthead.style.setProperty('opacity',String(1-ease(progress)),'important');masthead.inert=progress>=1;masthead.toggleAttribute('data-runner-hidden',progress>=1);}
   foreground.forEach(n=>{const prior=foregroundOriginal.find(row=>row.node===n)!;if(progress>0)n.style.setProperty('transition','none','important');else if(prior.transition)n.style.setProperty('transition',prior.transition,prior.transitionPriority);else n.style.removeProperty('transition');n.style.setProperty('opacity',String(1-ease(progress)),'important');n.inert=progress>=1;n.setAttribute('aria-hidden',String(progress>=1));});
  };
  const picture=(f:number)=>{
   frame=Math.max(0,Math.min(LOOP_LAST_FRAME,f));
   const zoom=loopZoomStateAt(frame,entryGate,width,height),pose=zoom.camera,logical=frame-LOOP_PREFIX_FRAMES;
   el.dataset.zoomState=JSON.stringify({physicalScale:zoom.physicalScale,physicalVelocity:zoom.physicalVelocity,sourceMagnification:zoom.sourceMagnification,anchorX:zoom.anchorX,anchorY:zoom.anchorY});
   v.style.width='1920px';v.style.height=`${1080+selected.topExtension+selected.bottomExtension}px`;
   v.style.transform=`translate3d(${pose.x}px,${pose.y-selected.topExtension*pose.scale}px,0) scale(${pose.scale})`;
   const sigma=loopTransitionDefocusAt(frame);v.style.filter=sigma>0?`blur(${sigma}px)`:'none';
   // Carry H's ORIGINAL source feather through the first same-shot match.
   // It opens only with the native H→A optical resolution, not reading ink.
   const fill=ease(logical/7),mask=loopHeroMaskRect(width,height);
   if(logical<8){
    const solid=`linear-gradient(rgba(0,0,0,${fill}),rgba(0,0,0,${fill}))`;
    const radial='radial-gradient(ellipse,black 36%,transparent 73%)';
    const side='linear-gradient(to right,transparent,black 14%,black 86%,transparent)';
    v.style.maskImage=width<=700?`${solid},${radial}`:`${solid},${radial},${side}`;
    const size=`${mask.width}px ${mask.height}px`,position=`${mask.x}px ${mask.y}px`;
    v.style.maskSize=`100% 100%,${size}${width<=700?'':','+size}`;
    v.style.maskPosition=`0 0,${position}${width<=700?'':','+position}`;
    v.style.maskRepeat='no-repeat';v.style.maskComposite=width<=700?'add':'add,intersect';
   }else v.style.maskImage='none';
   el.dataset.hMaskFill=String(fill);
   el.dataset.mediaFrame=String(logical);el.dataset.transportFrame=String(frame);
   el.dataset.cameraFrame=String(Math.max(0,Math.min(logical,299)));
   el.dataset.cameraPose=JSON.stringify(pose);el.dataset.sourceDefocus=String(sigma);
   el.dataset.hPickupProgress=String(clamp((frame-entryGate)/(LOOP_PREFIX_FRAMES-entryGate)));
   el.dataset.hCamera=JSON.stringify({scale:pose.scale*LOOP_H_FIT.scale,x:pose.x+pose.scale*LOOP_H_FIT.x,y:pose.y+pose.scale*LOOP_H_FIT.y});
   el.dataset.sourceIdentity=v.currentSrc||v.src;
  };
  const ink=(qa:number,ea:number)=>{
   el.style.setProperty('--selected-q',String(qa));el.style.setProperty('--selected-e',String(ea));
   q.setAttribute('aria-hidden',String(qa<.99));q.inert=qa<.99;
   e.setAttribute('aria-hidden',String(ea<.99));e.inert=ea<.99;
   el.dataset.readingShade=String(Math.max(qa,ea));
  };
  const paintCopy=()=>{
   let qa=0,ea=0;
   if(endpointHold!==null)qa=ease((performance.now()-holdFadeAt+holdFadeStart)/350);
   else if(beat==='approach'||beat==='focus')qa=ease((frame-LOOP_PREFIX_FRAMES-275)/21);
   else if(beat==='question')qa=ease((performance.now()-readAt+readStart)/350);
   else if(beat==='backlight'){
    const f=Math.max(0,frame-LOOP_PREFIX_FRAMES-300);qa=1-ease(f/21);ea=ease((f-21)/39);
   }else if(beat==='evidence'||beat==='exit')ea=1;
   ink(qa,ea);
  };
  const syncControls=()=>{
   if(!next.current||!controls.current)return;
   const allowed=beat==='question'||beat==='evidence';
   next.current.disabled=!allowed;next.current.dataset.ready=String(allowed);
   next.current.textContent=locale==='es'?(beat==='evidence'?'Volver a la pregunta':'Ver datos'):(beat==='evidence'?'Back to the question':'See the data');
   controls.current.dataset.active=String(beat!=='hero'&&beat!=='exit');
  };
  const reveal=(active:boolean,liveHero=false)=>{
   shown=active;el.style.opacity=active?'1':'0.001';el.dataset.arcCut=active?'live':'original';
   el.dataset.ownerLiveHandoff=active&&liveHero?'true':'false';announce();
  };
  const stopHeroGate=()=>{if(heroGateCallback)heroGateVideo?.cancelVideoFrameCallback?.(heroGateCallback);heroGateCallback=0;heroGateVideo=null;};
  const reset=(systemTop=false)=>{
   stopHeroGate();signalsDone=false;gateWaitingAt=0;entryTargetAbs=null;heroLastNative=null;heroCycle=0;outgoingCover=null;endpointHold=null;delete el.dataset.endpointHold;
   if(systemTop)topHoldUntil=performance.now()+1500;
   goingBack=false;cancelAnimationFrame(reverseRaf);reverseRaf=0;
   v.pause();setBeat('hero');ink(0,0);foregroundAt(0);signal(null);reveal(false);syncControls();
   entryReady=false;try{v.currentTime=0;}catch{/* A revoked source is handled by fail-open. */}
   frame=0;picture(0);root.style.height=`${height+2}px`;readyAt=0;
  };
  const fail=(reason:string,jump=true)=>{
   if(disposed||failed)return;endpointHold=null;delete el.dataset.endpointHold;failed=true;touch=null;nativeTouchY=null;topHoldUntil=0;goingBack=false;stopHeroGate();el.dataset.failure=reason;
   v.pause();cancelAnimationFrame(reverseRaf);setBeat('exit');ink(0,0);reveal(false);foregroundAt(0);signal(null);
   root.style.height=`${height}px`;syncControls();onBypass?.(jump);
  };
  bypass.current=()=>fail('explicit-skip');
  const play=()=>{v.defaultPlaybackRate=1;v.playbackRate=1;lastPictureAt=performance.now();v.play().catch(()=>fail('playback-blocked'));};
  const markEntryReady=()=>{
   if(v.readyState<2||v.seeking||Math.abs(v.currentTime-entryGate/60)>=1/60)return;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!disposed&&!shown&&!v.seeking&&Math.abs(v.currentTime-entryGate/60)<1/60){entryReady=true;readyAt=0;}
   }));
  };
  const prepareEntry=(absoluteHeroFrame:number,leadFrames:number)=>{
   const earliest=absoluteHeroFrame+Math.max(12,leadFrames);
   entryTargetAbs=earliest;
   entryGate=((entryTargetAbs%300)+300)%300;entryReady=false;readyAt=performance.now();
   el.dataset.preparedHeroGate=String(entryGate);el.dataset.preparedHeroTarget=String(entryTargetAbs);
   v.pause();v.currentTime=(entryGate+.25)/60;markEntryReady();
  };
  const beginFilm=(matchedHeroFrame:number)=>{
   if(v.error||v.readyState<2||v.seeking||!entryReady||Math.abs(v.currentTime-entryGate/60)>=1/60)return;
   el.dataset.entryHeroNativeFrame=String(matchedHeroFrame);
   el.dataset.entryHeroNativeTime=String(heroGateVideo?.currentTime??'');
   el.dataset.entryPrefixFrame=String(entryGate);
   outgoingCover=heroGateVideo;stopHeroGate();
   // The first film pixels are the SAME native H shot and original cover map.
   goingBack=false;setBeat('pickup');picture(entryGate);ink(0,0);foregroundAt(1);
   el.dataset.entryHCamera=el.dataset.hCamera;
   reveal(true,true);el.style.opacity='0';el.dataset.entryOpacity='0';
   el.dataset.focusDriver='native-frame-opacity-and-photographic-soft-match';play();syncControls();
  };
  const watchHeroGate=()=>{
   const h=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
   if(!h||!h.requestVideoFrameCallback||disposed||beat!=='outro')return;
   if(heroGateVideo!==h){stopHeroGate();heroGateVideo=h;}
   if(heroGateCallback)return;
   heroGateCallback=h.requestVideoFrameCallback((_,meta)=>{
    heroGateCallback=0;if(disposed||heroGateVideo!==h||beat!=='outro')return;
    const nativeFrame=((Math.round(meta.mediaTime*60)%300)+300)%300;
    if(heroLastNative!==null&&heroLastNative-nativeFrame>150)heroCycle++;
    heroLastNative=nativeFrame;const absolute=nativeFrame+heroCycle*300;
    el.dataset.heroNativeFrame=String(nativeFrame);
    if(entryTargetAbs===null)prepareEntry(absolute,Math.ceil(Math.max(0,outroMS-(performance.now()-at))*.06)+12);
    if(signalsDone&&entryTargetAbs!==null&&absolute===entryTargetAbs&&!h.seeking&&!h.paused&&entryReady)beginFilm(nativeFrame);
    else if(entryTargetAbs!==null&&absolute>entryTargetAbs)prepareEntry(absolute,12);
    if(beat==='outro')watchHeroGate();
   });
  };
  const beginOutro=()=>{
   if(beat!=='hero'||failed)return;
   top=root.getBoundingClientRect().top+scrollY;
   internalScroll=true;window.scrollTo({top:top+2,behavior:'instant'});lastY=scrollY;internalScroll=false;
   const tr=tracked(),start=Math.min(Number(tr?.dataset.signalReveal)||0,Number(tr?.dataset.signalEnd)||0);
   outroMS=signalTravelMs(start,signalStart.head/24,HERO_ENTRANCE_RATE);
   at=performance.now();signalsDone=false;gateWaitingAt=0;entryTargetAbs=null;heroLastNative=null;heroCycle=0;setBeat('outro');watchHeroGate();syncControls();schedule();
  };
  const beginLight=()=>{
   if(beat!=='question')return;goingBack=false;setBeat('backlight');readAt=0;play();syncControls();
  };
  const release=()=>{
   if(beat!=='evidence')return;setBeat('exit');syncControls();
   el.dataset.arcScrollReleased='true';root.style.height=`${height+2}px`;
  };
  const finishReverse=()=>{
   goingBack=false;
   if(reverseTarget===entryGate){reset();return;}
   setBeat('question');readAt=performance.now()-350;readStart=0;ink(1,0);syncControls();
  };
  const reverse=(target:number)=>{
   endpointHold=null;delete el.dataset.endpointHold;
   if(outgoingCover){reset();return;}
   v.pause();goingBack=true;reverseTarget=target;reverseAt=performance.now();reverseFrame=frame;reverseBusy=false;reverseProgressAt=performance.now();
   setBeat(target===LOOP_A_LAST_FRAME?'backlight':frame<LOOP_PREFIX_FRAMES?'pickup':'approach');syncControls();
   const tick=(now:number)=>{
    if(disposed||!goingBack)return;
    if(now-reverseProgressAt>1400){fail('reverse-seek-timeout');return;}
    const desired=Math.max(reverseTarget,reverseFrame-Math.floor((now-reverseAt)*.06));
    if(!reverseBusy&&!v.seeking){
     if(frame<=reverseTarget){finishReverse();return;}
     reverseBusy=true;v.currentTime=(desired+.25)/60;
    }
    reverseRaf=requestAnimationFrame(tick);
   };
   reverseRaf=requestAnimationFrame(tick);
  };
  const presented=(time:number)=>{
   const f=Math.max(0,Math.min(LOOP_LAST_FRAME,Math.round(time*60)));
   if(f!==lastPresented){lastPictureAt=performance.now();lastPresented=f;}
   if(!shown&&!goingBack)markEntryReady();
   if(!shown||goingBack)return;
   picture(f);
   if(outgoingCover){
    const alpha=clamp((f-entryGate)/4);el.style.opacity=String(alpha);el.dataset.entryOpacity=String(alpha);
    // Opacity and decoder ownership use the SAME native packet, not wall time.
    if(alpha>=1){const outgoing=outgoingCover;outgoingCover=null;el.dataset.ownerLiveHandoff='false';announce();outgoing.pause();}
   }
   if(beat==='pickup'&&f>=LOOP_PREFIX_FRAMES)setBeat('focus');
   if(beat==='focus'&&f>=LOOP_PREFIX_FRAMES+8)setBeat('approach');
   if((beat==='focus'||beat==='approach')&&f>=LOOP_PREFIX_FRAMES+287){
    // Native A275..299 is the same genuine held photograph. Stop inside that
    // tail with200ms headroom, then own the exact A299 packet before Next.
    v.pause();
    if(endpointHold===null){
     holdFadeAt=performance.now();holdFadeStart=clamp((f-LOOP_PREFIX_FRAMES-275)/21)*350;
    }
    if(f===LOOP_A_LAST_FRAME){
     endpointHold=null;delete el.dataset.endpointHold;setBeat('question');
     readAt=holdFadeAt;readStart=holdFadeStart;syncControls();
    }else if(endpointHold===null){
     endpointHold=LOOP_A_LAST_FRAME;el.dataset.endpointHold=String(endpointHold);
     try{v.currentTime=(LOOP_A_LAST_FRAME+.25)/60;}catch{fail('endpoint-hold-seek-failed');}
    }
   }else if(beat==='backlight'&&f>=LOOP_LAST_FRAME){v.pause();setBeat('evidence');readAt=performance.now();syncControls();}
   paintCopy();schedule();
  };
  const requestPicture=()=>{
   if(disposed)return;
   if(v.requestVideoFrameCallback)rvfc=v.requestVideoFrameCallback((_,meta)=>{presented(meta.mediaTime);requestPicture();});
  };
  const seeked=()=>{
   if(goingBack){const f=Math.round(v.currentTime*60);if(f!==frame)reverseProgressAt=performance.now();picture(f);paintCopy();reverseBusy=false;}
   else if(endpointHold!==null&&!v.requestVideoFrameCallback)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!disposed&&endpointHold!==null&&!v.seeking)presented(Math.floor(v.currentTime*60)/60);}));
   else markEntryReady();
  };
  const loaded=()=>markEntryReady();
  const tick=()=>{
   raf=0;if(disposed||document.hidden)return;
   const now=performance.now();
   if(beat==='outro'){
    const u=outroMS?clamp((now-at)/outroMS):1;signal(u);foregroundAt(u);
    if(u>=1){signalsDone=true;if(!gateWaitingAt)gateWaitingAt=now;watchHeroGate();}
    if(gateWaitingAt&&now-gateWaitingAt>4300)fail('native-hero-match-unavailable');
    if(readyAt&&now-readyAt>3600)fail('media-not-ready');
   }
   if(shown&&!goingBack){
    if(!v.requestVideoFrameCallback&&!v.paused)presented(v.currentTime);
    paintCopy();
    if(['pickup','focus','approach','backlight'].includes(beat)&&now-lastPictureAt>1800)fail('native-video-stalled-or-paused');
   }
   if(beat!=='hero'&&beat!=='exit')schedule();
  };
  function schedule(){if(!raf&&!disposed)raf=requestAnimationFrame(tick);}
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
  const measure=()=>{width=stage.clientWidth;height=stage.clientHeight;top=root.getBoundingClientRect().top+scrollY;root.style.height=`${height+2}px`;picture(frame);};
  const visibility=()=>{if(document.hidden)v.pause();else if(shown&&endpointHold===null&&['pickup','focus','approach','backlight'].includes(beat)&&!goingBack)play();schedule();};
  const explicitNext=()=>{if(beat==='question')beginLight();else if(beat==='evidence')reverse(LOOP_A_LAST_FRAME);};
  v.defaultMuted=true;v.muted=true;v.playbackRate=1;v.loop=false;
  el.dataset.sourceIdentity=v.src;measure();picture(0);el.style.opacity='0.001';syncControls();requestPicture();
  v.addEventListener('seeked',seeked);v.addEventListener('loadeddata',loaded);v.addEventListener('error',error);
  const ended=()=>presented(LOOP_LAST_FRAME/60);v.addEventListener('ended',ended);
  stage.addEventListener('wheel',wheel,{passive:false});stage.addEventListener('touchstart',touchStart,{passive:true});
  stage.addEventListener('touchmove',touchMove,{passive:false});stage.addEventListener('touchend',touchEnd,{passive:true});stage.addEventListener('touchcancel',touchEnd,{passive:true});
  window.addEventListener('wheel',noteWheel,{passive:true});window.addEventListener('touchstart',noteTouchStart,{passive:true});window.addEventListener('touchmove',noteTouchMove,{passive:true});window.addEventListener('touchend',touchEnd,{passive:true});window.addEventListener('touchcancel',touchEnd,{passive:true});window.addEventListener('keydown',key);window.addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',visibility);
  next.current?.addEventListener('click',explicitNext);
  const resize=new ResizeObserver(measure);resize.observe(stage);
  return()=>{
   disposed=true;bypass.current=()=>{};stopHeroGate();v.pause();cancelAnimationFrame(raf);cancelAnimationFrame(reverseRaf);v.cancelVideoFrameCallback?.(rvfc);resize.disconnect();
   v.removeEventListener('seeked',seeked);v.removeEventListener('loadeddata',loaded);v.removeEventListener('error',error);v.removeEventListener('ended',ended);
   stage.removeEventListener('wheel',wheel);stage.removeEventListener('touchstart',touchStart);stage.removeEventListener('touchmove',touchMove);stage.removeEventListener('touchend',touchEnd);stage.removeEventListener('touchcancel',touchEnd);
   window.removeEventListener('wheel',noteWheel);window.removeEventListener('touchstart',noteTouchStart);window.removeEventListener('touchmove',noteTouchMove);window.removeEventListener('touchend',touchEnd);window.removeEventListener('touchcancel',touchEnd);window.removeEventListener('keydown',key);window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',visibility);
   next.current?.removeEventListener('click',explicitNext);root.style.height=oldHeight;stage.style.setProperty('--run-foreground',oldForeground);foregroundOriginal.forEach(({node,opacity,priority,transition,transitionPriority,inert,aria})=>{if(opacity)node.style.setProperty('opacity',opacity,priority);else node.style.removeProperty('opacity');if(transition)node.style.setProperty('transition',transition,transitionPriority);else node.style.removeProperty('transition');node.inert=inert;if(aria===null)node.removeAttribute('aria-hidden');else node.setAttribute('aria-hidden',aria);});signal(null);if(masthead){if(mastheadStyle)masthead.style.setProperty('opacity',mastheadStyle,mastheadPriority);else masthead.style.removeProperty('opacity');if(mastheadTransition)masthead.style.setProperty('transition',mastheadTransition,mastheadTransitionPriority);else masthead.style.removeProperty('transition');masthead.inert=mastheadInert;masthead.toggleAttribute('data-runner-hidden',mastheadHidden);}
  };
 },[locale,onBypass]);
 return <><div ref={layer} className="runner-arc selected-runner-arc" data-selected-runner-a="true" data-arc-mode="trigger" data-arc-beat="hero" data-arc-cut="original">
  <video ref={video} data-selected-runner-video src={selected.src} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
  <div className="selected-reading-ink" data-selected-reading-shade aria-hidden="true"/>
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
