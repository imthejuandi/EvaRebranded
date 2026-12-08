'use client';
import {starterSubscription} from '@/lib/site-content/starter-subscription';
import MethodInterpretation from './MethodInterpretation';
import MethodSystemsExample from './MethodSystemsExample';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {ArrowUpRight} from 'lucide-react';
import { ActionLink } from '@/components/site/Primitives';
import SampleToRecord from './SampleToRecord';
export const methodCopy = { es: {
        eyebrow: 'Cómo funciona',
        title: 'Una muestra. Toda una historia.',
        intro: 'Recogida de muestra en casa, análisis en laboratorio y tus resultados en un mismo lugar.',
        stageTitle: 'De tu casa a tus resultados.',
        stageIntro: 'Tú recoges la muestra. El laboratorio la analiza. EVA reúne los resultados para que puedas consultarlos.',
        stages: [
            { id: 'recogida', short: 'Recogida', place: 'En casa', title: 'Prepara tu muestra.', body: 'El kit incluye el dispositivo y sus instrucciones de recogida. Sigue las indicaciones del kit para cada paso.', detail: 'El dispositivo Tasso+ recoge la muestra. Esta ilustración explica el recorrido; las instrucciones de uso están en el kit.' },
            { id: 'envio', short: 'Envío', place: 'Camino al laboratorio', title: 'Tu muestra sigue su camino.', body: 'Prepara la muestra con el material de retorno y sigue las indicaciones de envío incluidas en el kit.', detail: 'La recogida de muestra en casa y el análisis en laboratorio son pasos distintos.' },
            { id: 'laboratorio', short: 'Laboratorio', place: 'Análisis de la muestra', title: 'Primero, una medición.', body: 'El laboratorio analiza la muestra y obtiene los valores de tus biomarcadores. Cada resultado tiene una unidad y un informe de origen.', detail: 'Los resultados estarán listos en dos días hábiles desde que el laboratorio reciba tu muestra.' },
            { id: 'resultados', short: 'Resultados', place: 'En tu cuenta EVA', title: 'Ahora puedes consultarlo.', body: 'Abre tu informe, explora cada biomarcador y encuentra la información que ayuda a entenderlo.', detail: 'EVA ofrece información educativa. No sustituye un diagnóstico ni la valoración de un profesional de salud.' },
        ],
        finalTitle: 'Tus resultados también pueden ser el comienzo.',
        finalBody: 'Explora un informe que ya tienes o empieza tu historial con el kit en casa.',
        imageAlt: 'Una pausa después de nadar, entre luz cálida y sombras azules',
    } };
