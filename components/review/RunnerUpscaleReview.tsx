'use client';

import {useCallback,useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {runnerCameraTravel,runnerSceneEndpoint} from '@/components/story/runner-camera';
import {RUNNER_REFERENCE_PORTRAIT} from '@/components/story/runner-scene-review';
import {useRunnerVideoSource} from '@/components/story/use-runner-video-source';
import './runner-upscale-review.css';

const BASE='/art/runner-scroll/original-fullbody-upscale-20261207/';
const SOURCE={width:834,height:1112,fps:24,start:15/24,stop:117/24};
const MOVE=4.25;
// One provisional similarity between the historical full-body frame and the
// existing B02 source plane. It does not warp body proportions or face geometry.
// The isolated review deliberately keeps this handoff unaccepted pending pixels.
const TO_B={scale:3.77907,x:-1143.60,y:-217.67};
type Phase='ready'|'playing'|'paused'|'held'|'question'|'backlight'|'evidence'|'error';
type Mode='earlier'|'zoom';
type Layout={width:number;height:number;questionTop:number;evidenceTop:number};
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const waitFor=(video:HTMLVideoElement,event:'loadedmetadata'|'seeked',test:()=>boolean)=>new Promise<void>((resolve,reject)=>{
  if(test()){resolve();return;}
  let timer=0;
  const clean=()=>{clearTimeout(timer);video.removeEventListener(event,done);video.removeEventListener('error',fail);};
  const done=()=>{clean();resolve();},fail=()=>{clean();reject(new Error('Media unavailable'));};
  video.addEventListener(event,done,{once:true});video.addEventListener('error',fail,{once:true});
  timer=window.setTimeout(fail,3500);
});

export default function RunnerUpscaleReview(){
  const {locale}=useSiteLanguage(),es=locale==='es',copy=reportUnderstanding[locale];
  const root=useRef<HTMLElement>(null),surface=useRef<HTMLDivElement>(null),film=useRef<HTMLVideoElement>(null);
  const question=useRef<HTMLDivElement>(null),evidence=useRef<HTMLDivElement>(null),progress=useRef<HTMLProgressElement>(null),actions=useRef<HTMLDivElement>(null);
  const [mode,setMode]=useState<Mode>('zoom'),[phase,setPhase]=useState<Phase>('ready');
  const [smallSource,setSmallSource]=useState(false),[reduced,setReduced]=useState(false),[message,setMessage]=useState('');
  const modeRef=useRef<Mode>('zoom'),phaseRef=useRef<Phase>('ready'),elapsed=useRef(0),intent=useRef(false),serial=useRef(0);
  const focusFrame=useRef(0);
  const transition=useRef(0),afterHold=useRef(0),layout=useRef<Layout>({width:393,height:844,questionTop:690,evidenceTop:430});
  const src=BASE+(mode==='earlier'||smallSource?'fullbody-original.mp4':'fullbody-review.mp4');
  // Sites can answer a byte-range request with 200/full content. Resolve the
  // complete short film to a seekable Blob before choosing its first frame.
  const playableSrc=useRunnerVideoSource(src,true);
  const changePhase=useCallback((value:Phase)=>{phaseRef.current=value;if(root.current)root.current.dataset.reviewPhase=value;setPhase(value);},[]);
  const focusControl=useCallback((name:string)=>{
    cancelAnimationFrame(focusFrame.current);
    focusFrame.current=requestAnimationFrame(()=>actions.current?.querySelector<HTMLButtonElement>(`[data-review-action="${name}"]`)?.focus({preventScroll:true}));
  },[]);

  const paint=useCallback((seconds:number)=>{
    const host=root.current,plane=surface.current;if(!host||!plane)return;
    const l=layout.current,mobile=l.width<=720;
    const endpoint=runnerSceneEndpoint({width:l.width,height:l.height,mobile,artTop:l.height<=660?52:64,
      artBottom:mobile?Math.min(l.questionTop,l.evidenceTop)-(l.height<=660?40:52):l.height-32,copyLeft:l.width*.517,scenePosition:'centered'});
    const fit=Math.min((l.width-24)/SOURCE.width,(l.height-100)/SOURCE.height);
    const sx=(l.width-SOURCE.width*fit)/2,sy=Math.max(66,(l.height-SOURCE.height*fit)/2);
    const endScale=endpoint.scale*TO_B.scale,endX=endpoint.x+endpoint.scale*TO_B.x,endY=endpoint.y+endpoint.scale*TO_B.y;
    const u=modeRef.current==='zoom'?runnerCameraTravel(seconds):0;
    const scale=Math.exp(Math.log(fit)+(Math.log(endScale)-Math.log(fit))*u);
    const travel=endScale===fit?u:clamp((scale-fit)/(endScale-fit));
    const ax=430,ay=180;
    const centerX=sx+fit*ax+(endX+endScale*ax-sx-fit*ax)*travel;
    const centerY=sy+fit*ay+(endY+endScale*ay-sy-fit*ay)*travel;
    const x=centerX-scale*ax,y=centerY-scale*ay;
    plane.style.transform=`matrix(${scale},0,0,${scale},${x},${y})`;
    host.style.setProperty('--review-b-width',`${1920*endpoint.scale}px`);
    host.style.setProperty('--review-b-height',`${1080*endpoint.scale}px`);
    host.style.setProperty('--review-b-x',`${endpoint.x}px`);host.style.setProperty('--review-b-y',`${endpoint.y}px`);
    // Independent fields reveal on the same opacity clocks as their words.
    // E's higher field must not jump upward during the wordless light change.
    host.style.setProperty('--review-ink-start',`${Math.max(0,l.questionTop-62)}px`);
    host.style.setProperty('--review-ink-end',`${Math.max(0,l.questionTop-12)}px`);
    host.style.setProperty('--review-evidence-ink-start',`${Math.max(0,l.evidenceTop-62)}px`);
    host.style.setProperty('--review-evidence-ink-end',`${Math.max(0,l.evidenceTop-12)}px`);
    host.dataset.time=seconds.toFixed(4);host.dataset.frame=String(Math.round(clamp(seconds/MOVE)*255));
    host.dataset.camera=plane.style.transform;host.dataset.sourceFrame=String(Math.round((film.current?.currentTime??0)*SOURCE.fps));
    if(progress.current)progress.current.value=modeRef.current==='zoom'?clamp(seconds/MOVE):clamp((film.current?.currentTime??0)/(film.current?.duration||5));
  },[]);
  const hold=useCallback(()=>{
    intent.current=false;film.current?.pause();elapsed.current=MOVE;paint(MOVE);changePhase('held');
    // Words arriving automatically do not move keyboard focus or page scroll.
    cancelAnimationFrame(afterHold.current);afterHold.current=requestAnimationFrame(()=>changePhase('question'));
  },[paint,changePhase]);
  const fail=useCallback(()=>{
    intent.current=false;film.current?.pause();
    setMessage(es?'El vídeo no se ha podido cargar. Puedes ver la escena final o volver a la página.':'The video could not load. You can view the final scene or return to the site.');changePhase('error');
  },[es,changePhase]);
  const mediaError=useCallback(()=>{
    if(modeRef.current==='zoom'&&!smallSource){
      serial.current++;intent.current=false;setSmallSource(true);
      setMessage(es?'Cargando la versión de menor tamaño.':'Loading the smaller source.');changePhase('ready');
    }else fail();
  },[smallSource,es,changePhase,fail]);
  // A fast 404 can arrive before hydration attaches the React error handler.
  useEffect(()=>{if(film.current?.error)mediaError();},[src,playableSrc,mediaError]);
  const start=useCallback(async(restart=false)=>{
    const video=film.current;if(!video)return;
    root.current?.scrollIntoView({block:'start',behavior:'instant'});
    const token=++serial.current;clearTimeout(transition.current);cancelAnimationFrame(afterHold.current);
    intent.current=true;setMessage('');
    // Clear the reading before seeking the explicit replay to its wide shot.
    if(restart)changePhase('ready');
    try{
      await waitFor(video,'loadedmetadata',()=>video.readyState>=1);
      if(token!==serial.current)return;
      if(restart||['ready','held','question','backlight','evidence','error'].includes(phaseRef.current)){
        const target=modeRef.current==='zoom'?SOURCE.start:0;
        video.currentTime=target;
        await waitFor(video,'seeked',()=>!video.seeking);
        if(token!==serial.current)return;
        if(Math.abs(video.currentTime-target)>.025)throw new Error('Opening frame unavailable');
        elapsed.current=0;paint(0);
      }
      video.defaultPlaybackRate=1;video.playbackRate=1;await video.play();
      if(token!==serial.current){video.pause();return;}
      changePhase('playing');
    }catch{if(token===serial.current)fail();}
  },[changePhase,fail,paint]);
  const pause=useCallback(()=>{intent.current=false;serial.current++;film.current?.pause();changePhase('paused');},[changePhase]);
  const showEvidence=useCallback(()=>{
    root.current?.scrollIntoView({block:'start',behavior:'instant'});
    setMessage('');
    serial.current++;intent.current=false;film.current?.pause();elapsed.current=MOVE;paint(MOVE);
    changePhase(reduced?'evidence':'backlight');clearTimeout(transition.current);
    if(!reduced)transition.current=window.setTimeout(()=>changePhase('evidence'),440);
    focusControl('back');
  },[changePhase,paint,reduced,focusControl]);
  const back=useCallback(()=>{root.current?.scrollIntoView({block:'start',behavior:'instant'});clearTimeout(transition.current);changePhase('question');paint(MOVE);focusControl('backlight');},[changePhase,paint,focusControl]);
  const choose=useCallback((next:Mode)=>{
    root.current?.scrollIntoView({block:'start',behavior:'instant'});
    serial.current++;intent.current=false;film.current?.pause();clearTimeout(transition.current);cancelAnimationFrame(afterHold.current);
    modeRef.current=next;setMode(next);setSmallSource(false);elapsed.current=0;setMessage('');changePhase('ready');paint(0);focusControl('play');
  },[changePhase,paint,focusControl]);
  useLayoutEffect(()=>{
    const host=root.current;if(!host)return;
    const measure=()=>{const box=host.getBoundingClientRect();layout.current={width:box.width,height:box.height,
      questionTop:question.current?.offsetTop??box.height*.82,evidenceTop:evidence.current?.offsetTop??box.height*.5};paint(elapsed.current);};
    measure();const observer=new ResizeObserver(measure);observer.observe(host);if(question.current)observer.observe(question.current);if(evidence.current)observer.observe(evidence.current);
    void document.fonts.ready.then(measure);return()=>observer.disconnect();
  },[paint,locale]);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');const update=()=>{setReduced(media.matches);if(media.matches){film.current?.pause();elapsed.current=MOVE;changePhase('evidence');paint(MOVE);}};
    update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);
  },[changePhase,paint]);
  useEffect(()=>{
    if(phase!=='playing')return;
    const video=film.current;if(!video)return;let raf=0,vfc=0,alive=true;
    const present=(_:number,metadata:VideoFrameCallbackMetadata)=>{
      if(!alive||phaseRef.current!=='playing')return;
      if(modeRef.current==='zoom'&&metadata.mediaTime>=SOURCE.stop-.001){hold();return;}
      if(typeof video.requestVideoFrameCallback==='function')vfc=video.requestVideoFrameCallback(present);
    };
    if(typeof video.requestVideoFrameCallback==='function')vfc=video.requestVideoFrameCallback(present);
    const tick=()=>{
      if(!alive||phaseRef.current!=='playing')return;
      elapsed.current=modeRef.current==='zoom'?clamp(video.currentTime-SOURCE.start,0,MOVE):0;paint(elapsed.current);
      if(modeRef.current==='zoom'&&typeof video.requestVideoFrameCallback!=='function'&&video.currentTime>=SOURCE.stop){hold();return;}
      raf=requestAnimationFrame(tick);
    };raf=requestAnimationFrame(tick);
    const stalled=window.setTimeout(()=>{if(alive&&phaseRef.current==='playing'&&(video.readyState<2||video.currentTime<=(modeRef.current==='zoom'?SOURCE.start:0)+.02))fail();},5000);
    return()=>{alive=false;clearTimeout(stalled);cancelAnimationFrame(raf);if(vfc)video.cancelVideoFrameCallback?.(vfc);};
  },[phase,paint,hold,fail]);
  useEffect(()=>{paint(elapsed.current);},[phase,paint]);
  useEffect(()=>()=>{serial.current++;clearTimeout(transition.current);cancelAnimationFrame(afterHold.current);cancelAnimationFrame(focusFrame.current);},[]);
  const keyboard=(event:KeyboardEvent<HTMLElement>)=>{
    if((event.target as HTMLElement).closest('input,textarea,select,[contenteditable="true"]'))return;
    if((event.key===' '||event.key==='Enter')&&event.target===event.currentTarget){event.preventDefault();if(phaseRef.current==='playing')pause();else void start(['question','evidence','held','error'].includes(phaseRef.current));}
    if(event.key==='ArrowRight'&&phaseRef.current==='question'){event.preventDefault();showEvidence();}
    if(event.key==='ArrowLeft'&&['backlight','evidence'].includes(phaseRef.current)){event.preventDefault();back();}
    if(event.key==='Escape'&&phaseRef.current==='playing'){event.preventDefault();pause();}
    else if(event.key==='Escape'&&['backlight','evidence'].includes(phaseRef.current)){event.preventDefault();back();}
  };
  const isReading=['question','backlight','evidence'].includes(phase),atEnd=['held','question','backlight','evidence','error'].includes(phase);
  return <main className="runner-upscale-study">
    <section ref={root} className="upscale-review-stage" data-review-phase={phase} data-review-mode={mode} data-reduced-motion={reduced} data-source-family="ce771-existing" tabIndex={0} onKeyDown={keyboard} aria-label={es?'Estudio del vídeo anterior con zoom':'Earlier footage zoom study'}>
      <div className="upscale-review-art" aria-hidden="true">
        <div ref={surface} className="upscale-review-plane">
          <video key={src} ref={film} data-runner-review-film data-runner-review-source={src} src={playableSrc} poster={BASE+'poster.jpg'} width={SOURCE.width} height={SOURCE.height} muted playsInline preload="auto" disablePictureInPicture disableRemotePlayback
            onLoadedData={()=>{const v=film.current;if(!v)return;if(phaseRef.current==='ready'){v.currentTime=modeRef.current==='zoom'?SOURCE.start:0;paint(0);}}}
            onError={mediaError}
            onEnded={()=>{if(modeRef.current==='zoom')hold();else changePhase('held');}}/>
        </div>
        <div className="upscale-review-backlight"><img src={RUNNER_REFERENCE_PORTRAIT} width="1920" height="1080" alt=""/></div>
        <div className="upscale-review-ink"/><div className="upscale-review-evidence-ink"/>
      </div>
      <header className="upscale-review-header" aria-hidden={isReading}>
        <a className="upscale-review-wordmark" href={'/'+locale} aria-label={es?'Volver a EVA':'Back to EVA'}>eva<sup>®</sup></a>
        <p>{es?'Estudio de movimiento':'Motion study'}</p>
        <a href={'/'+(es?'en':'es')+'/review/runner-upscale'} hrefLang={es?'en':'es'}>{es?'EN':'ES'}</a>
      </header>
      <div ref={question} className="upscale-review-question" aria-hidden={phase!=='question'&&phase!=='backlight'}>
        <h1>{copy.heading[0]} <em>{copy.heading[1]}</em></h1>
      </div>
      <div ref={evidence} className="upscale-review-evidence" aria-hidden={phase!=='evidence'}>
        <p className="upscale-review-kicker">{copy.heading[0]} {copy.heading[1]}</p>
        <h2>{copy.takeaway}</h2><p className="upscale-review-lead">{copy.lead}</p>
        <ul>{copy.statistics.map(stat=><li key={stat.value}><strong>{stat.value}</strong><span>{stat.text}<a href={stat.sourceHref}>{stat.sourceLabel}</a></span></li>)}</ul>
        <p className="upscale-review-source">{copy.sourceContext}</p>
      </div>
      <div ref={actions} className="upscale-review-actions">
        {phase==='playing'?<button data-review-action="pause" onClick={pause}>{es?'Pausar':'Pause'}</button>:<button data-review-action="play" onClick={()=>void start(atEnd)}>{atEnd?(es?'Repetir':'Replay'):(es?'Reproducir':'Play')}</button>}
        {isReading&&<button data-review-action={phase==='question'?'backlight':'back'} onClick={phase==='question'?showEvidence:back}>
          {phase==='question'?(es?'Ver contraluz':'See backlight'):(es?'Volver a la pregunta':'Back to the question')}
        </button>}
        {phase==='error'&&<button onClick={showEvidence}>{es?'Ver la escena final':'View final scene'}</button>}
      </div>
      <progress ref={progress} className="upscale-review-progress" max={1} value={0} aria-label={es?'Progreso del vídeo':'Video progress'}/>
      {message&&<p className="upscale-review-message" role="status">{message}</p>}
      <p className="sr-only" role="status">{isReading?(phase==='evidence'?copy.takeaway:copy.heading.join(' ')):''}</p>
    </section>
    <aside className="upscale-review-note">
      <div className="upscale-review-notebar">
        <div className="upscale-review-modes" role="group" aria-label={es?'Versión del estudio':'Study version'}>
          <button aria-pressed={mode==='earlier'} onClick={()=>choose('earlier')}>{es?'Vídeo anterior':'Earlier footage'}</button>
          <button aria-pressed={mode==='zoom'} onClick={()=>choose('zoom')}>{es?'Zoom con ampliación':'Upscaled zoom'}</button>
        </div>
        <a className="upscale-review-download" href="https://d2ol7oe51mr4n9.cloudfront.net/user_32T91RZ0OoECK8muroAblQ9W1VR/268119ad-1471-44a4-b336-96d07e724ccb.mp4" download>{es?'Descargar':'Download'}</a>
      </div>
      <p>{es?'Vídeo anterior, ampliado localmente. No se ha generado un cuerpo nuevo.':'Earlier footage, enlarged locally. No new body has been generated.'}</p>
      <p>{es?'Este es un estudio independiente: conserva el movimiento y las proporciones del vídeo de origen. La transición al contraluz sigue pendiente de revisión; la página principal no cambia.':'This isolated study preserves the source video’s motion and proportions. The backlight transition remains under review; the main landing page is unchanged.'}</p>
      <a href={'/'+locale}>{es?'Volver a la página principal':'Back to the landing page'}</a>
    </aside>
  </main>;
}
