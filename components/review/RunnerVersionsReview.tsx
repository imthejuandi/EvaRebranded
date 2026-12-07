'use client';

import {useEffect,useRef,useState,type RefObject} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import catalogue from './runner-versions-catalogue.json';
import './runner-versions-review.css';

type Locale='en'|'es';
type Text={en:string;es:string};
type Version={id:string;title:Text;date:string|null;source:string;status:'current'|'historical'|'rejected'|'pending';difference:Text;src:string|null;poster?:string;resolution?:string;fps?:number;reason?:string;category?:string;related?:{label:string;src:string}[]};
const versions=catalogue as Version[];
const labels={
  en:{archive:'Motion archive',title:'The runner, through the versions.',intro:'Compare the earlier zooms, lighting scenes and full-body studies. Choose any two below; the landing stays unchanged.',back:'Back to the site',compare:'Your comparison',a:'Version A',b:'Version B',play:'Play together',pause:'Pause both',replay:'Replay both',scrub:'Seek both videos',hint:'Shared controls use elapsed time. Different source lengths and frame rates are preserved; these are not frame-locked players.',all:'Every recovered version',choose:'Choose a version for A or B. Only the two selected films load.',source:'Source',date:'Date',open:'Open video',links:'Other files',unavailable:'Archive record only',error:'This file could not play here. Try opening the video directly or choose another version.',load:'Press play to load this film.',partial:'One video could not start. Use its own controls or open the file below.',playing:'Both videos requested to play.',paused:'Both videos paused.',empty:'Choose a playable version below.',count:'archive entries',status:{current:'Current landing source',historical:'Historical',rejected:'Rejected',pending:'Review pending'}},
  es:{archive:'Archivo de movimiento',title:'La evolución del runner.',intro:'Compara los zooms anteriores, las escenas de luz y los estudios de cuerpo completo. Elige dos versiones; la landing no cambia.',back:'Volver a la web',compare:'Tu comparación',a:'Versión A',b:'Versión B',play:'Reproducir a la vez',pause:'Pausar ambos',replay:'Reiniciar ambos',scrub:'Desplazar ambos vídeos',hint:'Los controles compartidos usan el tiempo transcurrido. Cada fuente conserva su duración y sus fotogramas; no están sincronizados fotograma a fotograma.',all:'Todas las versiones recuperadas',choose:'Elige una versión para A o B. Solo se cargan los dos vídeos seleccionados.',source:'Fuente',date:'Fecha',open:'Abrir vídeo',links:'Otros archivos',unavailable:'Solo registro de archivo',error:'Este archivo no se ha podido reproducir aquí. Ábrelo directamente o elige otra versión.',load:'Pulsa reproducir para cargar este vídeo.',partial:'Uno de los vídeos no pudo comenzar. Usa sus controles o abre el archivo.',playing:'Se ha solicitado reproducir ambos vídeos.',paused:'Ambos vídeos están en pausa.',empty:'Elige abajo una versión disponible.',count:'registros en el archivo',status:{current:'Fuente de la landing actual',historical:'Histórico',rejected:'Rechazado',pending:'Pendiente de revisión'}}
} as const;
const playable=versions.filter(v=>v.src);
const first=playable.find(v=>v.id==='latest-zoom')??playable.find(v=>v.id==='latest-4k')??playable[0];
const second=playable.find(v=>v.id==='current-approved')??playable.find(v=>v.id==='approved-zoom')??playable.find(v=>v.id==='fullbody-original')??playable.find(v=>v.id!==first?.id);
const initial:[string,string]=[first?.id??'',second?.id??''];
const clock=(time:number)=>Number.isFinite(time)?`${Math.floor(time/60)}:${Math.floor(time%60).toString().padStart(2,'0')}`:'0:00';

