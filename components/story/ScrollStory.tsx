'use client';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import { EvaWordmark } from '@/components/story/EvaWordmark';
import { AnalogType } from './AnalogType';
import {ReportUnderstanding, reportChapterId} from './ReportUnderstanding';
import {OpeningExample} from './OpeningExample';
import {HeroKitCta} from './HeroKitCta';
import { HeroIntro } from './HeroIntro';
import { Player, type PlayerRef } from '@remotion/player';
import { type CSSProperties, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EvaFilm, DURATION } from './EvaFilm';
import { HealthEditorial } from './HealthEditorial';
import { BiomarkerGallery } from './BiomarkerGallery';
import { BusinessOffer } from './BusinessOffer';
import { BusinessNavigation } from './BusinessNavigation';
import {LanguageSwitch} from '@/components/site/SiteLanguage';
import { BusinessFooter } from './BusinessFooter';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import { glowRunner } from '@/lib/design';
import { SignalPassage } from './SignalPassage';
import { storyMotion } from '@/lib/story-motion';
import {TassoHomeVideo} from './TassoHomeVideo';
import {TassoFilmSummary} from './TassoFilmProcess';
import {TassoFilmTranscript} from './TassoFilmTranscript';
import {heroLayout} from '@/lib/hero-layout';
import {HERO_ENTRANCE_RATE, runnerExitFrameAtProgress} from '@/lib/story-scroll-timing';
import {StoryScenePassage} from './StoryScenePassage';
import {RunnerScrollArc} from './RunnerScrollArc';
import {SelectedRunnerArc} from './SelectedRunnerArc';
import {ArchivedDesktopRunnerArc} from './approved-desktop-archive/runner-runtime.mjs';
import './approved-desktop-archive.css';
import {MobileApprovedRunnerArc} from './MobileApprovedRunnerArc';
import {useRunnerOriginalReview} from './runner-original-review';
import {RangeProofSection} from './RangeProofSection';
const heroEntranceStyle = {'--hero-entrance-rate': HERO_ENTRANCE_RATE} as CSSProperties;
const ResultsContent = memo(BiomarkerGallery), EditorialContent = memo(HealthEditorial), OfferContent = memo(BusinessOffer), SignalContent = memo(SignalPassage);
function readStoryPosition() {
    const candidates = ['volver-a-la-vida', 'una-perspectiva', 'una-senal', 'biomarcadores', 'kit-inicial', 'recogida-en-casa', 'opening-options', 'por-que-eva', 'alex-story', 'otra-lectura', reportChapterId];
    let active = candidates.map(id => document.getElementById(id)).find(element => element && element.getBoundingClientRect().top <= window.innerHeight * .5);
    // A short collapsed console can share the viewport with the next chapter.
    if (active?.id === 'una-senal') {
        const consoleSection = document.getElementById('biomarcadores');
        const bounds = consoleSection?.getBoundingClientRect();
        if (bounds && bounds.top <= 1 && bounds.bottom > 1) active = consoleSection;
    }
    const root = active ?? document.querySelector('.hero-entrance > .scroll-journey');
    const film = root?.querySelector<HTMLElement>('[data-rendered-frame], [data-body-signal-frame]');
    return {section: active?.id ?? 'opening', frame: Number(film?.dataset.renderedFrame ?? film?.dataset.bodySignalFrame ?? 0), scrollY: window.scrollY, reducedMotion: !!document.querySelector('.calm-hero')};
}

