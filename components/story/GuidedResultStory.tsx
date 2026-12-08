'use client';

import {useEffect, useRef, useState} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {alexFocusReading, alexExampleOptimalUpper, alexStoryCopy, alexStoryReadings, formatAlexReadingId, formatAlexValue} from '@/lib/site-content/alex-story-copy';
import {resultExplanationCopy} from '@/lib/site-content/result-explanation-copy';
import {DotNumber} from './DotNumber';
import {Arrow} from './Arrow';
import {EmphasizedText} from './EmphasizedText';
import './guided-result-story.css';

const levels = ['simple', 'advanced'] as const;
type AlexLevel = (typeof levels)[number];

const history = alexStoryReadings.filter(reading => reading.id <= alexFocusReading.id);
const previous = history[history.length - 2];
const historyPoints = history.map((reading, index) => ({
  ...reading,
  x: 16 + index * 448 / (history.length - 1),
  y: 64 - reading.value / 3 * 60,
}));
const historyPath = historyPoints.map((point, index) => `${index ? 'L' : 'M'}${point.x} ${point.y}`).join(' ');

export function GuidedResultStory({calm = false}: {calm?: boolean}) {
  const {locale} = useSiteLanguage();
  const c = alexStoryCopy[locale], explanation = resultExplanationCopy[locale], headline = explanation.headline;
  const [level, setLevel] = useState<AlexLevel>('simple');
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false), [motionReady, setMotionReady] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const value = formatAlexValue(alexFocusReading.value, locale);
  const optimalLimit = c.optimalLimit.replace('{value}', formatAlexValue(alexExampleOptimalUpper, locale));

  useEffect(() => {
    setReady(true);
    const element = root.current;
    if (calm || matchMedia('(prefers-reduced-motion: reduce)').matches || !element || !('IntersectionObserver' in window)) {
      setEntered(true);
      return;
    }
    setMotionReady(true);
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, {threshold: .1});
    observer.observe(element);
    return () => observer.disconnect();
  }, [calm]);

  function choose(next: string) {
    if ((next === 'simple' || next === 'advanced') && next !== level) {
      setLevel(next);
      setAnnouncement(`${c.question} ${c.paragraphs[next]}`);
    }
  }

  return <div ref={root} id="alex-story" className="guided-result-story" tabIndex={-1} aria-labelledby="markers-title" aria-describedby={alexFocusReading.workout ? 'alex-workout-note alex-example-disclosure' : 'alex-example-disclosure'} data-depth={level} data-entered={entered} data-motion-ready={motionReady} data-calm={calm} onFocusCapture={() => setEntered(true)}>
    <div className="guided-story-intro" id="kit-explanation-preview">
      <header className="guided-feature-heading"><h2 id="markers-title">{headline[0]}<br/><em>{headline[1]}</em></h2><p className="proof-section-lead">{explanation.intro}</p></header>
      <div className="guided-preference" hidden={!ready}>
        <label htmlFor="alex-language">{c.languageLabel}</label>
        <div className="guided-language-picker">
          <select id="alex-language" value={level} onChange={event => choose(event.target.value)} aria-controls="alex-interpretation">
            {levels.map(depth => <option key={depth} value={depth}>{c.levels[depth]}</option>)}
          </select>
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
      </div>
    </div>
    <div className="guided-story-result">
      <div className="guided-instrument bio-glass">
        <span className="guided-light" aria-hidden="true"/>
        <div className="guided-evidence">
          <div className="guided-marker">
            <h3>hs-CRP</h3>
            <p className="guided-case-label">Alex · {c.reading} {formatAlexReadingId(alexFocusReading.id)}</p>
          </div>
          <p className="guided-value" data-value={alexFocusReading.value}>
            <span className="sr-only">{value} mg/L</span>
            <span aria-hidden="true"><DotNumber value={value} density="coarse" calm={calm || !entered}/><small>mg/L</small></span>
          </p>
        </div>
        <div className="guided-reading-summary">
          <p className="guided-optimal" data-optimal-upper={alexExampleOptimalUpper}><strong>{c.optimalStatus}</strong><span>{optimalLimit}</span></p>
          <p className="guided-prior"><span>{c.previous}</span><strong>{formatAlexValue(previous.value, locale)} mg/L</strong></p>
        </div>
        <div id="alex-interpretation" className="guided-prose-stack">
          <h4 className="proof-explanation-title">{c.question}</h4>
          <div className="guided-prose-choices">
            {levels.map(depth => <p key={depth} className="proof-explanation-copy" data-active={depth === level} aria-hidden={depth !== level}>
              <EmphasizedText text={c.paragraphs[depth]} emphasis={c.paragraphEmphasis[depth]} breakAfter={c.paragraphBreakAfter[depth]}/>
            </p>)}
          </div>
        </div>
        <details className="guided-evidence-details">
          <summary><span>{c.detailsLabel}</span><Arrow direction="down"/></summary>
          <div className="guided-report-context">
            <div className="guided-context">
              <p><span>{c.contextTitle}</span><small>{c.contextSource}</small></p>
              <ul>{c.contextNotes.map(note => <li key={note}>{note}</li>)}</ul>
            </div>
            <div className="guided-history">
              <p>{c.history}<span>mg/L</span></p>
              <svg viewBox="0 0 480 70" aria-hidden="true" preserveAspectRatio="none">
                <path d={historyPath} pathLength="1"/>
                {historyPoints.map(point => <circle key={point.id} cx={point.x} cy={point.y} r={point.id === alexFocusReading.id ? 4 : 3}/>)}
              </svg>
              <div className="guided-history-values">{history.map(reading => <span key={reading.id} data-reading={reading.id}>
                <span className="sr-only">{c.reading} {formatAlexReadingId(reading.id)}, {formatAlexValue(reading.value, locale)} mg/L</span>
                <span aria-hidden="true"><DotNumber value={formatAlexValue(reading.value, locale)} density="coarse" calm active={false}/></span>
              </span>)}</div>
            </div>
          </div>
        </details>
        <span className="sr-only" role="status" aria-atomic="true">{announcement}</span>
      </div>
      <div className="guided-example-notes">
        {alexFocusReading.workout && <p className="guided-workout" id="alex-workout-note"><em>{c.workout}</em></p>}
        <p className="guided-disclosure" id="alex-example-disclosure">{c.disclosure}</p>
      </div>
    </div>
  </div>;
}
