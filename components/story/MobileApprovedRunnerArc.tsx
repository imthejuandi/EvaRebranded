'use client';

import {useEffect,useRef} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {HERO_ENTRANCE_RATE} from '@/lib/story-scroll-timing';
import {signalStart} from '@/lib/runner-signals';
import {signalTravelMs} from './runner-signal-clock';
import {mobileApprovedPose,mobileEntryRegistration} from './mobile-approved-framing';
import media from './mobile-approved-source.json';
import './mobile-approved-runner.css';

type Beat='hero'|'outro'|'entry'|'approach'|'question'|'backlight'|'evidence'|'reverse'|'return'|'exit';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const ease5=(n:number)=>{const t=clamp(n);return t*t*t*(10+t*(-15+6*t));};
type Registration={scale:number;x:number;y:number};
const identity:Registration={scale:1,x:0,y:0};

/** Phone-only controller. The approved file owns its complete authored move.
 * Its source plane never animates, stretches or receives another optical zoom. */
export function MobileApprovedRunnerArc({onBypass}:{onBypass?:(jump:boolean)=>void}){
 const {locale}=useSiteLanguage(),copy=reportUnderstanding[locale];
 const layer=useRef<HTMLDivElement>(null),plane=useRef<HTMLDivElement>(null);
 const forward=useRef<HTMLVideoElement>(null),backward=useRef<HTMLVideoElement>(null);
 const light=useRef<HTMLImageElement>(null),question=useRef<HTMLHeadingElement>(null),evidence=useRef<HTMLDivElement>(null);
 const controls=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null),skip=useRef<()=>void>(()=>{});
 useEffect(()=>{
  const el=layer.current,p=plane.current,v=forward.current,r=backward.current,img=light.current,q=question.current,e=evidence.current;
  const stage=el?.closest<HTMLElement>('.stage'),root=stage?.closest<HTMLElement>('.opening-runner');
  if(!el||!p||!v||!r||!img||!q||!e||!stage||!root)return;
  let beat:Beat='hero',disposed=false,failed=false,shown=false,raf=0,vfc=0,rfc=0,hfc=0;
  let w=stage.clientWidth,h=stage.clientHeight,top=root.getBoundingClientRect().top+scrollY;
  let at=0,outroMS=0,readAt=0,lightAt=0,lightFrom=0,lightTo=0,lightMix=0;
  let vReady=false,rReady=false,imgReady=false,frame=0,lastForward=-1,lastReverse=-1,lastPictureAt=0;
  let holdPending=false,outgoing:HTMLVideoElement|null=null,heroVideo:HTMLVideoElement|null=null;
  let gate:97|195|292=97,gateAbs:number|null=null,lastH:number|null=null,hCycle=0,entryAt=0,entryDeadline=0;
  let registration:Registration={...identity},entryFrom:Registration={...identity},entryTo:Registration={...identity},returnFrom:Registration={...identity};
  let wheelAt=0,wheelBegan=0,wheelSum=0,lastY=scrollY,internalScroll=false,topHold=0,lastNativeAt=-Infinity,lastNativeDirection=0,lastNativeWheelAt=-Infinity;
  let nativeTouchY:number|null=null,touch:{y:number;startY:number;began:number;target:EventTarget|null}|null=null;
  const oldHeight=root.style.height;
  const foreground=[...stage.querySelectorAll<HTMLElement>('.runner-headline,.hero-kit-slot,.chapter-nav,.stage-note')];
  const masthead=root.parentElement?.querySelector<HTMLElement>(':scope > .masthead');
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
   const pose=mobileApprovedPose(w,h);
   p.style.width='1080px';p.style.height='1920px';
   p.style.transform='translate3d('+pose.x+'px,'+pose.y+'px,0) scale('+pose.scale+')';
   el.dataset.cameraPose=JSON.stringify(pose);
   root.style.height=(h+2)+'px';
  };
  const setReading=(qa:number,ea:number)=>{
   el.style.setProperty('--mobile-q',String(qa));el.style.setProperty('--mobile-e',String(ea));
   el.dataset.readingShade=String(Math.max(qa,ea));
   q.inert=qa<.99;q.setAttribute('aria-hidden',String(qa<.99));
   e.inert=ea<.99;e.setAttribute('aria-hidden',String(ea<.99));
  };
  const setLight=(mix:number)=>{
   lightMix=clamp(mix);img.style.opacity=String(lightMix);el.dataset.lightProgress=String(lightMix);
   if(beat==='question')setReading(ease((performance.now()-readAt)/350),0);
   else if(beat==='evidence'||beat==='exit')setReading(0,1);
   else if(beat==='backlight')setReading(1-ease(lightMix/.38),ease((lightMix-.2)/.8));
   else setReading(0,0);
  };
  const sync=()=>{
   if(!next.current||!controls.current)return;
   next.current.disabled=!(beat==='question'||beat==='evidence');
   next.current.dataset.ready=String(!next.current.disabled);
   next.current.textContent=locale==='es'?(beat==='evidence'?'Volver a la pregunta':'Ver datos'):(beat==='evidence'?'Back to the question':'See the data');
   controls.current.dataset.active=String(beat!=='hero'&&beat!=='exit');
  };
  const reveal=(active:boolean,liveHero=false)=>{
   shown=active;el.style.opacity=active?'1':'0.001';el.dataset.arcCut=active?'live':'original';
   el.dataset.ownerLiveHandoff=active&&liveHero?'true':'false';announce();
  };
  const stopH=()=>{if(hfc)heroVideo?.cancelVideoFrameCallback?.(hfc);hfc=0;heroVideo=null;};
  const play=(video:HTMLVideoElement)=>{video.defaultPlaybackRate=1;video.playbackRate=1;lastPictureAt=performance.now();void video.play().catch(()=>fail('playback-blocked'));};
  const prepare=()=>{
   vReady=false;rReady=false;
   try{v.currentTime=.25/24;r.currentTime=.25/24;}catch{/* decoder events or timeout own failure recovery */}
  };
  const reset=(systemTop=false)=>{
   stopH();v.pause();r.pause();holdPending=false;delete el.dataset.pendingHold;outgoing=null;gateAbs=null;lastH=null;hCycle=0;
   if(systemTop)topHold=performance.now()+1500;
   setBeat('hero');v.style.opacity='1';r.style.opacity='0';v.style.filter='none';frame=0;
   setLight(0);setReading(0,0);foregroundAt(0);signal(null);reveal(false);restoreRegistration();sync();
   root.style.height=(h+2)+'px';prepare();
  };
  const fail=(reason:string,jump=true)=>{
   if(disposed||failed)return;failed=true;holdPending=false;delete el.dataset.pendingHold;touch=null;nativeTouchY=null;topHold=0;
   stopH();v.pause();r.pause();el.dataset.failure=reason;setBeat('exit');setReading(0,0);reveal(false);
   foregroundAt(0);signal(null);restoreRegistration();root.style.height=h+'px';sync();onBypass?.(jump);
  };
  skip.current=()=>fail('explicit-skip');
  const picture=(f:number,mode:'forward'|'reverse')=>{
   frame=f;el.dataset.mediaFrame=String(f);el.dataset.playbackMode=mode;
   el.dataset.sourceIdentity=mode==='reverse'?(r.currentSrc||r.src):(v.currentSrc||v.src);
   const sigma=mode==='forward'&&beat==='approach'?8*(1-ease5(f/12)):0;
   v.style.filter=sigma>0?'blur('+sigma+'px)':'none';el.dataset.sourceDefocus=String(sigma);
  };
  const questionAuthority=()=>{
   holdPending=false;delete el.dataset.pendingHold;setBeat('question');readAt=performance.now();v.pause();v.style.filter='none';
   v.style.opacity='1';r.style.opacity='0';setLight(0);setReading(0,0);sync();schedule();
  };
  const finishReturn=()=>{
   setBeat('hero');reveal(false);foregroundAt(0);signal(null);restoreRegistration();sync();
   v.pause();r.pause();prepare();outgoing=null;
  };
  const returnToHero=()=>{
   r.pause();setBeat('return');at=performance.now();returnFrom={...registration};setReading(0,0);
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
   if(!hv){reset();return;}
   outgoing=hv;el.dataset.ownerLiveHandoff='true';announce();
   play(hv);
   // Native forward motion continues under the reverse-to-opening focus bridge.
   if(vReady){v.style.opacity='1';r.style.opacity='0';play(v);}
   schedule();
  };
  const beginReverse=()=>{
   if(beat!=='question')return;
   if(!rReady||r.seeking||r.readyState<2){fail('reverse-not-ready',false);return;}
   v.pause();setBeat('reverse');setReading(0,0);setLight(0);r.style.opacity='1';v.style.opacity='0';
   holdPending=false;vReady=false;try{v.currentTime=.25/24;}catch{}
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');if(hv){hv.pause();try{hv.currentTime=(gate+.25)/60;}catch{}}
   play(r);sync();schedule();
  };
  const beginLight=(to:number)=>{
   if(to===1&&beat!=='question'||to===0&&beat!=='evidence')return;
   if(!imgReady){fail('backlight-unavailable');return;}
   v.pause();r.pause();lightFrom=lightMix;lightTo=to;lightAt=performance.now();setBeat('backlight');sync();schedule();
  };
  const release=()=>{
   if(beat!=='evidence')return;setBeat('exit');el.dataset.arcScrollReleased='true';
   root.style.height=(h+2)+'px';sync();
  };
  const chooseGate=(absolute:number)=>{
   const future=absolute+24;
   gateAbs=Math.min(...[97,195,292].map(g=>g+Math.ceil((future-g)/300)*300));
   gate=(((gateAbs%300)+300)%300) as 97|195|292;
   entryFrom={...registration};entryTo=mobileEntryRegistration(w,h,gate);entryAt=performance.now();
   el.dataset.entryGate=String(gate);
  };
  const startApproach=(nativeH:number)=>{
   if(!vReady||v.seeking||v.readyState<2||v.currentTime>=1/24)return;
   outgoing=heroVideo;stopH();setBeat('approach');at=performance.now();
   el.dataset.entryHeroNativeFrame=String(nativeH);el.dataset.entrySourceFrame='0';
   v.style.opacity='1';r.style.opacity='0';picture(0,'forward');setReading(0,0);
   reveal(true,true);el.style.opacity='0';setLight(0);play(v);sync();schedule();
  };
  const watchH=()=>{
   const hv=stage.querySelector<HTMLVideoElement>('[data-tracked-runner] video');
   if(!hv||!hv.requestVideoFrameCallback||disposed||failed||beat!=='entry')return;
   if(heroVideo!==hv){stopH();heroVideo=hv;}
   if(hfc)return;
   hfc=hv.requestVideoFrameCallback((_,m)=>{
    hfc=0;if(disposed||failed||beat!=='entry'||heroVideo!==hv)return;
    const n=((Math.round(m.mediaTime*60)%300)+300)%300;
    if(lastH!==null&&lastH-n>150)hCycle++;
    lastH=n;const absolute=n+hCycle*300;
    el.dataset.heroNativeFrame=String(n);
    if(gateAbs===null)chooseGate(absolute);
    if(gateAbs!==null&&absolute===gateAbs&&performance.now()-entryAt>=350&&!hv.paused)startApproach(n);
    else if(gateAbs!==null&&absolute>gateAbs)chooseGate(absolute);
    if(beat==='entry')watchH();
   });
  };
  const beginOutro=()=>{
   if(beat!=='hero'||failed)return;
   top=root.getBoundingClientRect().top+scrollY;internalScroll=true;window.scrollTo({top:top+2,behavior:'instant'});lastY=scrollY;internalScroll=false;
   const tr=tracked(),start=Math.min(Number(tr?.dataset.signalReveal)||0,Number(tr?.dataset.signalEnd)||0);
   outroMS=signalTravelMs(start,signalStart.head/24,HERO_ENTRANCE_RATE);
   at=performance.now();gateAbs=null;lastH=null;hCycle=0;setBeat('outro');sync();schedule();
  };
  const forwardFrame=(time:number)=>{
   if(disposed||failed)return;
   const f=Math.max(0,Math.min(173,Math.round(time*24)));
   if(f===0&&!v.seeking)vReady=true;
   if(f!==lastForward){lastPictureAt=performance.now();lastForward=f;}
   if(beat==='return'){picture(f,'forward');return;}
   if(beat!=='approach')return;
   picture(f,'forward');
   if(outgoing){
    const alpha=clamp(f/8);el.style.opacity=String(alpha);el.dataset.entryOpacity=String(alpha);
    if(alpha>=1){const old=outgoing;outgoing=null;el.dataset.ownerLiveHandoff='false';announce();old.pause();}
   }
   if(f>=150){
    v.pause();
    if(f===150)questionAuthority();
    else if(!holdPending){holdPending=true;el.dataset.pendingHold='150';try{v.currentTime=150.25/24;}catch{fail('question-hold-unavailable');}}
   }
  };
  const reverseFrame=(time:number)=>{
   if(disposed||failed)return;
   const f=Math.max(0,Math.min(150,Math.round(time*24)));
   if(f===0&&!r.seeking)rReady=true;
   if(f!==lastReverse){lastPictureAt=performance.now();lastReverse=f;}
   if(beat!=='reverse')return;
   el.dataset.reverseTransportFrame=String(f);picture(150-f,'reverse');
   if(f>=150){r.pause();returnToHero();}
  };
  const requestForward=()=>{if(!disposed&&v.requestVideoFrameCallback)vfc=v.requestVideoFrameCallback((_,m)=>{forwardFrame(m.mediaTime);requestForward();});};
  const requestReverse=()=>{if(!disposed&&r.requestVideoFrameCallback)rfc=r.requestVideoFrameCallback((_,m)=>{reverseFrame(m.mediaTime);requestReverse();});};
  const loadedForward=()=>{if(v.currentTime<1/24&&!v.seeking)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!disposed&&v.currentTime<1/24&&!v.seeking)vReady=true;}));};
  const loadedReverse=()=>{if(r.currentTime<1/24&&!r.seeking)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!disposed&&r.currentTime<1/24&&!r.seeking)rReady=true;}));};
  const seekedForward=()=>{loadedForward();};
  const seekedReverse=()=>{loadedReverse();};
  const onImage=()=>{void img.decode().then(()=>{imgReady=true;}).catch(()=>{imgReady=false;});};
  const update=()=>{
   raf=0;if(disposed||failed||document.hidden)return;const now=performance.now();
   if(beat==='outro'){
    const u=outroMS?clamp((now-at)/outroMS):1;signal(u);foregroundAt(u);
    if(u>=1){setBeat('entry');entryDeadline=now+6500;watchH();}
   }
   if(beat==='entry'){
    const u=clamp((now-entryAt)/350);
    register({scale:entryFrom.scale+(entryTo.scale-entryFrom.scale)*ease5(u),x:entryFrom.x+(entryTo.x-entryFrom.x)*ease5(u),y:entryFrom.y+(entryTo.y-entryFrom.y)*ease5(u)});
    if(now>entryDeadline)fail('entry-native-match-timeout');
   }
   if(beat==='question')setReading(ease((now-readAt)/350),0);
   if(beat==='backlight'){
    const u=clamp((now-lightAt)/1200);setLight(lightFrom+(lightTo-lightFrom)*ease5(u));
    if(u>=1){if(lightTo===1){setBeat('evidence');readAt=now;setReading(0,1);}else{setBeat('question');readAt=now-350;setReading(1,0);}sync();}
   }
   if(beat==='return'){
    const u=clamp((now-at)/350);el.style.opacity=String(1-ease(u));foregroundAt(1-u);
    register({scale:returnFrom.scale+(1-returnFrom.scale)*ease5(u),x:returnFrom.x*(1-ease5(u)),y:returnFrom.y*(1-ease5(u))});
    if(u>=1)finishReturn();
   }
   if((beat==='approach'||beat==='reverse')&&now-lastPictureAt>1800)fail('native-decoder-stalled');
   if(!v.requestVideoFrameCallback&&beat==='approach')fail('native-frame-callback-unavailable');
   if(beat!=='hero'&&beat!=='exit'&&!(beat==='question'&&now-readAt>400)&&beat!=='evidence')schedule();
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
   if(now<topHold){if(now-lastNativeWheelAt>180)topHold=0;else{ev.preventDefault();return;}}
   if(now-wheelAt>180||Math.sign(ev.deltaY)!==Math.sign(wheelSum)){wheelBegan=now;wheelSum=0;}
   wheelAt=now;wheelSum+=ev.deltaY;if(Math.abs(wheelSum)>=8&&intent(wheelSum,wheelBegan))ev.preventDefault();
  };
  const touchStart=(ev:TouchEvent)=>{
   if(ev.touches.length!==1||isControl(ev.target)){touch=null;return;}
   lastNativeAt=performance.now();lastNativeDirection=0;topHold=0;touch={y:ev.touches[0].clientY,startY:ev.touches[0].clientY,began:performance.now(),target:ev.target};
  };
  const touchMove=(ev:TouchEvent)=>{
   if(!touch||ev.touches.length!==1)return;
   lastNativeAt=performance.now();const y=ev.touches[0].clientY,delta=touch.y-y,total=touch.startY-y;touch.y=y;lastNativeDirection=Math.sign(delta);
   if(Math.abs(total)<8||panelCanScroll(touch.target,delta))return;
   if(intent(delta,touch.began))ev.preventDefault();
  };
  const touchEnd=()=>{touch=null;nativeTouchY=null;};
  const key=(ev:KeyboardEvent)=>{
   if(failed||isControl(ev.target)||ev.altKey||ev.ctrlKey||ev.metaKey)return;
   topHold=0;
   if(ev.key==='Home'){reset(true);return;}
   const delta=['ArrowDown','PageDown',' '].includes(ev.key)?1:['ArrowUp','PageUp'].includes(ev.key)?-1:0;
   if(delta){lastNativeAt=performance.now();lastNativeDirection=delta;if(intent(delta,ev.timeStamp))ev.preventDefault();}
  };
  const scroll=()=>{
   if(failed)return;const y=scrollY,now=performance.now(),recentReverse=lastNativeDirection<0&&now-lastNativeAt<250;
   if(now<topHold&&y>top+.5&&y<top+h*.5){window.scrollTo({top,behavior:'instant'});lastY=top;return;}
   // A swipe beginning on a citation retains native link behaviour. Its
   // document scroll must still release cinematic ownership and top cleanup.
   if(!internalScroll&&beat==='evidence'&&y>top+3)release();
   if(!internalScroll&&beat!=='hero'&&lastY>top+1.5&&y<=top+1.5&&!recentReverse)reset(true);
   else if(!internalScroll&&beat==='exit'&&lastY-y>h*.1&&y<=top+32&&!recentReverse){reset(true);window.scrollTo({top,behavior:'instant'});}
   else if(beat==='hero'&&y>top+1&&y<top+h*.5)beginOutro();
   else if(beat==='exit'&&y<=top+2&&y<lastY){setBeat('evidence');sync();}
   lastY=y;
  };
  const noteWheel=(ev:WheelEvent)=>{lastNativeWheelAt=lastNativeAt=performance.now();lastNativeDirection=Math.sign(ev.deltaY);};
  const noteTouchStart=(ev:TouchEvent)=>{nativeTouchY=ev.touches.length===1?ev.touches[0].clientY:null;topHold=0;};
  const noteTouchMove=(ev:TouchEvent)=>{if(nativeTouchY!==null&&ev.touches.length===1){lastNativeAt=performance.now();lastNativeDirection=Math.sign(nativeTouchY-ev.touches[0].clientY);nativeTouchY=ev.touches[0].clientY;}else nativeTouchY=null;};
  const error=()=>fail('mobile-native-media-error',beat!=='hero');
  const visibility=()=>{if(document.hidden){v.pause();r.pause();}else{if(beat==='approach'&&!holdPending)play(v);if(beat==='reverse')play(r);schedule();}};
  const explicitNext=()=>{if(beat==='question')beginLight(1);else if(beat==='evidence')beginLight(0);};
  v.defaultMuted=r.defaultMuted=true;v.muted=r.muted=true;v.playbackRate=r.playbackRate=1;v.loop=r.loop=false;
  measure();el.style.opacity='0.001';setLight(0);sync();requestForward();requestReverse();onImage();
  v.addEventListener('loadeddata',loadedForward);v.addEventListener('seeked',seekedForward);v.addEventListener('error',error);
  r.addEventListener('loadeddata',loadedReverse);r.addEventListener('seeked',seekedReverse);r.addEventListener('error',error);
  const endedForward=()=>forwardFrame(173/24),endedReverse=()=>reverseFrame(150/24);
  v.addEventListener('ended',endedForward);r.addEventListener('ended',endedReverse);img.addEventListener('load',onImage);
  stage.addEventListener('wheel',wheel,{passive:false});stage.addEventListener('touchstart',touchStart,{passive:true});stage.addEventListener('touchmove',touchMove,{passive:false});stage.addEventListener('touchend',touchEnd,{passive:true});stage.addEventListener('touchcancel',touchEnd,{passive:true});
  window.addEventListener('wheel',noteWheel,{passive:true});window.addEventListener('touchstart',noteTouchStart,{passive:true});window.addEventListener('touchmove',noteTouchMove,{passive:true});window.addEventListener('touchend',touchEnd,{passive:true});window.addEventListener('touchcancel',touchEnd,{passive:true});window.addEventListener('keydown',key);window.addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',visibility);
  next.current?.addEventListener('click',explicitNext);const resize=new ResizeObserver(measure);resize.observe(stage);
  return()=>{
   disposed=true;skip.current=()=>{};stopH();cancelAnimationFrame(raf);v.cancelVideoFrameCallback?.(vfc);r.cancelVideoFrameCallback?.(rfc);v.pause();r.pause();resize.disconnect();
   v.removeEventListener('loadeddata',loadedForward);v.removeEventListener('seeked',seekedForward);v.removeEventListener('error',error);v.removeEventListener('ended',endedForward);
   r.removeEventListener('loadeddata',loadedReverse);r.removeEventListener('seeked',seekedReverse);r.removeEventListener('error',error);r.removeEventListener('ended',endedReverse);img.removeEventListener('load',onImage);
   stage.removeEventListener('wheel',wheel);stage.removeEventListener('touchstart',touchStart);stage.removeEventListener('touchmove',touchMove);stage.removeEventListener('touchend',touchEnd);stage.removeEventListener('touchcancel',touchEnd);
   window.removeEventListener('wheel',noteWheel);window.removeEventListener('touchstart',noteTouchStart);window.removeEventListener('touchmove',noteTouchMove);window.removeEventListener('touchend',touchEnd);window.removeEventListener('touchcancel',touchEnd);window.removeEventListener('keydown',key);window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',visibility);next.current?.removeEventListener('click',explicitNext);
   root.style.height=oldHeight;restoreRegistration();signal(null);
   for(const prior of chrome){const n=prior.node;if(prior.opacity)n.style.setProperty('opacity',prior.opacity,prior.priority);else n.style.removeProperty('opacity');if(prior.transition)n.style.setProperty('transition',prior.transition,prior.transitionPriority);else n.style.removeProperty('transition');n.inert=prior.inert;if(prior.aria===null)n.removeAttribute('aria-hidden');else n.setAttribute('aria-hidden',prior.aria);n.toggleAttribute('data-runner-hidden',prior.hidden);}
  };
 },[locale,onBypass]);
 return <><div ref={layer} className="runner-arc mobile-approved-runner-arc" data-mobile-runner="true" data-arc-mode="trigger" data-arc-beat="hero" data-arc-cut="original" data-light-origin-frame="150" data-backlight-source={media.backlight}>
  <div ref={plane} className="mobile-runner-plane">
   <video ref={forward} data-mobile-runner-video src={media.forward} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
   <video ref={backward} data-mobile-runner-reverse src={media.reverse} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true"/>
   <img ref={light} data-mobile-backlight src={media.backlight} width="1080" height="1920" alt="" loading="eager" decoding="async"/>
  </div>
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
  <button ref={next} data-mobile-runner-action="next" type="button" disabled>{locale==='es'?'Ver datos':'See the data'}</button>
  <a data-mobile-runner-action="skip" href="#runner-motion-static" onClick={ev=>{ev.preventDefault();skip.current();}}>{locale==='es'?'Saltar animación':'Skip animation'}</a>
 </div></>;
}