export function ScrollStory({tassoVariant = 'clean'}: {tassoVariant?: 'clean' | 'labelled'} = {}) {
    const __site = useSiteLanguage();
    const selectedRunnerReview=useRunnerOriginalReview();
    const [phoneRunner,setPhoneRunner]=useState(false);
    useLayoutEffect(()=>{const mq=matchMedia('(max-width: 700px)');const update=()=>setPhoneRunner(mq.matches);update();mq.addEventListener('change',update);return()=>mq.removeEventListener('change',update);},[]);
    const problemCopy = reportUnderstanding[__site.locale];
    const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), player = useRef<PlayerRef>(null), heroCta = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState<{
        width: number;
        height: number;
        top: number;
    } | null>(null);
    const [frame, setFrame] = useState(0);
    const [openingVisible, setOpeningVisible] = useState(true);
    const [hasArc, setHasArc] = useState(false);
    const [motionBypass,setMotionBypass]=useState(false);
    const bypassMotion=useCallback((jump:boolean)=>{
        setMotionBypass(true);
        if(jump) requestAnimationFrame(()=>{
            const section=document.getElementById('runner-motion-static');
            if(section){section.scrollIntoView({block:'start',behavior:'instant'});section.focus({preventScroll:true});}
        });
    },[]);

    const [arcCovered, setArcCovered] = useState(false);
    const [calm, setCalm] = useState(false);
    const [runnerPaused, setRunnerPaused] = useState(false);
    const entrance = useRef<HTMLElement>(null);
    const hero = size ? heroLayout(size.width, size.height) : null;
    const [entry, setEntry] = useState<'pending' | 'watching' | 'reveal' | 'skip'>('pending');
    const reveal = useCallback(() => setEntry(current => current === 'skip' ? 'skip' : 'reveal'), []);
    const skipEntry = useCallback(() => { if (entrance.current)
        entrance.current.dataset.heroEntrance = 'skip'; setEntry('skip'); }, []);
    const desktopApprovedArchive=selectedRunnerReview&&hasArc&&!phoneRunner&&(size?.width??0)>720;
    const filmProps = useMemo(() => ({ language: __site.locale, desktopApprovedArchive, externalHeadline: true, tassoVariant, externalTasso: true, sceneMode: 'opening' as const, ambientRunner: !runnerPaused && !arcCovered, onRunnerBlocked: () => { setRunnerPaused(true); skipEntry(); }, onSignalsReady: reveal, signalsImmediate: entry === 'skip', arrivalEnabled: entry !== 'skip', onArrivalUnavailable: skipEntry }), [__site.locale, desktopApprovedArchive, tassoVariant, runnerPaused, arcCovered, reveal, skipEntry, entry === 'skip']);
    useEffect(() => {
        const restored = () => { if (window.scrollY > 24 || location.hash)
            skipEntry(); };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || window.scrollY > 24 || location.hash || entrance.current?.contains(document.activeElement)) {
            skipEntry();
            return;
        }
        setEntry(current => current === 'pending' ? 'watching' : current);
        const key = (event: KeyboardEvent) => { if (['Tab', 'Enter', 'Escape', ' ', 'ArrowDown', 'PageDown', 'End'].includes(event.key))
            skipEntry(); };

        window.addEventListener('pageshow', restored);
        window.addEventListener('keydown', key, true);
        // A failed media/player mount must never leave the site's navigation hidden.
        const failOpen = window.setTimeout(() => { if (['pending', 'watching'].includes(entrance.current?.dataset.heroEntrance ?? ''))
            skipEntry(); }, 12000 / HERO_ENTRANCE_RATE);
        return () => { clearTimeout(failOpen); window.removeEventListener('pageshow', restored); window.removeEventListener('keydown', key, true); };
    }, [skipEntry]);
    useEffect(() => {
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const forced = matchMedia('(forced-colors: active)');
        const phone = matchMedia('(max-width: 700px)');
        const landscape = matchMedia('(orientation: landscape)');
        const tall = matchMedia('(min-height: 520px)');
        const queries = [reduced, forced, phone, landscape, tall];
        const refresh = () => {
            // Match the approved portrait composition and its short-screen fallback.
            const shortPhone = phone.matches && innerHeight < innerWidth * 1.4;
            setCalm(reduced.matches || shortPhone);
            const directReport = window.location.hash === `#${reportChapterId}`;
            setHasArc(!directReport && !reduced.matches && !forced.matches && tall.matches);
        };
        const resizePhone = () => { if (phone.matches) refresh(); };
        const followReport = () => {
            refresh();
            if (window.location.hash === `#${reportChapterId}`) bypassMotion(true);
        };
        refresh();
        for (const query of queries) query.addEventListener('change', refresh);
        window.addEventListener('resize', resizePhone);
        window.addEventListener('hashchange', followReport);
        return () => {
            for (const query of queries) query.removeEventListener('change', refresh);
            window.removeEventListener('resize', resizePhone);
            window.removeEventListener('hashchange', followReport);
        };
    }, [bypassMotion]);
    useEffect(() => {
        const hash = location.hash;
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        const main = entrance.current;
        if (!hash || !main || (navigation && navigation.type !== 'navigate')) return;
        let id: string;
        try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
        const target = document.getElementById(id);
        if (!target || !main.contains(target)) return;

        const top = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
        let previousTop = top(target);
        const root = document.documentElement;
        const inset = (parseFloat(getComputedStyle(target).scrollMarginTop) || 0) + (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0);
        const expected = Math.max(0, Math.min(previousTop - inset, root.scrollHeight - root.clientHeight));
        // A reader can move away from the browser's initial fragment before JS hydrates.
        if (window.scrollY > 1 && Math.abs(window.scrollY - expected) > 3) return;

        // The runner, evidence and calm layouts all resize above deep-linked chapters.
        // Follow their document position only while the initial link still owns the viewport.
        const observer = new ResizeObserver(() => {
            const current = document.getElementById(id);
            if (!current || location.hash !== hash) return;
            const nextTop = top(current);
            if (Math.abs(nextTop - previousTop) > .5) {
                previousTop = nextTop;
                current.scrollIntoView({block: 'start', behavior: 'instant'});
            }
        });
        observer.observe(main);
        const events = new AbortController();
        const stop = () => { observer.disconnect(); events.abort(); };
        for (const event of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'hashchange', 'popstate', 'pagehide']) {
            window.addEventListener(event, stop, {capture: true, passive: true, signal: events.signal});
        }
        return stop;
    }, []);
    useEffect(() => { if (calm || !stage.current)
        return;
        const el = stage.current;
        const measure = () => {
            const width = Math.round(el.clientWidth), height = Math.round(el.clientHeight);
            const top = section.current ? section.current.getBoundingClientRect().top + window.scrollY : 0;
            if (width && height) setSize(previous => previous?.width === width && previous.height === height && previous.top === top ? previous : {width, height, top});
        };
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        measure();
        return () => observer.disconnect();
    }, [calm]);
    useEffect(() => {
        if (calm || !size || !section.current || !stage.current)
            return;
        let raf = 0, last = -1, lastChrome = '', previouslyCovered: boolean | undefined, previousHidden: boolean | undefined;
        const update = () => {
            raf = 0;
            if (document.visibilityState !== 'visible' || !section.current || !stage.current)
                return;
            const p = Math.max(0, Math.min(1, (window.scrollY - size.top) / size.height));
            const f = hasArc ? 0 : runnerExitFrameAtProgress(p);
            const arcState = stage.current.querySelector<HTMLElement>('.runner-arc')?.dataset;
            const covered = hasArc && arcState?.arcCut === 'live' && arcState?.ownerLiveHandoff !== 'true' && !stage.current.dataset.v4Outgoing;
            if (covered !== previouslyCovered) {
                previouslyCovered = covered;
                setArcCovered(covered);
            }
            if (hasArc) {
                const triggerMode = arcState?.arcMode === 'trigger';
                const hidden = covered || (!triggerMode && p > .18 && arcState?.arcReturned !== 'true');
                if(!triggerMode && hidden!==previousHidden){
                    previousHidden=hidden;
                    stage.current.querySelectorAll<HTMLElement>(triggerMode ? '.chapter-nav, .stage-note' : '.hero-kit-slot, .chapter-nav, .stage-note').forEach(el => {
                        el.inert = hidden;
                        el.style.visibility = hidden ? 'hidden' : '';
                    });
                }
            }
            if (f !== last) {
                // The opening film always runs in place. Only the camera owns its framing.
                const slot = heroCta.current;
                if (slot && arcState?.arcMode !== 'trigger') {
                    const fade = Math.max(0, Math.min(1, (f - 20) / 70)), hidden = fade >= 1;
                    if (slot.dataset.scrollCompositor !== 'true') {
                        slot.style.opacity = String(1 - fade);
                        slot.style.transform = `translateY(${fade * 14}px)`;
                    }
                    slot.style.visibility = hidden ? 'hidden' : 'visible';
                    slot.inert = hidden;
                    slot.setAttribute('aria-hidden', String(hidden));
                }
                const m = storyMotion(f, true), h = size.height, small = size.width <= 700;
                const chrome = [m.lightAt(50 / h), m.lightAt(1 - (small ? 45 : 50) / h), m.lightAt(1 - ((small ? 75 : 41) + (f < 200 ? 22 : 5)) / h), f < 200, f < 30, f < 230 ? 0 : f < 490 ? 1 : f < 715 ? 2 : 3].join('/');
                if (chrome !== lastChrome) {
                    lastChrome = chrome;
                    setFrame(f);
                }
                ;
                last = f;
            }
        };
        const schedule = () => { if (!raf)
            raf = requestAnimationFrame(update); };
        window.addEventListener('scroll', schedule, { passive: true });
        stage.current.addEventListener('eva-arc-cut', schedule);
        const mountedStage = stage.current;
        document.addEventListener('visibilitychange', schedule);
        schedule();
        return () => { window.removeEventListener('scroll', schedule); mountedStage.removeEventListener('eva-arc-cut', schedule); document.removeEventListener('visibilitychange', schedule); cancelAnimationFrame(raf); };
    }, [size, calm, hasArc]);
    useEffect(() => {
        const root = stage.current;
        if (calm || !root) return;
        const observer = new IntersectionObserver(([entry]) => setOpeningVisible(entry.isIntersecting && entry.intersectionRatio >= .01), {threshold: [0, .01]});
        observer.observe(root);
        return () => observer.disconnect();
    }, [calm]);
    const motion = storyMotion(frame, true), height = size?.height ?? 900;
    const mobile = (size?.width ?? 1440) <= 700;
    const headerLight = motion.lightAt(50 / height), navLight = motion.lightAt(1 - (mobile ? 45 : 50) / height), noteLight = motion.lightAt(1 - ((mobile ? 75 : 41) + (frame < 200 ? 22 : 5)) / height);
    const chapter = 0;
    const navigateChapter = (index: number) => {
        const destinations = [calm ? '.calm-hero' : '.opening-runner', '#recogida-en-casa', '#kit-inicial', '#biomarcadores'];
        document.querySelector(destinations[index])?.scrollIntoView({behavior: 'instant', block: 'start'});
    };
    useEffect(() => { const ctx = (document as Document & {
        modelContext?: {
            registerTool: (tool: unknown, opts: unknown) => unknown;
        };
    }).modelContext; if (!ctx)
        return; const lifecycle = new AbortController(); const register = (tool: unknown) => { try {
        Promise.resolve(ctx.registerTool(tool, { signal: lifecycle.signal })).catch(() => { });
    }
    catch { } }; register({ name: 'read_eva_story', description: 'Read the current EVA chapter, native scroll position and rendered Remotion frame.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true }, execute: readStoryPosition }); register({ name: 'navigate_eva_chapter', description: 'Navigate to the opening, collection, starting kit, or results console using the page chapter controls.', inputSchema: { type: 'object', properties: { chapter: { type: 'integer', minimum: 1, maximum: 4 } }, required: ['chapter'], additionalProperties: false }, annotations: { readOnlyHint: false }, execute: async (input: {
            chapter: number;
        }) => { if (!Number.isInteger(input.chapter) || input.chapter < 1 || input.chapter > 4)
            throw new Error('Chapter must be an integer from 1 to 4.'); navigateChapter(input.chapter - 1); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); return {chapter: input.chapter, ...readStoryPosition()}; } }); return () => lifecycle.abort(); }, [calm]);
    return <main ref={entrance} className="hero-entrance" style={heroEntranceStyle} data-story-chapter={openingVisible ? chapter + 1 : 0}  data-hero-entrance={calm ? 'skip' : entry} onFocusCapture={skipEntry}>
      <link rel="preload" as="image" type="image/webp" href="/art/runner-scroll/focus-mobile/00.webp"
        media="(max-width: 720px) and (prefers-reduced-motion: no-preference)"/>
      <noscript><style>{__site.t('main.hero-entrance[data-hero-entrance] [data-hero-reveal]{opacity:1!important;transform:none!important;animation:none!important;pointer-events:auto!important}main.hero-entrance[data-hero-entrance] [data-hero-reveal] *{pointer-events:auto!important}main.hero-entrance[data-hero-entrance] .hero-runner-static{opacity:1!important}')}</style></noscript><a className="skip" href={`#${reportChapterId}`}>{problemCopy.discover}</a><header data-hero-reveal="navigation" className={'masthead ' + (headerLight && !calm ? 'ink' : '')}><EvaWordmark /><div className="header-actions"><LanguageSwitch/><a className="join" href={`#${reportChapterId}`} aria-label={problemCopy.exploreLabel}>{problemCopy.explore}</a><BusinessNavigation /></div></header>
 {__site.t(!calm ? <section className="scroll-journey opening-runner" data-runner-arc={hasArc} ref={section} data-approved-desktop-archive={desktopApprovedArchive?"true":undefined} aria-label={__site.t("La experiencia EVA")}><div className="stage" ref={stage} data-approved-desktop-archive={desktopApprovedArchive?"true":undefined}><h1 className="sr-only">{__site.t("Conoce tu salud.")}</h1><div aria-hidden="true" className="film">{__site.t(size ? <Player ref={player} component={EvaFilm} inputProps={filmProps} compositionWidth={size.width} compositionHeight={size.height} durationInFrames={DURATION} fps={30} autoPlay={false} loop={false} controls={false} clickToPlay={false} doubleClickToFullscreen={false} spaceKeyToPlayOrPause={false} allowFullscreen={false} moveToBeginningWhenEnded={false} initiallyMuted browserMediaControlsBehavior={{ mode: 'prevent-media-session' }} style={{ width: '100%', height: '100%', pointerEvents: 'none' }}/> : <div className="poster"><img className="hero-runner-static" src={glowRunner.poster} alt={__site.t("")} fetchPriority="high" decoding="async"/><div data-hero-reveal="headline" className="poster-title hero-static-title"><HeroIntro width={640} height={256} style={{ position: 'absolute', left: 'var(--gutter)', top: 'var(--hero-intro-top)', width: 'calc(var(--hero-intro-size)*4.6)', height: 'var(--hero-intro-height)', fontSize: 'var(--hero-intro-size)' }}/><AnalogType text={__site.t("salud.")} width={640} height={256} style={{ position: 'absolute', right: 'var(--gutter)', top: 'var(--hero-salud-top)', width: 'var(--hero-salud-width)', height: 'auto', aspectRatio: '5 / 2' }}/></div></div>)}</div>{hero && size && <div className="runner-headline" aria-hidden="true"><div data-hero-reveal="headline"><HeroIntro width={hero.introWidth} height={hero.introHeight} style={{position:'absolute', left:size.width<=700?24:48, top:hero.introTop}}/><AnalogType text={__site.t("salud.")} width={hero.saludWidth} height={hero.saludHeight} frame={0} style={{position:'absolute',right:size.width<=700?24:48,top:hero.saludTop}}/></div></div>}<div className="hero-kit-slot" ref={heroCta}><div data-hero-reveal="action"><HeroKitCta/></div></div><nav data-hero-reveal="controls" aria-label={__site.t("Cap\u00EDtulos de la experiencia")} className={'chapter-nav ' + (navLight ? 'ink' : '')}>{__site.t(['Vivir', 'Conocer', 'Entender', 'Seguir'].map((n, i) => <button key={n} onClick={() => navigateChapter(i)} aria-current={chapter === i ? 'step' : undefined}><small>{__site.t("0")}{__site.t(i + 1)}</small><span>{__site.t(n)}</span><i style={{ scale: `${chapter === i ? 1 : .12} 1` }}/></button>))}</nav><div data-hero-reveal="controls" className={'stage-note ' + (noteLight ? 'ink' : '')}>{__site.t(frame < 200 && <button className="runner-pause" aria-pressed={runnerPaused} onClick={() => setRunnerPaused(!runnerPaused)}>{__site.t(runnerPaused ? 'Reanudar imagen' : 'Pausar imagen')}</button>)}</div>{hasArc && (selectedRunnerReview?phoneRunner?<MobileApprovedRunnerArc onBypass={bypassMotion}/>:desktopApprovedArchive?<ArchivedDesktopRunnerArc mode="trigger" onBypass={bypassMotion}/>:<SelectedRunnerArc onBypass={bypassMotion}/>:<RunnerScrollArc mode="trigger" onBypass={bypassMotion}/>)}</div><div className="sr-only"><p>{__site.t("Los indicadores del corredor presentan LDL, fructosamina y hs-CRP: colesterol «malo», glucosa e inflamación. Son ejemplos de los marcadores incluidos en el kit.")}</p><p>{__site.t("Recogida de muestra en casa y análisis en laboratorio. 13 biomarcadores para entender tus resultados y orientar tu siguiente paso.")}</p></div></section> : <section className="calm-hero"><img className="hero-runner-static" src={glowRunner.poster} alt={__site.t("Figura corriendo, reinterpretada en luz \u00E1mbar y azul")}/><h1 className="hero-static-title" aria-label={__site.t("Conoce tu salud.")}><HeroIntro width={640} height={256} style={{ position: 'absolute', left: 'var(--gutter)', top: 'var(--hero-intro-top)', width: 'calc(var(--hero-intro-size)*4.6)', height: 'var(--hero-intro-height)', fontSize: 'var(--hero-intro-size)' }}/><AnalogType text={__site.t("salud.")} width={640} height={256} style={{ position: 'absolute', right: 'var(--gutter)', top: 'var(--hero-salud-top)', width: 'var(--hero-salud-width)', height: 'auto', aspectRatio: '5 / 2' }}/></h1><HeroKitCta/></section>)}
 <ReportUnderstanding calm={calm} cinematic={hasArc&&!motionBypass&&!calm} fallbackAnchor/>
 <RangeProofSection/>
 <OpeningExample calm={calm}/>
 <div id="recogida-en-casa" className="collection-after-problem">
   {calm ? <TassoFilmSummary/> : <><TassoHomeVideo variant={tassoVariant}/><div className="sr-only"><TassoFilmTranscript/></div></>}
 </div>
 <StoryScenePassage kind="kit" calm={calm}/>
 <ResultsContent calm={calm}/>
 <SignalContent calm={calm}/>
 <EditorialContent calm={calm}/>
 <OfferContent />
 <BusinessFooter calm={calm} onCalmChange={v => { setCalm(v); window.scrollTo({ top: 0, behavior: 'instant' }); }}/>
 </main>;
}
