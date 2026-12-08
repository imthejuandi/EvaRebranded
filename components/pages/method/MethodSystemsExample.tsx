'use client';

import {useId, useState} from 'react';
import CampoActions from '@/components/pages/dashboard/actionables/CampoActions';
import {reportActionables} from '@/components/pages/dashboard/actionables/report-actionables';
import type {Report, ReportActionStep} from '@/lib/preview/model';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {createFixture, sampleMarkers} from '@/lib/preview/fixtures';
import {ScoreOrb} from '@/components/pages/dashboard/score-orb/ScoreOrb';
import type {OrbMarker} from '@/components/pages/dashboard/score-orb/orb-model';
import {methodReportCopy} from './methodReportCopy';
import './method-systems-example.css';

const newMarkerNames: Readonly<Record<string, readonly [string, string]>> = {
  hscrp: ['PCR ultrasensible (hs-CRP)', 'High-sensitivity CRP (hs-CRP)'],
  hba1c: ['Hemoglobina A1c (HbA1c)', 'Hemoglobin A1c (HbA1c)'],
  hdl: ['Colesterol HDL', 'HDL cholesterol'],
  ldl: ['Colesterol LDL', 'LDL cholesterol'],
  'vitamin-d': ['Vitamina D (25-OH)', 'Vitamin D (25-OH)'],
  tsh: ['Hormona estimulante de la tiroides (TSH)', 'Thyroid-stimulating hormone (TSH)'],
};
type Reference = readonly [es: string, en: string, url: string];
const actionSources: Record<'kidney'|'lipids'|'vitamin-d', readonly Reference[]> = {
  kidney: [
    ['Estudio · Función renal a largo plazo','Study · Long-term kidney function','https://pubmed.ncbi.nlm.nih.gov/24004120/'],
    ['Estudio · Creatinina y cistatina C','Study · Creatinine and cystatin C','https://pubmed.ncbi.nlm.nih.gov/34554658/'],
    ['Metaanálisis · Creatina','Meta-analysis · Creatine','https://doi.org/10.1186/s12882-025-04558-6'],
    ['KDIGO · Filtración renal','KDIGO · Kidney filtration','https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=37'],
  ],
  lipids: [
    ['Estudio · Exposición al LDL con los años','Study · LDL exposure over time','https://pubmed.ncbi.nlm.nih.gov/34550307/'],
    ['Ensayo · Grasas saturadas e insaturadas','Trial · Saturated and unsaturated fats','https://pubmed.ncbi.nlm.nih.gov/26016869/'],
    ['Metaanálisis · Fibra soluble','Meta-analysis · Soluble fiber','https://pubmed.ncbi.nlm.nih.gov/36796439/'],
    ['Guías ESC/EAS · Perfil de lípidos','ESC/EAS guidelines · Lipid profile','https://academic.oup.com/eurheartj/article/46/42/4359/8234482'],
  ],
  'vitamin-d': [
    ['Estudio · Vitamina D y fracturas','Study · Vitamin D and fractures','https://pubmed.ncbi.nlm.nih.gov/25920689/'],
    ['Metaanálisis · Alimentos fortificados','Meta-analysis · Fortified foods','https://pubmed.ncbi.nlm.nih.gov/34308818/'],
    ['Endocrine Society','Endocrine Society','https://www.endocrine.org/clinical-practice-guidelines/vitamin-d-for-prevention-of-disease'],
  ],
};

// A separate educational case: its declared context explains the copy, not a score calculation.
const baseReport = createFixture('ready', new Date('2026-06-12T12:00:00Z')).reports.find(item => item.id === 'demo-junio')!;
const creatinine = baseReport.markerValues!.creatinine;
const report: Report = {
  ...baseReport,
  id: 'method-demo-junio',
  actionSteps: undefined,
  reading: undefined,
  context: {
    ...baseReport.context!,
    versionId: 'method-demo-junio-context-1',
    durable: {...baseReport.context!.durable, supplements: 'creatine'},
  },
  markerValues: {
    ...baseReport.markerValues,
    creatinine: {
      ...creatinine, value: 1.24, reported_value: 1.24, reported_unit: creatinine.unit,
      zone: 'above_optimal', interpretation: null, interpretation_es: null, interpretationVariants: undefined,
    },
  },
};

const {results: actionResults} = reportActionables(report);
const actionLabels = {ldl: 'LDL', apob: 'ApoB'};
const exampleActions: ReportActionStep[] = methodReportCopy.es.actions.map((action, index) => ({
  id: `method-next-step-${index+1}`, lab_result_id: report.id, priority: index+1,
  category: ['context', 'nutrition', 'medical'][index], status: 'pending',
  title_es: action.title, description_es: [action.meaning, action.help].join("\n\n"),
  title: methodReportCopy.en.actions[index].title, description: [methodReportCopy.en.actions[index].meaning, methodReportCopy.en.actions[index].help].join("\n\n"),
  related_biomarker_keys: [...action.keys],
}));

const english: Record<string, string> = {
  'Insulina en ayunas': 'Fasting insulin', 'Triglicéridos': 'Triglycerides', 'Ferritina': 'Ferritin',
  'Vitamina D': 'Vitamin D', 'Vitamina B12': 'Vitamin B12', 'Creatinina': 'Creatinine',
  'Ácido úrico': 'Uric acid',
};