function useMethodCopy() {
    const site = useSiteLanguage();
    const w = (es: string,en: string) => site.locale === 'en' ? en : es;
    const base = methodCopy.es;
    return { ...base, w,
        stageTitle: w('Así funciona el kit en casa.', 'How the home kit works.'),
        stages: base.stages.map((stage, i) => ({...stage, ...[
          {body:w('Usa el dispositivo Tasso+ para tomar una pequeña muestra de sangre en casa.', 'Use the Tasso+ device to collect a small blood sample at home.'), detail:w('Sigue las instrucciones incluidas en el kit.', 'Follow the instructions in the kit.')},
          {body:w('Prepara la muestra y devuélvela en el sobre prepagado del kit.', 'Prepare your sample and send it back in the prepaid envelope included in the kit.'), detail:w('Sigue las indicaciones de retorno del kit.', 'Follow the return instructions in the kit.')},
          {body:w('El laboratorio mide los biomarcadores incluidos en tu panel.', 'The lab measures the biomarkers included in your panel.'), detail:w('Tus resultados estarán listos en un plazo de dos días hábiles desde que el laboratorio reciba la muestra. El envío no cuenta.', 'Your results will be ready within two business days of the lab receiving your sample. Shipping time is separate.')},
          {body:w('Tu informe aparece en EVA. Puedes abrir cada resultado y elegir cómo quieres leer su explicación.', 'Your report appears in EVA. Open a result and choose how you’d like its explanation presented.'),detail:w('A continuación puedes explorar un informe de ejemplo.', 'Explore a sample report below.')}
        ][i]})),
    };
}
function ReportExample() {
    const {w}=useMethodCopy();
    return <section className="method-report-section" aria-labelledby="method-report-heading">
      <div className="eva-inner">
        <div className="method-section-heading">
          <h2 id="method-report-heading">{w('Abre tu informe. Encuentra el detalle.','Open your report. Find the detail.')}</h2>
          <p>{w('Mira el EVA Score del ejemplo y las explicaciones de sus resultados.','See the example EVA Score and the explanations behind its results.')}</p>
        </div>
        <MethodSystemsExample/>
      </div>
    </section>;
}
function QuarterlyChoices() {
    const site = useSiteLanguage();
    const w = (es: string, en: string) => site.locale === 'en' ? en : es;
    return <section className="eva-inner method-quarterly" aria-labelledby="method-comparison-heading">
      <header className="method-quarterly-head">
        <div>
          <p className="eva-kicker">{w('SUSCRIPCIÓN TRIMESTRAL', 'QUARTERLY SUBSCRIPTION')}</p>
          <h2 id="method-comparison-heading">{w('Cada trimestre, tú eliges qué mirar.', 'Each quarter, you choose what to measure.')}</h2>
        </div>
        <p>{w(
          'Tu primer trimestre empieza con el panel base. Después puedes elegir qué medir según lo que quieras saber.',
          'Your first quarter starts with the base panel. After that, you can choose what to measure based on what you want to learn.',
        )}</p>
      </header>
      <ul className="method-quarterly-paths" role="list" aria-label={w('Opciones para los siguientes trimestres', 'Choices for later quarters')}>
        <li data-quarter-path="repeat">
          <svg className="method-quarterly-mark" viewBox="0 0 64 28" width="64" height="28" fill="none" aria-hidden="true" focusable="false">
            <path d="M13 14H51"/><circle cx="9" cy="14" r="4"/><circle cx="55" cy="14" r="4"/>
          </svg>
          <h3>{w('Sigue un cambio.', 'Track a change.')}</h3>
          <p>{w(
            'Repite el panel base para ver qué cambió desde la última prueba. EVA reúne los resultados del mismo biomarcador cuando las mediciones se pueden comparar.',
            'Repeat the base panel to see what changed since your last test. EVA brings together results for the same biomarker when the measurements can be compared.',
          )}</p>
        </li>
        <li data-quarter-path="switch">
          <svg className="method-quarterly-mark" viewBox="0 0 64 28" width="64" height="28" fill="none" aria-hidden="true" focusable="false">
            <path d="M13 14H34M34 14C42 14 40 6 51 6M34 14C42 14 40 22 51 22"/><circle cx="9" cy="14" r="4"/><circle cx="55" cy="6" r="4"/><circle cx="55" cy="22" r="4"/>
          </svg>
          <h3>{w('Explora algo nuevo.', 'Explore something new.')}</h3>
          <p>{w(
            'Cambia a otro panel disponible para medir algo que el panel base no cubre. Si es la primera vez que mides un biomarcador, ese resultado se convierte en tu punto de partida.',
            'Switch to another available panel to measure something the base panel does not cover. If it’s your first time measuring a biomarker, that result becomes your starting point.',
          )}</p>
        </li>
      </ul>
      <div className="method-quarterly-foot">
        <p className="method-quarterly-history">{w(
          'Cambies o no de panel, tus resultados anteriores siguen en tu historial.',
          'Whether or not you switch panels, your past results stay in your history.',
        )}</p>
        <div className="method-quarterly-terms">
          <p>{w('Consulta la disponibilidad y el precio antes de cambiar.', 'Check availability and price before switching.')}</p>
          <a href={site.href('/es/pricing#pricing-specialty-heading')}>{w('Ver paneles especializados', 'See specialist panels')}</a>
        </div>
      </div>
    </section>;
}
export default function MethodPage() {
    const __site = useSiteLanguage();
    const copy = useMethodCopy();
    const kit = starterSubscription[__site.locale];
    return <div className="page-method" data-method-direction="a">
    <section className="eva-inner method-journey" aria-labelledby="method-journey-heading">
      <header id="method-heading" className="method-journey-opening">
        <h1 id="method-journey-heading">{copy.stageTitle}</h1>
        <a href={__site.href("/es/upload")} className="eva-text-link">{copy.w('¿Ya tienes un análisis? Súbelo gratis', 'Already have a lab report? Upload it for free')}<ArrowUpRight size={17} aria-hidden="true"/></a>
      </header>
      <SampleToRecord stages={copy.stages}/>
    </section>
    <ReportExample/>
    <MethodInterpretation />
    <QuarterlyChoices />
    <section className="eva-inner method-final" aria-labelledby="method-final-heading">
      <figure className="method-final-image"><img src="/art/editorial/after-swim-1200.webp" srcSet="/art/editorial/after-swim-600.webp 600w, /art/editorial/after-swim-1200.webp 1200w" sizes="(max-width: 760px) calc(100vw - 40px), 48vw" alt={__site.t(copy.imageAlt)} loading="lazy" decoding="async" width="1200" height="1607"/><figcaption>{__site.t("La vida sigue. T\u00FA tambi\u00E9n.")}</figcaption></figure>
      <div className="method-final-copy"><h2 id="method-final-heading">{__site.t(copy.finalTitle)}</h2><p>{__site.t(copy.finalBody)}</p><ActionLink href={__site.href("/es/upload")}>{__site.t("Explorar con un informe")}</ActionLink><a className="eva-text-link" href={__site.href("/es/pricing")}>{__site.t("Explorar la suscripción al kit")}<ArrowUpRight size={17} aria-hidden="true"/></a>
        <small className="method-kit-terms">{copy.w('Kit inicial de 13 biomarcadores', '13 biomarkers in the starter kit')} · {kit.pricePerQuarter}. {kit.cancelAnytime}</small><a className="method-specialty-link" href={__site.href("/es/pricing#pricing-specialty-heading")}>{__site.t("Explorar perfiles especializados")}<ArrowUpRight size={15} aria-hidden="true"/></a></div>
    </section>
  </div>;
}
