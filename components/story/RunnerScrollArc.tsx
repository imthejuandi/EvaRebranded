'use client';

import {useEffect, useRef, useState} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import './runner-scroll-arc.css';

const base = '/art/runner-scroll';
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const step = (n: number, start: number, end: number) => {
  const t = clamp((n - start) / (end - start));
  return t * t * (3 - 2 * t);
};

function seek(video: HTMLVideoElement, progress: number) {
  if (video.readyState < 2 || video.seeking || !Number.isFinite(video.duration)) return;
  const target = progress * Math.max(0, video.duration - 1 / 24);
  if (Math.abs(video.currentTime - target) >= 1 / 36) video.currentTime = target;
}

export function RunnerScrollArc() {
  const {locale} = useSiteLanguage();
  const copy = reportUnderstanding[locale];
  const layer = useRef<HTMLDivElement>(null);
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);
  const report = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<'desktop' | 'mobile' | null>(null);
  useEffect(() => {
    const breakpoint = matchMedia('(max-width: 720px)');
    const update = () => setFormat(breakpoint.matches ? 'mobile' : 'desktop');
    update();
    breakpoint.addEventListener('change', update);
    return () => breakpoint.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!format || !layer.current || !a.current || !b.current || !report.current) return;
    const el = layer.current, approach = a.current, light = b.current, evidence = report.current;
    const root = el.closest<HTMLElement>('.opening-runner');
    const stage = el.parentElement;
    if (!root || !stage) return;
    let raf = 0, last = -1, lastAccessible = false, lastQuestion = false;
    let missedA = false, missedB = false;
    const set = (name: string, value: number) => el.style.setProperty(name, value.toFixed(4));
    const update = () => {
      raf = 0;
      if (document.hidden) return;
      const h = stage.clientHeight || 1;
      const p = Math.max(0, Math.min(1.92, -root.getBoundingClientRect().top / h));
      const first = clamp((p - .10) / .79);
      const second = clamp((p - 1.04) / .77);
      if (Math.abs(p - last) > .00005) {
        set('--arc-show', step(p, .035, .20));
        set('--arc-title', step(p, .64, .88) * (1 - step(p, 1.12, 1.36)));
        set('--arc-data', step(p, 1.24, 1.55));
        set('--arc-a', 1 - step(p, 1.02, 1.12));
        set('--arc-b', step(p, 1.02, 1.12));
        set('--arc-still', step(p, .85, .9));
        set('--arc-final', step(p, 1.74, 1.83));
        set('--arc-mobile-height', .76 - .26 * step(p, .20, .87));
        set('--arc-row-1', step(p, 1.38, 1.60));
        set('--arc-row-2', step(p, 1.49, 1.75));
        const showEvidence = p >= 1.44, showQuestion = p >= .76 && p < 1.36;
        if (showEvidence !== lastAccessible) {
          evidence.inert = !showEvidence;
          evidence.setAttribute('aria-hidden', String(!showEvidence));
          lastAccessible = showEvidence;
        }
        if (showQuestion !== lastQuestion) {
          el.querySelector('.runner-arc-question')?.setAttribute('aria-hidden', String(!showQuestion));
          lastQuestion = showQuestion;
        }
        el.dataset.arcBeat = p >= 1.8 ? 'evidence' : p > 1.04 ? 'backlight' : p >= .89 ? 'question' : p > .04 ? 'approach' : 'hero';
        el.dataset.arcProgress = p.toFixed(3);
        last = p;
      }
      // Separate native H.264 tracks: short GOPs, bounded seeks, one update per
      // browser paint. While an old seek is pending, remember only the latest scroll.
      if (p > .035 && p < 1.13 && !missedA) seek(approach, first);
      if (p > 1.00 && !missedB) seek(light, second);
      el.dataset.arcMediaPosition = [approach.currentTime, light.currentTime].map(t => t.toFixed(2)).join("/");
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const readyA = () => {el.dataset.arcApproachReady = 'true'; schedule();};
    const readyB = () => {el.dataset.arcLightReady = 'true'; schedule();};
    const errorA = () => {missedA = true; el.dataset.arcApproachReady = 'false';};
    const errorB = () => {missedB = true; el.dataset.arcLightReady = 'false';};
    evidence.inert = true;
    el.dataset.arcApproachReady = 'false';
    el.dataset.arcLightReady = 'false';
    approach.addEventListener('loadeddata', readyA);
    light.addEventListener('loadeddata', readyB);
    approach.addEventListener('error', errorA);
    light.addEventListener('error', errorB);
    approach.addEventListener('seeked', schedule);
    light.addEventListener('seeked', schedule);
    if (approach.readyState >= 2) readyA();
    if (light.readyState >= 2) readyB();
    const observer = new ResizeObserver(schedule);
    observer.observe(stage);
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('pageshow', schedule);
    document.addEventListener('visibilitychange', schedule);
    schedule();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pageshow', schedule);
      document.removeEventListener('visibilitychange', schedule);
      approach.removeEventListener('loadeddata', readyA);
      light.removeEventListener('loadeddata', readyB);
      approach.removeEventListener('error', errorA);
      light.removeEventListener('error', errorB);
      approach.removeEventListener('seeked', schedule);
      light.removeEventListener('seeked', schedule);
    };
  }, [format]);

  const file = (image: string, extension = 'webp') => format ? `${base}/${image}-${format}.${extension}` : undefined;

  return <div className="runner-arc" ref={layer} data-arc-beat="hero">
    <div className="runner-arc-visual" aria-hidden="true">
      <div className="runner-arc-approach">
        <img alt="" src={file('entry')}/>
        <video ref={a} src={file('approach', 'mp4')} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback/>
        <img className="runner-arc-settle" alt="" src={file('portrait')}/>
      </div>
      <div className="runner-arc-backlight">
        <img alt="" src={file('portrait')}/>
        <video ref={b} src={file('light', 'mp4')} preload="auto" muted playsInline disablePictureInPicture disableRemotePlayback/>
        <img className="runner-arc-backlight-end" alt="" src={file('backlight')}/>
      </div>
    </div>
    <div className="runner-arc-copy">
      <h2 className="runner-arc-question" aria-hidden="true">
        {locale === 'es' ? <>¿Qué significa<br/>estar «sano»</> : copy.heading[0]} <em>{copy.heading[1]}</em>
      </h2>
      <div className="runner-arc-evidence" ref={report} aria-hidden="true">
        <p className="runner-arc-kicker">{copy.heading.join(' ')}</p>
        <h2>{copy.takeaway}</h2>
        <p className="runner-arc-lead">{copy.lead}</p>
        <ul>
          {copy.statistics.map((stat, index) => <li key={stat.value} data-arc-row={index + 1}>
            <span className="runner-arc-value">{stat.value}</span>
            <div>
              <p>{stat.text}</p>
              <a href={stat.sourceHref} aria-label={stat.sourceDescription}>{stat.sourceLabel}</a>
            </div>
          </li>)}
        </ul>
        <p className="runner-arc-source">{copy.sourceContext}</p>
      </div>
    </div>
  </div>;
}
