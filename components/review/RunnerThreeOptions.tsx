'use client';

import {useEffect,useRef,useState} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import films from './runner-three-options.json';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import './runner-three-options.css';

export default function RunnerThreeOptions(){
 const {locale}=useSiteLanguage(),es=locale==='es';
 const [format,setFormat]=useState<'mobile'|'desktop'>('mobile');
 const [times,setTimes]=useState([0,0,0]),[durations,setDurations]=useState([0,0,0]),[playing,setPlaying]=useState([false,false,false]);
 const [mediaErrors,setMediaErrors]=useState([false,false,false]);
 const transcript=reportUnderstanding[es?'es':'en'];
 const fail=(index:number)=>setMediaErrors(old=>old.map((value,i)=>i===index?true:value));
 const videos=useRef<(HTMLVideoElement|null)[]>([]);
 useEffect(()=>{setFormat(matchMedia('(max-width:720px)').matches?'mobile':'desktop');return()=>videos.current.forEach(v=>v?.pause());},[]);
 const changeFormat=(next:'mobile'|'desktop')=>{videos.current.forEach(v=>v?.pause());setTimes([0,0,0]);setDurations([0,0,0]);setPlaying([false,false,false]);setMediaErrors([false,false,false]);setFormat(next);};
 const toggle=async(index:number)=>{const v=videos.current[index];if(!v)return;if(v.paused){videos.current.forEach((other,j)=>{if(j!==index)other?.pause();});v.scrollIntoView({block:'start',behavior:'auto'});try{await v.play();}catch{fail(index);}}else v.pause();};
 const seek=(index:number,time:number)=>{const v=videos.current[index];if(!v)return;v.pause();v.currentTime=Math.max(0,Math.min(time,Math.max(0,(v.duration||0)-.001)));setTimes(old=>old.map((t,i)=>i===index?v.currentTime:t));};
 const stepFrame=(index:number,delta:number)=>{const v=videos.current[index];if(v)seek(index,(Math.max(0,Math.floor(v.currentTime*60+.001)+delta)+.25)/60);};
 const full=async(index:number)=>{const v=videos.current[index] as (HTMLVideoElement&{webkitEnterFullscreen?:()=>void})|null;if(!v)return;try{if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();else await v.requestFullscreen();}catch{/* Direct video is another full-size viewing option. */}};
 const clock=(value:number)=>Number.isFinite(value)?value.toFixed(2):'0.00';
 const replay=async(index:number)=>{videos.current.forEach((v,i)=>{if(i!==index)v?.pause();});const v=videos.current[index];if(v){v.scrollIntoView({block:'start',behavior:'auto'});v.currentTime=0;try{await v.play();}catch{fail(index);}}};
 return <main className="runner-three-review" data-runner-three-options>
  <header className="runner-three-header"><a href={`/${locale}`} className="runner-three-logo" aria-label="Eva">eva<sup>®</sup></a><a href={`/${locale}/review/runner-original-continuity`}>{es?'Volver a la landing':'Back to the landing'}</a></header>
  <section className="runner-three-intro"><p className="runner-three-kicker">EVA / {es?'Estudios de movimiento':'Motion studies'}</p><h1>{es?'Una corredora.':'One runner.'}<br/><em>{es?'Tres direcciones.':'Three directions.'}</em></h1><p>{es?'Compara la transición completa antes de elegir. Estas propuestas están separadas de la landing.':'Compare the complete transition before choosing. These proposals are separate from the landing.'}</p></section>
  <div className="runner-three-formats" role="group" aria-label={es?'Formato del vídeo':'Video format'}><button type="button" aria-pressed={format==='mobile'} onClick={()=>changeFormat('mobile')}>{es?'Móvil':'Phone'}</button><button type="button" aria-pressed={format==='desktop'} onClick={()=>changeFormat('desktop')}>{es?'Ordenador':'Desktop'}</button><span>{es?'Mismo movimiento. Encuadre adaptado.':'Same motion. Framing for each screen.'}</span></div>
  <section className={`runner-three-grid is-${format}`} aria-label={es?'Tres propuestas':'Three options'}>
   {films.options.map((film,i)=>{const media=film[format];return <article key={film.id} className="runner-three-option" id={`option-${film.id}`}>
    <div className="runner-three-option-heading"><span className="runner-three-letter">{film.id.toUpperCase()}</span><div><h2>{film.title[es?'es':'en']}</h2><p>{film.description[es?'es':'en']}</p></div></div>
    <div className="runner-three-film"><video key={`${film.id}-${format}`} ref={v=>{videos.current[i]=v;}} src={media.src||undefined} poster={media.poster||undefined} muted playsInline preload="none" onError={()=>fail(i)} onTimeUpdate={event=>{const time=event.currentTarget.currentTime;setTimes(old=>old.map((t,j)=>j===i?time:t));}} onLoadedMetadata={event=>{const duration=event.currentTarget.duration;setDurations(old=>old.map((t,j)=>j===i?duration:t));}} onPlay={()=>{videos.current.forEach((v,j)=>{if(j!==i)v?.pause();});setPlaying(old=>old.map((t,j)=>j===i?true:t));}} onPause={()=>setPlaying(old=>old.map((t,j)=>j===i?false:t))} onEnded={()=>setPlaying(old=>old.map((t,j)=>j===i?false:t))} aria-label={`${film.title[es?'es':'en']} — ${format}`}/></div>
    <div className="runner-three-actions"><button type="button" onClick={()=>void toggle(i)}>{playing[i]?(es?'Pausar':'Pause'):(es?'Reproducir':'Play')}</button><button type="button" onClick={()=>void replay(i)}>{es?'Reiniciar':'Replay'}</button><button type="button" onClick={()=>void full(i)}>{es?'Pantalla completa':'Fullscreen'}</button>{media.src&&<a href={media.src} target="_blank" rel="noreferrer">{es?'Abrir vídeo':'Open video'}</a>}</div>
    {mediaErrors[i]&&<p className="runner-three-error" role="status">{es?'No se ha podido reproducir aquí. Usa «Abrir vídeo» para verlo directamente.':'Playback could not start here. Use “Open video” to view the file directly.'}</p>}
    <div className="runner-three-seek"><input type="range" min={0} max={durations[i]||1} step={1/60} value={Math.min(times[i],durations[i]||1)} disabled={!durations[i]} onChange={event=>seek(i,Number(event.target.value))} aria-label={`${film.id.toUpperCase()}: ${es?'posición en el vídeo':'video position'}`}/><div><button type="button" onClick={()=>stepFrame(i,-1)} disabled={!durations[i]}>{es?'Fotograma anterior':'Previous frame'}</button><span>{clock(times[i])} / {clock(durations[i])}</span><button type="button" onClick={()=>stepFrame(i,1)} disabled={!durations[i]}>{es?'Fotograma siguiente':'Next frame'}</button></div></div>
    <details className="runner-three-checks"><summary>{es?'Revisión de los requisitos':'Checklist review'}</summary><p>{es?'Las pruebas de movimiento se revisan sobre este vídeo. Scroll, Skip y recuperación se verifican al integrar la opción elegida.':'Motion checks refer to this video. Scroll, Skip and recovery are verified when the selected option is integrated.'}</p><ul>{film.checks.map((check:string)=><li key={check}>{check}</li>)}</ul></details>
   </article>;})}
  </section>
  <details className="runner-three-transcript"><summary>{es?'Texto del vídeo y fuentes':'Video text and sources'}</summary><div><h2>{transcript.heading.join(' ')}</h2><p>{transcript.takeaway}</p><p>{transcript.lead}</p><ul>{transcript.statistics.map(stat=><li key={stat.value}><strong>{stat.value}</strong> {stat.text} <a href={stat.sourceHref} target="_blank" rel="noreferrer">{stat.sourceLabel}</a></li>)}</ul><p>{transcript.sourceContext}</p></div></details>
  {films.storyboard&&<details className="runner-three-storyboard"><summary>{es?'Estudios de encuadre':'Framing studies'}</summary><p>{es?'Referencias de composición generadas. Los vídeos utilizan el movimiento aprobado y la contraluz original.':'Generated composition references. The videos use the approved motion and original backlight.'}</p><img src={films.storyboard} alt={es?'Tres estudios de encuadre, del cuerpo completo al retrato':'Three framing studies, from full figure to portrait'} loading="lazy"/></details>}
  <details className="runner-three-full-checklist"><summary>{es?'Los 32 requisitos':'All 32 requirements'}</summary><p>{es?'La misma lista se aplica a A, B y C. Los controles y el scroll siguen pendientes de integración.':'The same list applies to A, B and C. Controls and scrolling remain required checks for the selected integration.'}</p><ol>{films.checklist.map(item=><li key={item.id}><span className="runner-three-requirement-id">{item.id.toString().padStart(2,'0')}</span><p>{item.text}</p><span className={item.status==='Integration pending'?'is-pending':'is-checked'}>{item.status==='Integration pending'?(es?'Integración pendiente':'Integration pending'):item.status==='Review ready'?(es?'Listo para revisar':'Review ready'):(es?'Revisado en vídeo':'Video checked')}</span></li>)}</ol></details>
  <footer className="runner-three-footer">EVA · {es?'Propuestas para revisión':'Proposals for review'}</footer>
 </main>;
}
