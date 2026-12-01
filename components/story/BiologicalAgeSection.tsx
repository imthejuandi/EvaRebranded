'use client';

import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {biologicalAgeCopy} from '@/lib/site-content/biological-age-copy';
import {businessLinks} from '@/lib/landing-content';
import {Arrow} from './Arrow';
import './biological-age-section.css';

export function BiologicalAgeSection() {
  const {locale,href}=useSiteLanguage(), c=biologicalAgeCopy[locale];

  return <section className="age-passage age-story" id="tu-evolucion" aria-labelledby="age-title" data-age-story>
    <div className="section-kicker">
      <span>{c.kicker}</span>
      <span className="age-availability" data-age-availability>{c.availability}</span>
    </div>
    <div className="age-heading">
      <h2 id="age-title">{c.headline[0]}<br/><em>{c.headline[1]}</em></h2>
      <div className="age-story-copy">
        <p className="age-story-intro">{c.intro}</p>
        <dl className="age-definitions">
          {c.definitions.map(definition=><div key={definition.id} data-age-measure={definition.id}>
            <dt>{definition.label}</dt>
            <dd>{definition.description}</dd>
          </div>)}
        </dl>
        <a className="age-method-link" href={href(`${businessLinks.science}#dos-lecturas`)} data-age-method-link>
          <span>{c.link}</span><Arrow/>
        </a>
      </div>
    </div>
    <figure className="age-dashboard-example" aria-labelledby="age-prototype-label" data-age-example>
      <div className="age-dashboard-art">
        <p className="age-dashboard-label" id="age-prototype-label">{c.exampleLabel}</p>
        <div className="age-dashboard-dial">
          <img src="/art/tasso-scroll/eva-dashboard.jpg" alt="" width="1296" height="780" loading="lazy" decoding="async"/>
        </div>
      </div>
      <figcaption className="age-dashboard-caption">
        <dl className="age-dashboard-key">
          <div>
            <dt>{c.definitions[0].label}</dt>
            <dd>{c.ageValue}<small>{c.ageDifference}</small></dd>
          </div>
          <div>
            <dt>{c.definitions[1].label}</dt>
            <dd>82/100</dd>
          </div>
        </dl>
        <p className="age-dashboard-note">{c.note}</p>
      </figcaption>
    </figure>
  </section>;
}
