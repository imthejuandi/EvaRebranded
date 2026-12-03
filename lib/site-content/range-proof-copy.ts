import {alexExampleOptimalUpper} from './alex-story-copy';

/** A separate teaching example; Alex’s result and history remain unchanged. */
export const rangeProofExample = {
  value: 2.9,
  axisMin: 0,
  axisMax: 5,
  evaOptimalUpper: alexExampleOptimalUpper,
  unit: 'mg/L',
  labUpper: 3,
} as const;

/** Published lab reference and EVA’s preventive target in this fictional example. */
export const rangeProofCopy = {
  en: {
    kicker: 'A DIFFERENT QUESTION',
    heading: ['There’s more', 'to “normal.”'],
    lead: 'The same number can be within a lab’s reference range and above EVA’s preventive target.',
    markerLabel: 'Inflammation signal',
    exampleLabel: 'Fictional example',
    rangeIntro: {before: 'The lab range tells you whether your result is within what’s typical. ', emphasis: 'But typical doesn’t mean optimal.', after: ' EVA’s range shows how that same result compares with our preventive target.'},
    controlLabel: 'Sample hs-CRP result',
    controlHint: 'Drag the marker to try another result.',
    lab: {
      label: 'Lab’s reference range',
      within: 'Within the lab range.',
      above: 'Above the lab range.',
      detail: 'This example uses The Valley Hospital’s published hs-CRP reference below 3 mg/L. Laboratory limits may differ.',
    },
    eva: {
      label: 'EVA optimal range',
      within: 'Within EVA’s optimal range.',
      above: 'Above EVA’s optimal range.',
      detail: 'EVA uses this target to guide preventive follow-up in the example. It does not diagnose a condition or measure your overall cardiovascular risk.',
    },
    qualifier: 'Lab limits vary. Not a diagnosis.',
    detailsLabel: 'Sources and context',
    context: 'Illness, infection or injury can raise hs-CRP. A single measurement does not establish whether an elevation persists.',
    sourceLabel: 'THE EVIDENCE',
    sources: [
      {label: 'Reading lab ranges: MedlinePlus', href: 'https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/'},
      {label: 'Lab reference: Valley Hospital', href: 'https://valleyhealth.testcatalog.org/show/CRPHS-1'},
      {label: 'Research on CRP and cardiovascular risk: ERFC', href: 'https://pubmed.ncbi.nlm.nih.gov/20031199/'},
    ],
    primary: 'Interpret your labs',
    primarySubtitle: 'Upload for free',
    methodLink: 'Understand the difference',
  },
  es: {
    kicker: 'UNA MIRADA A LA PREVENCIÓN',
    heading: ['«Normal»', 'no lo cuenta todo.'],
    lead: 'El mismo valor puede estar dentro de la referencia del laboratorio y por encima del objetivo preventivo de EVA.',
    markerLabel: 'Señal de inflamación',
    exampleLabel: 'Ejemplo ficticio',
    rangeIntro: {before: 'El rango del laboratorio te dice si tu resultado entra dentro de lo habitual. ', emphasis: 'Pero habitual no significa óptimo.', after: ' El rango de EVA te muestra cómo se compara ese mismo resultado con nuestro objetivo preventivo.'},
    controlLabel: 'Resultado de ejemplo de hs-CRP',
    controlHint: 'Mueve el marcador para probar otro resultado.',
    lab: {
      label: 'Rango de referencia del laboratorio',
      within: 'Dentro del rango del laboratorio.',
      above: 'Por encima del rango del laboratorio.',
      detail: 'Este ejemplo usa la referencia publicada de hs-CRP de The Valley Hospital, inferior a 3 mg/L. Los límites pueden variar entre laboratorios.',
    },
    eva: {
      label: 'Rango óptimo de EVA',
      within: 'Dentro del rango óptimo de EVA.',
      above: 'Por encima del rango óptimo de EVA.',
      detail: 'EVA usa este objetivo para orientar el seguimiento preventivo en el ejemplo. No diagnostica una enfermedad ni mide tu riesgo cardiovascular global.',
    },
    qualifier: 'Los límites varían entre laboratorios. No es un diagnóstico.',
    detailsLabel: 'Fuentes y contexto',
    context: 'Una enfermedad, una infección o una lesión pueden elevar la hs-CRP. Una medición aislada no permite saber si la elevación persiste.',
    sourceLabel: 'LA EVIDENCIA',
    sources: [
      {label: 'Cómo leer rangos de laboratorio: MedlinePlus', href: 'https://medlineplus.gov/spanish/pruebas-de-laboratorio/como-entender-sus-resultados-de-pruebas-de-laboratorio/'},
      {label: 'Referencia del laboratorio: Valley Hospital', href: 'https://valleyhealth.testcatalog.org/show/CRPHS-1'},
      {label: 'Investigación sobre PCR y riesgo cardiovascular: ERFC', href: 'https://pubmed.ncbi.nlm.nih.gov/20031199/'},
    ],
    primary: 'Interpreta tus analíticas',
    primarySubtitle: 'Súbelas gratis',
    methodLink: 'Entiende la diferencia',
  },
} as const;
