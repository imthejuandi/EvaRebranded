/** The fictional Alex case demonstrates what a series of observations adds to one result. */
export const trendStoryCopy = {
  en: {
    heading: ['Trendlines,', 'not snapshots.'],
    lead: [
      {text: 'Repeated, comparable blood tests help establish ', emphasis: false},
      {text: 'your baseline', emphasis: true},
      {text: '. Exercise and illness can affect biomarkers, so interpreting them alongside your ', emphasis: false},
      {text: 'history and context', emphasis: false},
      {text: ' helps ', emphasis: false},
      {text: 'track changes', emphasis: false},
      {text: '. How often to test depends on the marker and your health.', emphasis: false},
    ],
    chartLabel: 'Alex’s hs-CRP readings in milligrams per litre',
    interpretationTitle: 'How does this reading compare with the others?',
    interpretations: {
      focus: 'This reading is above EVA’s target in this example. Comparable readings over time help establish Alex’s usual level. A result can be within the target and still differ from what is usual for him.',
      history: (latestId: string, focusId: string) => `Alex’s latest reading, ${latestId}, was back near his first two results and within the optimal range. The readings alone cannot tell us why Reading ${focusId} was higher.`,
    },
    interpretationBreakAfter: {focus: 'in this example.', history: 'optimal range.'},
    interpretationEmphasis: {
      focus: ['EVA’s target', 'Alex’s usual level'],
      history: ['back near his first two results'],
    },
    disclosure: 'Alex and these readings are fictional.',
    detailsLabel: 'More context',
    methodLink: 'How to read changes over time',
    historyAction: 'Compare readings',
  },
  es: {
    heading: ['Trayectorias,', 'no fotos.'],
    lead: [
      {text: 'Repetir análisis comparables ayuda a conocer ', emphasis: false},
      {text: 'tu nivel habitual', emphasis: true},
      {text: '. Como el ejercicio y las enfermedades pueden alterar los biomarcadores, leerlos junto con tu ', emphasis: false},
      {text: 'historial y contexto', emphasis: false},
      {text: ' ayuda a ', emphasis: false},
      {text: 'seguir cambios', emphasis: false},
      {text: '. La frecuencia depende del marcador y de tu salud.', emphasis: false},
    ],
    chartLabel: 'Lecturas de hs-CRP de Alex en miligramos por litro',
    interpretationTitle: '¿Cómo se compara esta lectura con las demás?',
    interpretations: {
      focus: 'Esta lectura supera el objetivo de EVA en este ejemplo. Las lecturas comparables a lo largo del tiempo ayudan a conocer el nivel habitual de Alex. Un resultado puede estar dentro del objetivo y aun así ser distinto de lo habitual para él.',
      history: (latestId: string, focusId: string) => `La última lectura de Alex, la ${latestId}, se acercó a las dos primeras y volvió al rango óptimo. Las cifras por sí solas no explican por qué la lectura ${focusId} fue más alta.`,
    },
    interpretationBreakAfter: {focus: 'en este ejemplo.', history: 'rango óptimo.'},
    interpretationEmphasis: {
      focus: ['objetivo de EVA', 'nivel habitual de Alex'],
      history: ['se acercó a las dos primeras'],
    },
    disclosure: 'Alex y estas lecturas son ficticios.',
    detailsLabel: 'Más contexto',
    methodLink: 'Cómo leer los cambios en el tiempo',
    historyAction: 'Comparar lecturas',
  },
} as const;
