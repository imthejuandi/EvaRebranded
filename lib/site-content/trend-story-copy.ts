/** The fictional Alex case demonstrates what a series of observations adds to one result. */
export const trendStoryCopy = {
  en: {
    heading: ['Trendlines,', 'not snapshots.'],
    lead: [
      {text: 'Repeated, comparable blood tests help establish ', emphasis: false},
      {text: 'your baseline', emphasis: true},
      {text: '. Exercise and illness can affect biomarkers, so interpreting them alongside your ', emphasis: false},
      {text: 'history and context', emphasis: true},
      {text: ' helps ', emphasis: false},
      {text: 'track changes', emphasis: true},
      {text: '. How often to test depends on the marker and your health.', emphasis: false},
    ],
    viewLabel: 'Choose which hs-CRP readings to show',
    chartLabel: 'Alex’s hs-CRP readings in milligrams per litre',
    interpretationTitle: 'How does this reading compare with the others?',
    interpretations: {
      focus: 'Show history to compare this result with Alex’s other readings.',
      history: (latestId: string, focusId: string) => `Alex’s latest reading, ${latestId}, was back near his first two results and within the optimal range. The readings alone cannot tell us why Reading ${focusId} was higher.`,
    },
    interpretationEmphasis: {
      focus: ['Show history'],
      history: ['back near his first two results', 'cannot tell us why'],
    },
    disclosure: 'Alex and these readings are fictional.',
    detailsLabel: 'More context',
    methodLink: 'How to read changes over time',
    controls: {focus: 'One reading', history: 'Show history'},
  },
  es: {
    heading: ['Trayectorias,', 'no fotos.'],
    lead: [
      {text: 'Repetir análisis comparables ayuda a conocer ', emphasis: false},
      {text: 'tu nivel habitual', emphasis: true},
      {text: '. Como el ejercicio y las enfermedades pueden alterar los biomarcadores, leerlos junto con tu ', emphasis: false},
      {text: 'historial y contexto', emphasis: true},
      {text: ' ayuda a ', emphasis: false},
      {text: 'seguir cambios', emphasis: true},
      {text: '. La frecuencia depende del marcador y de tu salud.', emphasis: false},
    ],
    viewLabel: 'Elige qué lecturas de hs-CRP quieres ver',
    chartLabel: 'Lecturas de hs-CRP de Alex en miligramos por litro',
    interpretationTitle: '¿Cómo se compara esta lectura con las demás?',
    interpretations: {
      focus: 'Pulsa «Ver historial» para comparar este resultado con las otras lecturas de Alex.',
      history: (latestId: string, focusId: string) => `La última lectura de Alex, la ${latestId}, se acercó a las dos primeras y volvió al rango óptimo. Las cifras por sí solas no explican por qué la lectura ${focusId} fue más alta.`,
    },
    interpretationEmphasis: {
      focus: ['Ver historial'],
      history: ['se acercó a las dos primeras', 'no explican por qué'],
    },
    disclosure: 'Alex y estas lecturas son ficticios.',
    detailsLabel: 'Más contexto',
    methodLink: 'Cómo leer los cambios en el tiempo',
    controls: {focus: 'Una lectura', history: 'Ver historial'},
  },
} as const;
