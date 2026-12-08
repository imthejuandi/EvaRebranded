'use client';

import {useState} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {alexFocusReading, alexStoryCopy, alexStoryReadings, formatAlexReadingId, formatAlexValue} from '@/lib/site-content/alex-story-copy';
import {trendStoryCopy} from '@/lib/site-content/trend-story-copy';
import {businessLinks} from '@/lib/landing-content';
import {Arrow} from './Arrow';
import {DotNumber} from './DotNumber';
import {EmphasizedText} from './EmphasizedText';
import './guided-result-story.css';
import './trend-story-section.css';

const modes = ['focus', 'history'] as const;
const ticks = [0, 1, 2, 3];
const plotY = (value: number) => 236 - value * 68;
const points = alexStoryReadings.map((reading, index) => ({
  ...reading,
  x: 56 + index * 224,
  y: plotY(reading.value),
}));
const focusPoint = points.find(point => point.id === alexFocusReading.id)!;
const latestReading = alexStoryReadings[alexStoryReadings.length - 1];
const historyPath = points.map((point, index) => `${index ? 'L' : 'M'}${point.x} ${point.y}`).join(' ');

export function TrendStorySection({calm = false}: {calm?: boolean}) {
  const {locale, href} = useSiteLanguage();
  const c = trendStoryCopy[locale];
  const alex = alexStoryCopy[locale];
  const focusId = formatAlexReadingId(alexFocusReading.id);
  const focusLabel = `${alex.reading} ${focusId}`;
  const interpretations = {
    focus: c.interpretations.focus,
    history: c.interpretations.history(formatAlexReadingId(latestReading.id), focusId),
  };
  const focusValue = formatAlexValue(alexFocusReading.value, locale);
  const [announcement, setAnnouncement] = useState('');

  return <section className="trend-story" id="por-que-eva" aria-labelledby="por-que-eva-title" aria-describedby="trend-example-disclosure" data-trend-story data-trend-calm={calm}>
    <header className="trend-story-heading">
      <h2 id="por-que-eva-title">{c.heading[0]}<br/><em>{c.heading[1]}</em></h2>
      <p className="proof-section-lead">{c.lead.map(part => part.emphasis ? <strong key={part.text}>{part.text}</strong> : part.text)}</p>
    </header>
    <div className="trend-story-result">
    <div className="trend-instrument guided-instrument bio-glass">
      <div className="trend-instrument-head">
        <div className="trend-instrument-title">
          <h3>hs-CRP <span className="trend-focus-label">{focusLabel}</span></h3>
        </div>
        <p className="trend-focus-value guided-value" data-trend-focus-value={alexFocusReading.value}>
          <span className="sr-only">{focusValue} mg/L</span>
          <span aria-hidden="true"><DotNumber value={focusValue} density="coarse" calm active={false}/><small>mg/L</small></span>
        </p>
      </div>
      <fieldset className="trend-view-controls bio-views">
        <legend className="sr-only">{c.viewLabel}</legend>
        {modes.map(mode => <label key={mode} data-trend-choice={mode}>
          <input type="radio" name="trend-view" value={mode} defaultChecked={mode === 'focus'}
            aria-controls="trend-story-chart trend-story-interpretation" data-trend-control={mode}
            onChange={() => setAnnouncement(interpretations[mode])}/>
          <span>
            <svg className="trend-selection-check" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {mode === 'history' && <svg className="trend-history-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m3 13 4.5-3 4.5-5 5 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>{[[3,13],[7.5,10],[12,5],[17,12]].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="1.5" fill="currentColor"/>)}</svg>}
            {c.controls[mode]}
          </span>
        </label>)}
      </fieldset>
      <div className="trend-evidence-grid" id="trend-story-chart">
        <div className="trend-plot" aria-hidden="true" data-trend-axis-min="0" data-trend-axis-max="3">
          <svg viewBox="0 0 800 260" preserveAspectRatio="none">
            {ticks.map(tick => <path key={tick} className="trend-grid-line" d={`M56 ${plotY(tick)}H752`} vectorEffect="non-scaling-stroke"/>)}
            <path className="trend-focus-rule" d={`M${focusPoint.x} 18V236`} vectorEffect="non-scaling-stroke"/>
            <path className="trend-history-trace" d={historyPath} vectorEffect="non-scaling-stroke" data-trend-trace/>
          </svg>
          <div className="trend-axis-labels">{ticks.map(tick => <span key={tick} style={{top: `${plotY(tick) / 260 * 100}%`}}>{tick}</span>)}</div>
          {points.map(point => {
            const focused = point.id === alexFocusReading.id;
            return <span key={point.id} className={focused ? 'trend-focus-point' : 'trend-history-point'}
              style={{left: `${point.x / 800 * 100}%`, top: `${point.y / 260 * 100}%`}}
              data-trend-focus-point={focused || undefined} data-trend-point-value={point.value}/>;
          })}
        </div>
        <ol className="trend-reading-labels" role="list" aria-label={c.chartLabel}>
          {points.map(point => <li key={point.id} style={{left: `${point.x / 800 * 100}%`}}
            data-trend-reading={point.id} data-history-reading={point.id !== alexFocusReading.id}>
            <span className="trend-reading-id"><span className="sr-only">{alex.reading} </span>{formatAlexReadingId(point.id)}</span>{' '}
            <strong>{formatAlexValue(point.value, locale)}<span className="sr-only"> mg/L</span></strong>
          </li>)}
        </ol>
      </div>
      <div className="trend-insight" id="trend-story-interpretation">
        <h4 className="proof-explanation-title">{c.interpretationTitle}</h4>
        <div className="trend-interpretations">
          {modes.map(mode => <p key={mode} className="trend-interpretation proof-explanation-copy" data-trend-interpretation={mode}>
            <EmphasizedText text={interpretations[mode]} emphasis={c.interpretationEmphasis[mode]}/>
          </p>)}
        </div>
      </div>
      <details className="trend-context-details">
        <summary><span>{c.detailsLabel}</span><Arrow direction="down"/></summary>
        <aside className="trend-context" aria-labelledby="trend-context-title" data-trend-context>
          <p id="trend-context-title">{alex.contextTitle} · {focusLabel}<span>{alex.contextSource}</span></p>
          <ul>{alex.contextNotes.map(note => <li key={note}>{note}</li>)}</ul>
          <p className="trend-context-limit" data-trend-limit>{alex.limit}</p>
        </aside>
        <a className="trend-method-link" href={href(`${businessLinks.science}#science-comparison-title`)} data-trend-method>{c.methodLink}<Arrow/></a>
      </details>
      <span className="sr-only" role="status" aria-atomic="true" data-trend-announcement>{announcement}</span>
    </div>
    <p className="guided-disclosure trend-disclosure" id="trend-example-disclosure" data-trend-disclosure>{c.disclosure}</p>
    </div>
  </section>;
}