const readings = sampleMarkers.flatMap((marker) => {
  const row = report.markerValues?.[marker.key];
  if (!row || !report.markerKeys.includes(marker.key)) return [];
  return [{
    key: marker.key, name: marker.name, category: marker.category, value: row.value, unit: row.unit,
    zone: row.zone ?? 'unclassified', optimalLow: row.optimal_low, optimalHigh: row.optimal_high,
  }];
});

export default function MethodSystemsExample() {
  const {locale} = useSiteLanguage();
  const w = (es: string, en: string) => locale === 'en' ? en : es;
  const id = useId();
  const copy = methodReportCopy[locale];
  const [showScore, setShowScore] = useState(false);
  const [summaryLevel, setSummaryLevel] = useState<"beginner"|"advanced">("beginner");
  const [stepIndex, setStepIndex] = useState(0);
  const [stepDirection, setStepDirection] = useState<1|-1>(1);
  const selectedCopy = copy.actions[stepIndex];
  const selectStep = (id: string) => {
    const index = exampleActions.findIndex(action => action.id === id);
    if (index < 0 || index === stepIndex) return;
    setStepDirection(index > stepIndex ? 1 : -1);
    setStepIndex(index);
  };
  const orbMarkers: OrbMarker[] = readings.map(marker => ({
    ...marker,
    name: newMarkerNames[marker.key]?.[locale === 'es' ? 0 : 1] ??
      (locale === 'en' ? english[marker.name] ?? marker.name : marker.name),
  }));
  const date = new Intl.DateTimeFormat(locale, {
    day:'numeric', month:'long', year:'numeric', timeZone:'UTC',
  }).format(new Date(report.date));

  return <article className="method-systems-example" aria-labelledby={`${id}-title`}>
    <header className="method-systems-head">
      <div><p>{w('DATOS FICTICIOS', 'FICTIONAL DATA')}</p><h3 id={`${id}-title`}>{w('Tu firma biológica.', 'Your biological signature.')}</h3></div>
      <span>{date}</span>
    </header>
    <div className="method-systems-grid">
      <div className="method-systems-orb health-signature">
        <ScoreOrb markers={orbMarkers} age={null} score={report.longevityScore ?? null} chronologicalAge={null}
          locale={locale} unavailable={w('No disponible','Unavailable')} detail={showScore ? 'score' : null}
          detailId={`${id}-score`} scoreOnly onExplain={() => setShowScore(current => !current)}
          onMarkerSelect={() => setShowScore(false)}
          exampleReading={{
            rangeLabel: w('Rango EVA del ejemplo', 'Example EVA range'),
            interpretations: copy.interpretations,
          }}/>
        <p className="method-systems-score-note" id={`${id}-score`} hidden={!showScore}>
          {w('El EVA Score de ejemplo resume esta lectura en una escala de 1 a 100. No representa un porcentaje de salud.', 'The example EVA Score summarizes this reading on a 1 to 100 scale. It does not represent a percentage of health.')}
        </p>
      </div>
      <section className="method-report-summary" aria-labelledby={`${id}-overview`}>
        <h4 id={`${id}-overview`}>{w('Lo que cuenta tu informe', 'What your report shows')}</h4>
        <fieldset className="method-summary-preference">
          <legend>{w('Nivel de detalle', 'Reading level')}</legend>
          <div className="method-summary-options">
            {(['beginner','advanced'] as const).map(level => (
              <label key={level}>
                <input type="radio" name={`${id}-summary-level`} value={level}
                  checked={summaryLevel === level} onChange={() => setSummaryLevel(level)} aria-controls={`${id}-summary-reading`}/>
                <span>{level === 'beginner' ? w('Principiante','Beginner') : w('Avanzado','Advanced')}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div id={`${id}-summary-reading`} className="method-summary-reading" aria-live="polite" aria-atomic="true">
          {copy.wholePanelSummary[summaryLevel].map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
      </section>
    </div>
    <section id="method-next-steps" className="method-report-actions" aria-labelledby={`${id}-actions`}>
      <h4 id={`${id}-actions`}>{w('De la lectura al siguiente paso', 'From reading to the next step')}</h4>
      <p>{w('Qué significa cada resultado y qué puede ayudar en general.', 'What each result means and what can generally help.')}</p>
      <CampoActions actions={exampleActions} selectedId={exampleActions[stepIndex].id}
        onSelect={selectStep} onEvidence={()=>{}} direction={stepDirection}
        labels={{...actionLabels, creatinine: w('Creatinina','Creatinine'), 'vitamin-d': w('Vitamina D','Vitamin D')}} results={actionResults}
        locale={locale} illustrative
        actionReading={()=><dl className="method-action-reading">
          <div><dt>{w('Qué significa', 'What it means')}</dt><dd>{selectedCopy.meaning}</dd></div>
          <div><dt>{selectedCopy.source === 'kidney' ? w('Qué ayuda a aclararlo', 'What can clarify it') : w('Qué puede ayudar', 'What can help')}</dt><dd>{selectedCopy.help}</dd></div>
        </dl>}
        actionSources={()=><>
          <span>{w('Fuentes:', 'Sources:')}</span>
          {actionSources[selectedCopy.source].map(([es,en,url]) =>
            <a key={url} href={url} target="_blank" rel="noreferrer">{w(es,en)}</a>)}
        </>}/>
    </section>
    <p className="method-systems-scope">{w('Este informe es ilustrativo. No representa los biomarcadores incluidos en el kit inicial.', 'This report is illustrative. It does not represent the biomarkers included in the starter kit.')}</p>
  </article>;
}
