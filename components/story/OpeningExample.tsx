'use client';

import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {businessLinks} from '@/lib/landing-content';
import {flowHref} from '@/lib/preview/policy';
import {starterSubscription} from '@/lib/site-content/starter-subscription';
import {uploadAllowance} from '@/lib/site-content/upload-allowance';
import {HomeUnderstanding} from '@/components/site/RestoredContent';
import {Arrow} from './Arrow';
import {GuidedResultStory} from './GuidedResultStory';

const openingOptions = {
  en: {
    start: 'Start with your results.',
    free: 'Upload up to five blood test reports in total as PDFs or photos. It’s free, with no card required.',
    interpretation: 'EVA explains your original values in plain language, using past results and blood-draw notes when available.',
    add: 'Add new measurements.',
    collection: 'Collect a sample at home and get 13 biomarkers measured each quarter so you can follow changes over time.',
  },
  es: {
    start: 'Empieza con tus resultados.',
    free: 'Sube hasta cinco informes de analíticas en total, en PDF o en foto. Es gratis y no necesitas tarjeta.',
    interpretation: 'EVA explica tus valores originales en lenguaje claro y, si están disponibles, tiene en cuenta tus resultados anteriores y las notas de la extracción.',
    add: 'Añade nuevas mediciones.',
    collection: 'Recoge una muestra en casa y mide 13 biomarcadores cada trimestre para seguir tu evolución.',
  },
} as const;

export function OpeningExample({calm}: {calm: boolean}) {
  const {locale, href, t} = useSiteLanguage();
  const copy = openingOptions[locale], kit = starterSubscription[locale];
  const free = flowHref(businessLinks.signup, {plan: 'free', returnTo: businessLinks.upload, reportId: null, invalidPlan: false});

  return <>
    <section className="biomarker-lab opening-example" aria-labelledby="markers-title">
      <div className="bio-layout">
        <GuidedResultStory calm={calm}/>
      </div>
    </section>
    <HomeUnderstanding calm={calm}/>
    <div className="biomarker-lab opening-bridge">
      <div className="bio-layout">
        <div id="opening-options" className="opening-options">
          <div>
            <h3>{copy.start}</h3>
            <p id="opening-free-allowance">{copy.free}</p>
            <p>{copy.interpretation}</p>
            <a className="text-link guided-start" href={href(free)} aria-describedby="opening-free-allowance">{t('Interpreta tus análisis previos')}<Arrow/></a>
          </div>
          <div>
            <h3>{copy.add}</h3>
            <p>{copy.collection}</p>
            <p>{kit.pricePerQuarter}. {kit.cancelAnytime} {uploadAllowance[locale].subscribed}</p>
            <a className="text-link" href={href(businessLinks.signup + '?plan=quarterly')}>{kit.kitAction}<Arrow/></a>
          </div>
        </div>
      </div>
    </div>
  </>;
}