function VersionFilm({entry,side,locale,videoRef,onTime,onDuration,onError}:{entry:Version|undefined;side:'A'|'B';locale:Locale;videoRef:RefObject<HTMLVideoElement|null>;onTime:()=>void;onDuration:()=>void;onError:()=>void}){
  const text=labels[locale], [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[entry?.id]);
  if(!entry)return <article className="runner-version-player"><p>{text.empty}</p></article>;
  return <article className="runner-version-player" data-selected-runner-version={entry.id}>
    <div className="runner-version-player-heading"><span className="runner-version-letter">{side}</span><div><h3>{entry.title[locale]}</h3><span className={`runner-version-status is-${entry.status}`}>{text.status[entry.status]}</span></div></div>
    <div className="runner-version-film">
      {entry.src?<video key={entry.id} ref={videoRef} data-runner-version-film={side} src={entry.src} poster={entry.poster} controls playsInline muted preload="none" aria-label={`${side}: ${entry.title[locale]}`} onTimeUpdate={onTime} onLoadedMetadata={onDuration} onDurationChange={onDuration} onError={()=>{setFailed(true);onError();}}/>:<p>{text.unavailable}</p>}
      {failed&&<p className="runner-version-film-error" role="status">{text.error}</p>}
    </div>
    <div className="runner-version-player-copy"><p>{entry.difference[locale]}</p><div className="runner-version-file-meta">{entry.resolution&&<span>{entry.resolution}</span>}{entry.fps&&<span>{entry.fps} fps</span>}{entry.date&&<span>{entry.date}</span>}</div><div className="runner-version-file-links">{entry.src&&<a href={entry.src} target="_blank" rel="noreferrer">{text.open}</a>}{entry.related?.map(link=><a key={link.src} href={link.src} target="_blank" rel="noreferrer">{link.label}</a>)}</div></div>
  </article>;
}

