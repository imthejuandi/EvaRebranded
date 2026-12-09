/** This chapter shows an example of a guided review rhythm. */
export const healthStoryCopy = {
  en: {
    rhythm: {
      numberLabel: 'days. A suggested review rhythm.',
      heading: ['When to', 'look again.'],
      intro: 'Around 90 days can be a time to review your history. The rhythm depends on your circumstances.',
      points: [
        {month: '01', title: 'Start', body: 'First results or previous labs.'},
        {month: '04', title: 'Review + choose', body: 'What changed?'},
        {month: '07', title: 'Review + choose', body: 'What matters now?'},
        {month: '10', title: 'Review + choose', body: 'What do you see over time?'},
      ],
    },
  },
  es: {
    rhythm: {
      numberLabel: 'días. Un ritmo orientativo de revisión.',
      heading: ['Cuándo volver', 'a mirar.'],
      intro: 'Unos 90 días pueden ser un momento para revisar tu historial. El ritmo depende de tu situación.',
      points: [
        {month: '01', title: 'Empieza', body: 'Primeros resultados o analíticas anteriores.'},
        {month: '04', title: 'Revisa y elige', body: '¿Qué cambió?'},
        {month: '07', title: 'Revisa y elige', body: '¿Qué te importa ahora?'},
        {month: '10', title: 'Revisa y elige', body: '¿Qué ves con el tiempo?'},
      ],
    },
  },
} as const;
