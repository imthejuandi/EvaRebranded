'use client';

import {EditorialReveal} from '@/components/engagement/EditorialReveal';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {healthStoryCopy} from '@/lib/site-content/health-story-copy';
import {DotNumber} from './DotNumber';
import './health-story-section.css';

/** The review rhythm follows the earlier examples about trends and context. */
export function HealthStorySection({calm=false}: {calm?:boolean}) {
  const {locale}=useSiteLanguage(), c=healthStoryCopy[locale];

  return <EditorialReveal as="section" id="una-perspectiva" className="context-passage health-story" aria-labelledby="health-rhythm-title" data-health-story duration={.55} offset={12}>
    <div className="health-rhythm" id="revision-trimestral" data-review-rhythm>
      <div className="health-rhythm-number" data-editorial-reveal>
        <DotNumber value="90" calm={calm}/>
        <p>{c.rhythm.numberLabel}</p>
      </div>
      <div className="health-rhythm-heading" data-editorial-reveal>
        <h2 id="health-rhythm-title">{c.rhythm.heading[0]}<br/><em>{c.rhythm.heading[1]}</em></h2>
        <p>{c.rhythm.intro}</p>
      </div>
      <div className="health-rhythm-timeline">
        <span className="health-rhythm-line" data-editorial-line aria-hidden="true"/>
        <ol className="health-rhythm-points" aria-label={locale==='es'?'Un ritmo orientativo de revisión':'A suggested review rhythm'}>
          {c.rhythm.points.map(point=><li key={point.month} data-review-month={point.month} data-editorial-reveal>
            <span className="health-rhythm-point" aria-hidden="true"/>
            <p className="health-rhythm-month">{locale==='es'?'MES':'MONTH'} {point.month}</p>
            <h3>{point.title}</h3>
            <p className="health-rhythm-detail">{point.body}</p>
          </li>)}
        </ol>
      </div>
    </div>
  </EditorialReveal>;
}
