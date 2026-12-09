/** This chapter shows an example of a guided review rhythm. */
export const healthStoryCopy = {
  en: {
    rhythm: {
      numberLabel: 'days. A suggested review rhythm.',
      heading: ['When to', 'look again.'],
      intro: 'Review your history.',
      points: [
        {month: '01', title: 'Start', body: 'First results or previous labs.'},
        {month: '04', title: 'Review', body: 'What changed?'},
        {month: '07', title: 'Review', body: 'What matters now?'},
        {month: '10', title: 'Review', body: 'What will you follow?'},
      ],
    },
  },
  es: {
    rhythm: {
      numberLabel: 'días. Un ritmo orientativo de revisión.',
      heading: ['Cuándo volver', 'a mirar.'],
      intro: 'Revisa tu historial.',
      points: [
        {month: '01', title: 'Empieza', body: 'Primeros resultados o analíticas anteriores.'},
        {month: '04', title: 'Revisa', body: '¿Qué cambió?'},
        {month: '07', title: 'Revisa', body: '¿Qué te importa ahora?'},
        {month: '10', title: 'Revisa', body: '¿Qué quieres seguir midiendo?'},
      ],
    },
  },
} as const;