export default function RunnerVersionsReview(){
  const {locale:language}=useSiteLanguage(),locale:Locale=language==='es'?'es':'en',text=labels[locale];
  const [pair,setPair]=useState<[string,string]>(initial),[notice,setNotice]=useState(''),[time,setTime]=useState(0),[duration,setDuration]=useState(0),[filter,setFilter]=useState('all');
  const a=useRef<HTMLVideoElement>(null),b=useRef<HTMLVideoElement>(null),comparison=useRef<HTMLElement>(null),action=useRef(0);
  const left=versions.find(v=>v.id===pair[0]),right=versions.find(v=>v.id===pair[1]);
  useEffect(()=>{
    const query=new URLSearchParams(location.search),qa=query.get('a'),qb=query.get('b');
    if(qa&&qb&&qa!==qb&&playable.some(v=>v.id===qa)&&playable.some(v=>v.id===qb))setPair([qa,qb]);
    return ()=>{action.current++;a.current?.pause();b.current?.pause();};
  },[]);
  useEffect(()=>{setTime(0);setDuration(0);setNotice('');action.current++;},[pair]);
  const elements=()=>[a.current,b.current].filter((video):video is HTMLVideoElement=>Boolean(video));
  const updateDuration=()=>{
    const lengths=elements().map(v=>v.duration).filter(v=>Number.isFinite(v)&&v>0);
    setDuration(lengths.length===2?Math.min(...lengths):0);
  };
  const choose=(side:0|1,id:string)=>{
    elements().forEach(v=>v.pause());
    setPair(current=>{
      const next:[string,string]=[...current];
      if(next[1-side]===id)next[1-side]=current[side];
      next[side]=id;
      const url=new URL(location.href);url.searchParams.set('a',next[0]);url.searchParams.set('b',next[1]);history.replaceState(null,'',url);
      return next;
    });
    comparison.current?.scrollIntoView({block:'start',behavior:'auto'});
  };
  const pause=()=>{action.current++;elements().forEach(v=>v.pause());setNotice(text.paused);};
  const play=async(restart=false)=>{
    const request=++action.current,films=elements();
    const start=restart?0:(a.current?.currentTime??0);
    films.forEach(video=>{video.pause();if(restart||Number.isFinite(video.duration)){try{video.currentTime=Math.min(start,Number.isFinite(video.duration)?Math.max(0,video.duration-.001):start);}catch{/* Native controls remain available during metadata load. */}}});
    if(restart)setTime(0);
    const outcomes=await Promise.allSettled(films.map(video=>video.play()));
    if(request!==action.current)return;
    setNotice(outcomes.length===2&&outcomes.every(r=>r.status==='fulfilled')?text.playing:text.partial);
  };
  const seek=(value:number)=>{
    action.current++;elements().forEach(v=>{v.pause();if(Number.isFinite(v.duration)){try{v.currentTime=Math.min(value,Math.max(0,v.duration-.001));}catch{/* The open-file and native controls provide recovery. */}}});setTime(value);setNotice(text.paused);
  };
  const categories=['all',...new Set(versions.map(v=>v.category??'approach'))];
  const categoryLabel=(category:string)=>({all:locale==='es'?'Todos':'All',approach:locale==='es'?'Zooms':'Zooms',backlight:locale==='es'?'Contraluz':'Backlight',fullbody:locale==='es'?'Cuerpo completo':'Full body'}[category]??category);
  const filtered=versions.filter(v=>filter==='all'||(v.category??'approach')===filter);
  return <main className="runner-versions-review" data-runner-versions-review>
    <header className="runner-versions-header"><a className="runner-versions-wordmark" href={`/${locale}`} aria-label="EVA">eva<span>®</span></a><nav aria-label={locale==='es'?'Navegación':'Navigation'}><a href={`/${locale==='en'?'es':'en'}/review/runner-versions`}>{locale==='en'?'ES':'EN'}</a><a href={`/${locale}`}>{text.back}</a></nav></header>
    <section className="runner-versions-intro"><p className="runner-versions-kicker">EVA / {text.archive}</p><h1>{text.title}</h1><div><p>{text.intro}</p><span className="runner-versions-count">{String(versions.length).padStart(2,'0')} <span>{text.count}</span></span></div></section>
    <section className="runner-versions-comparison" ref={comparison} aria-labelledby="runner-versions-compare">
      <div className="runner-versions-section-heading"><h2 id="runner-versions-compare">{text.compare}</h2><span>A / B</span></div>
      <div className="runner-versions-players"><VersionFilm entry={left} side="A" locale={locale} videoRef={a} onTime={()=>setTime(a.current?.currentTime??0)} onDuration={updateDuration} onError={()=>setNotice(text.partial)}/><VersionFilm entry={right} side="B" locale={locale} videoRef={b} onTime={()=>{if(!a.current)setTime(b.current?.currentTime??0);}} onDuration={updateDuration} onError={()=>setNotice(text.partial)}/></div>
      <div className="runner-versions-transport"><div className="runner-versions-transport-buttons"><button type="button" className="runner-versions-play" onClick={()=>void play()} data-runner-compare-play><span aria-hidden="true">▶</span>{text.play}</button><button type="button" onClick={pause}>{text.pause}</button><button type="button" onClick={()=>void play(true)} data-runner-compare-replay>{text.replay}</button></div><div className="runner-versions-seek"><span>{clock(time)}</span><input type="range" min={0} max={duration||1} step={.01} value={Math.min(time,duration||1)} disabled={!duration} onChange={event=>seek(Number(event.target.value))} aria-label={text.scrub} aria-valuetext={clock(time)}/><span>{clock(duration)}</span></div><p>{text.hint}</p>{notice&&<p className="runner-versions-notice" role="status" aria-live="polite">{notice}</p>}</div>
    </section>
    <section className="runner-versions-catalogue" aria-labelledby="runner-versions-all"><div className="runner-versions-section-heading"><div><h2 id="runner-versions-all">{text.all}</h2><p>{text.choose}</p></div></div><div className="runner-versions-filters" aria-label={locale==='es'?'Filtrar versiones':'Filter versions'}>{categories.map(category=><button key={category} type="button" aria-pressed={filter===category} onClick={()=>setFilter(category)}>{categoryLabel(category)}</button>)}</div><div className="runner-versions-grid">{filtered.map(entry=><article className="runner-version-record" key={entry.id} data-runner-version-record={entry.id}><div className="runner-version-record-top"><span>{String(versions.indexOf(entry)+1).padStart(2,'0')}</span><span className={`runner-version-status is-${entry.status}`}>{text.status[entry.status]}</span></div><h3>{entry.title[locale]}</h3><p>{entry.difference[locale]}</p><dl><div><dt>{text.source}</dt><dd>{entry.source}</dd></div>{entry.date&&<div><dt>{text.date}</dt><dd>{entry.date}</dd></div>}{entry.resolution&&<div><dt>{locale==='es'?'Archivo':'File'}</dt><dd>{entry.resolution}{entry.fps?` · ${entry.fps} fps`:''}</dd></div>}</dl>{entry.src?<div className="runner-version-choose"><button type="button" aria-pressed={pair[0]===entry.id} onClick={()=>choose(0,entry.id)} aria-label={`${text.a}: ${entry.title[locale]}`}>{pair[0]===entry.id?'✓ ':''}{text.a}</button><button type="button" aria-pressed={pair[1]===entry.id} onClick={()=>choose(1,entry.id)} aria-label={`${text.b}: ${entry.title[locale]}`}>{pair[1]===entry.id?'✓ ':''}{text.b}</button></div>:<p className="runner-version-unavailable">{text.unavailable}{entry.reason?` · ${entry.reason}`:''}</p>}</article>)}</div></section>
    <footer className="runner-versions-footer"><span>EVA · {text.archive}</span><a href={`/${locale}`}>{text.back}</a></footer>
  </main>;
}
