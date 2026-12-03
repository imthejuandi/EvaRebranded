/** A separate teaching example; Alex’s result and history remain unchanged. */
export const rangeProofExample = {
  value: 2.9,
  axisMin: 0,
  axisMax: 5,
  lowerRiskUpper: 1,
  unit: 'mg/L',
  labUpper: 3,
} as const;

/** Published lab reference and the AHA relative-risk category. */
export const rangeProofCopy = {
  en: {
    kicker: 'A DIFFERENT QUESTION',
    heading: ['There’s more', 'to “normal.”'],
    lead: 'A lab reference and an hs-CRP risk category answer different questions.',
    markerLabel: 'Inflammation signal',
    exampleLabel: 'Fictional example',
    unchangedLabel: 'One result. Two ranges.',
    lab: {
      label: 'Lab’s reference range',
      threshold: '<3 mg/L',
      interpretation: 'Within reference.',
      detail: 'This example uses The Valley Hospital’s published hs-CRP reference below 3 mg/L. Laboratory limits may differ.',
    },
    lowerRisk: {
      label: 'Lower relative heart risk',
      threshold: '<1 mg/L',
      interpretation: 'Outside this category.',
      detail: 'The AHA describes relative cardiovascular-risk categories based on hs-CRP: lower below 1 mg/L, average from 1 to 3 mg/L, and higher above 3 mg/L. These categories do not determine your overall risk or set a treatment target.',
    },
    categoryNote: 'hs-CRP category, not your overall risk.',
    qualifier: 'Lab limits vary. Not a diagnosis.',
    detailsLabel: 'Sources and context',
    context: 'Illness, infection or injury can raise hs-CRP. A single measurement does not establish whether an elevation persists.',
    sourceLabel: 'THE EVIDENCE',
    sources: [
      {label: 'Lab reference: Valley Hospital', href: 'https://valleyhealth.testcatalog.org/show/CRPHS-1'},
      {label: 'hs-CRP categories: AHA', href: 'https://professional.heart.org/en/-/media/PHD-Files/Education/hsCRP-Toolkit-for-Professionals.pdf?sc_lang=en'},
      {label: 'Prospective evidence: ERFC', href: 'https://pubmed.ncbi.nlm.nih.gov/20031199/'},
    ],
    primary: 'Interpret your labs',
    primarySubtitle: 'Upload for free',
    methodLink: 'Understand the difference',
  },
  es: {
    kicker: 'UNA MIRADA A LA PREVENCIÓN',
    heading: ['«Normal»', 'no lo cuenta todo.'],
    lead: 'Una referencia de laboratorio y una categoría de riesgo según la hs-CRP responden a preguntas distintas.',
    markerLabel: 'Señal de inflamación',
    exampleLabel: 'Ejemplo ficticio',
    unchangedLabel: 'Un resultado. Dos rangos.',
    lab: {
      label: 'Rango de referencia del laboratorio',
      threshold: '<3 mg/L',
      interpretation: 'Dentro de la referencia.',
      detail: 'Este ejemplo usa la referencia publicada de hs-CRP de The Valley Hospital, inferior a 3 mg/L. Los límites pueden variar entre laboratorios.',
    },
    lowerRisk: {
      label: 'Menor riesgo cardiovascular relativo',
      threshold: '<1 mg/L',
      interpretation: 'Fuera de esta categoría.',
      detail: 'La AHA describe categorías de riesgo cardiovascular relativo según la hs-CRP: menor por debajo de 1 mg/L, medio de 1 a 3 mg/L y mayor por encima de 3 mg/L. Estas categorías no determinan tu riesgo global ni fijan un objetivo de tratamiento.',
    },
    categoryNote: 'Categoría según hs-CRP; no indica tu riesgo global.',
    qualifier: 'Los límites varían entre laboratorios. No es un diagnóstico.',
    detailsLabel: 'Fuentes y contexto',
    context: 'Una enfermedad, una infección o una lesión pueden elevar la hs-CRP. Una medición aislada no permite saber si la elevación persiste.',
    sourceLabel: 'LA EVIDENCIA',
    sources: [
      {label: 'Referencia del laboratorio: Valley Hospital', href: 'https://valleyhealth.testcatalog.org/show/CRPHS-1'},
      {label: 'Categorías de hs-CRP: AHA', href: 'https://professional.heart.org/en/-/media/PHD-Files/Education/hsCRP-Toolkit-for-Professionals.pdf?sc_lang=en'},
      {label: 'Evidencia prospectiva: ERFC', href: 'https://pubmed.ncbi.nlm.nih.gov/20031199/'},
    ],
    primary: 'Interpreta tus analíticas',
    primarySubtitle: 'Súbelas gratis',
    methodLink: 'Entiende la diferencia',
  },
} as const;
