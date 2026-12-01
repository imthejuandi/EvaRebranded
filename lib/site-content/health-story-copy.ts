/** This chapter shows an example of a guided review rhythm. */
export const healthStoryCopy = {
  en: {
    rhythm: {
      numberLabel: 'days. A suggested review rhythm.',
      heading: ['Let your next question', 'guide your next test.'],
      intro: 'Review your history. Decide whether to test again and which available panel fits, with EVA’s guidance.',
      points: [
        {month: '01', title: 'Start', body: 'First results or previous labs.'},
        {month: '04', title: 'Review + choose', body: 'What changed?'},
        {month: '07', title: 'Review + choose', body: 'What matters now?'},
        {month: '10', title: 'Review + choose', body: 'What will you follow?'},
      ],
    },
  },
  es: {
    rhythm: {
      numberLabel: 'días. Un ritmo orientativo de revisión.',
      heading: ['Tu próxima pregunta', 'guía tu próxima prueba.'],
      intro: 'Revisa tu historial. Con la orientación de EVA, decide si hacer otra analítica y qué panel disponible elegir.',
      points: [
        {month: '01', title: 'Empieza', body: 'Primeros resultados o analíticas anteriores.'},
        {month: '04', title: 'Revisa y elige', body: '¿Qué cambió?'},
        {month: '07', title: 'Revisa y elige', body: '¿Qué te importa ahora?'},
        {month: '10', title: 'Revisa y elige', body: '¿Qué quieres seguir midiendo?'},
      ],
    },
  },
} as const;
