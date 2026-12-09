'use client';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import { Player, type PlayerRef } from '@remotion/player';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { BodySignalFilm } from './BodySignalFilm';
import { PanelChoiceStill } from './PanelChoiceStill';
import {panelReadingLayout,panelRequiredHeight} from '@/lib/panel-choice-art';
import {panelChoiceArtCopy} from '@/lib/site-content/panel-choice-art-copy';
import { Arrow } from './Arrow';
import { SignalTimeline, type SignalTimelineHandle } from './SignalTimeline';
import { useSignalArrival } from './useSignalArrival';
import { BODY_PLAYBACK_FPS } from '@/lib/body-signal-playback';
import { PANEL_CHOICE_DURATION, panelChoicePlayback, panelChoiceStops } from '@/lib/panel-choice-playback';
import {panelChoiceCopy, type PanelChoiceContent} from '@/lib/site-content/signal-story-copy';

/** The same four complete chapters remain available without the moving canvas. */
function SignalTranscript({copy,locale,stills=false}: {copy:PanelChoiceContent;locale:'es'|'en';stills?:boolean}) {
    return <ol className="signal-narrative" data-signal-transcript>
      {copy.chapters.map((chapter,index)=><li key={chapter.id} data-signal-transcript-chapter={chapter.id}>
        <span className="signal-narrative-index" aria-hidden="true">0{index + 1}</span>
        <div><h3>{chapter.title}</h3>
          {chapter.id === 'choice' && <ul className="signal-transcript-paths">{copy.paths.map(path => <li key={path}>{path}</li>)}</ul>}
          {stills&&<PanelChoiceStill chapter={index} locale={locale}/>}
          <p>{chapter.body}</p>
          <p className="sr-only">{panelChoiceArtCopy[locale].descriptions[index]}</p>
        </div>
      </li>)}
    </ol>;
}
export function SignalPassage({ calm = false }: {
    calm?: boolean;
}) {
    const __site = useSiteLanguage(), copy = panelChoiceCopy[__site.locale];
    const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), player = useRef<PlayerRef>(null);
    const playhead = useRef(0), completed = useRef(false);
    const timeline = useRef<SignalTimelineHandle>(null);
    const [size, setSize] = useState<{
        width: number;
        height: number;
        fieldHeight:number;
    } | null>(null);
    const [chapter, setChapter] = useState(0), [Film, setFilm] = useState<typeof BodySignalFilm | null>(null), [failed, setFailed] = useState(false);
    const [inView, setInView] = useState(false), [visible, setVisible] = useState(true), [paused, setPaused] = useState(false), [complete, setComplete] = useState(false);
    const displayedChapter=complete?3:chapter;
    const meter=useRef<HTMLDivElement>(null);
    const [measured,setMeasured]=useState({title:0,body:120});
    const titleFont=size?(size.width<700?Math.min(size.width*.117,size.fieldHeight*.065):size.width*.057):40;
    const titleHeight=measured.title||titleFont*2.06;
    const sceneHeight=size?panelRequiredHeight(size.width,size.fieldHeight,titleHeight,measured.body):650;
    const reading=size?panelReadingLayout(size.width,size.height,size.fieldHeight,titleHeight,measured.body):null;
    const extended=!!size&&size.height>size.fieldHeight+1;
    useLayoutEffect(()=>{
      const el=meter.current;if(!el||!size)return;
      const measure=()=>{const title=Math.max(...[...el.querySelectorAll('[data-measure-title]')].map(n=>n.getBoundingClientRect().height));const body=Math.max(...[...el.querySelectorAll('[data-measure-body]')].map(n=>n.getBoundingClientRect().height));if(title&&body)setMeasured(previous=>previous.title===title&&previous.body===body?previous:{title,body})};
      let alive=true;measure();void document.fonts.ready.then(()=>{if(alive)measure()});const resize=new ResizeObserver(measure);resize.observe(el);return()=>{alive=false;resize.disconnect()};
    },[size?.width,size?.fieldHeight,copy]);
    const active = inView && visible && !paused && !calm;
    useSignalArrival({ section, playhead, enabled: !!Film && !!size && !extended && !calm && !failed && !paused && !complete, playing: active });
    const filmProps = useMemo(() => ({ autoplaySequence: true, ambientActive: active, sequenceComplete: complete, panelBox:reading?.box,fieldHeight:size?.fieldHeight }), [active, complete,reading?.box.x,reading?.box.y,reading?.box.width,reading?.box.height,size?.fieldHeight]);
    useEffect(() => {
        if (calm || !stage.current)
            return;
        const el = stage.current;
        const measure = () => { const width = Math.round(el.clientWidth), height = Math.round(el.clientHeight); if (width && height)
            setSize(previous => previous?.width === width && previous.height === height && previous.fieldHeight===window.innerHeight ? previous : { width, height,fieldHeight:window.innerHeight }); };
        const resize = new ResizeObserver(measure);
        resize.observe(el);
        window.addEventListener('resize',measure);
        measure();
        // Hysteresis lets the scene continue while it is still meaningfully on screen.
        const observer = new IntersectionObserver(entries => {
            const entry = entries[0];
            const ratio = entry ? entry.intersectionRect.height / Math.max(1, Math.min(entry.boundingClientRect.height, window.innerHeight)) : 0;
            setInView(previous => ratio >= .85 ? true : ratio < .1 ? false : previous);
        }, { threshold: Array.from({length:101},(_,index)=>index/100) });
        observer.observe(el);
        const visibility = () => setVisible(!document.hidden);
        visibility();
        document.addEventListener('visibilitychange', visibility);
        return () => { resize.disconnect();window.removeEventListener('resize',measure); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
    }, [calm]);
    useEffect(() => {
        if (calm || !section.current)
            return;
        let alive = true;
        const observer = new IntersectionObserver(entries => {
            if (entries[0]?.isIntersecting) {
                observer.disconnect();
                void import('./BodySignalFilm').then(module => { if (alive)
                    setFilm(() => module.BodySignalFilm); }).catch(() => { if (alive)
                    setFailed(true); });
            }
        }, { rootMargin: '150% 0px' });
        observer.observe(section.current);
        return () => { alive = false; observer.disconnect(); };
    }, [calm]);
    useEffect(() => {
        const instance = player.current;
        if (calm || !Film || !size || !instance)
            return;
        const frame = (event: {
            detail: {
                frame: number;
            };
        }) => {
            if(completed.current)return;
            playhead.current = event.detail.frame;
            timeline.current?.setFrame(playhead.current);
            const next = panelChoicePlayback(event.detail.frame).chapter;
            setChapter(previous => previous === next ? previous : next);
        };
        const ended = () => {
            // Render the terminal composition explicitly: ended can skip the last frame,
            // and seeking to it emits another ended event in the player.
            completed.current = true;
            playhead.current = PANEL_CHOICE_DURATION - 1;
            timeline.current?.setFrame(playhead.current);
            setChapter(3);
            setComplete(true);
        };
        instance.addEventListener('frameupdate', frame);
        instance.addEventListener('ended', ended);
        instance.seekTo(playhead.current);
        return () => { instance.removeEventListener('frameupdate', frame); instance.removeEventListener('ended', ended); };
    }, [calm, Film, size]);
    useEffect(() => {
        const instance = player.current;
        if (!instance)
            return;
        if (active && !complete)
            instance.play();
        else
            instance.pause();
    }, [active, complete, Film, size]);
    const jump = (index: number) => {
        completed.current = false;
        playhead.current = panelChoiceStops[index];
        timeline.current?.setFrame(playhead.current);
        player.current?.seekTo(playhead.current);
        setChapter(index);
        setComplete(false);
        if (active)
            player.current?.play();
    };
    const continueLink = <a className="signal-continue" href={__site.href("#una-perspectiva")}>{__site.t("Sigue descubriendo ")}<Arrow direction="down"/></a>;
    if (calm || failed)
        return <section id="una-senal" className="signal-calm body-signal-calm signal-story-summary" aria-labelledby="signal-title" data-signal-story="static">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2 id="signal-title" className="sr-only">{copy.eyebrow}</h2>
          <SignalTranscript copy={copy} locale={__site.locale} stills/>
          {continueLink}
        </section>;
    return <section id="una-senal" className={'signal-passage body-signal-passage signal-autoplay signal-story ' + (!size || !Film ? 'signal-loading' : '')} ref={section} style={{'--signal-scene-height':`${sceneHeight}px`} as CSSProperties} data-signal-extended={extended} aria-labelledby="signal-title" data-signal-story="animated" data-signal-in-view={inView} data-signal-playback={complete ? (active ? 'ambient' : 'ambient-paused') : paused ? 'paused' : active ? 'playing' : 'waiting'}>
  <div className="signal-stage" ref={stage}>
   {size&&reading&&<>
    <div ref={meter} className="signal-copy-meter" aria-hidden="true" inert>
      {copy.chapters.map(item=><div key={item.id}><h2 data-measure-title className="signal-selected-title" style={{width:size.width<700?size.width-48:size.width*.43,fontSize:titleFont}}>{item.title}</h2><p data-measure-body className="signal-selected-body" style={{width:Math.min(310,size.width-48)}}>{item.body}</p></div>)}
    </div>
    <h2 id="signal-title" className="signal-selected-title" style={{left:reading.pad,top:reading.titleTop,width:size.width<700?size.width-48:size.width*.43,fontSize:titleFont}}>{copy.chapters[displayedChapter].title}</h2>
    <p className="signal-selected-body" data-signal-body={copy.chapters[displayedChapter].id} style={{left:reading.pad,top:reading.bodyTop,width:Math.min(310,size.width-48)}}>{copy.chapters[displayedChapter].body}</p>
    <p className="sr-only" data-signal-visual-description>{panelChoiceArtCopy[__site.locale].descriptions[displayedChapter]}</p>
   </>}
   <div aria-hidden="true" className="film">{__site.t(size && Film ? <Player ref={player} component={Film} inputProps={filmProps} compositionWidth={size.width} compositionHeight={size.height} durationInFrames={PANEL_CHOICE_DURATION} fps={BODY_PLAYBACK_FPS} controls={false} initiallyMuted numberOfSharedAudioTags={0} autoPlay={false} loop={false} moveToBeginningWhenEnded={false} clickToPlay={false} spaceKeyToPlayOrPause={false} doubleClickToFullscreen={false} allowFullscreen={false} style={{ width: '100%', height: '100%', pointerEvents: 'none' }}/> : <div className="signal-placeholder"><p>{copy.eyebrow}</p><p>{copy.chapters[0].body}</p></div>)}</div>
   {__site.t(size && Film && <div className="signal-playback-actions"><button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{__site.t(complete ? (paused ? 'Reanudar puntos' : 'Pausar puntos') : (paused ? 'Reanudar animación' : 'Pausar animación'))}</button>{__site.t(complete && continueLink)}</div>)}
   <SignalTimeline ref={timeline} chapter={displayedChapter} initialFrame={playhead.current} onSelect={jump}/>
  </div>
  <div className="signal-accessible-summary sr-only"><h2 id={!size?'signal-title':undefined}>{copy.eyebrow}</h2><SignalTranscript copy={copy} locale={__site.locale}/></div>
 </section>;
}
