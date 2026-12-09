/** One narrative for the signal film, chapter controls and its complete static transcript. */
export const signalStoryCopy = {
  en: {
    eyebrow: 'A SIGNAL TO KNOW YOURSELF',
    introHeading: ['Understand', 'the signals', 'from your body.'],
    outcomeHeading: ['From data.', 'To your life.'],
    accessibleHeading: 'Understand the signals from your body. From data. To your life.',
    timelineLabel: 'Signal chapters',
    chapters: [
      {
        id: 'body',
        timeline: 'Your body',
        title: 'Your body changes.',
        body: 'Your biomarkers help you observe those changes.',
      },
      {
        id: 'starting-point',
        timeline: 'Starting point',
        title: 'Your starting point.',
        body: 'Start with 13 biomarkers, or bring your previous lab results.',
      },
      {
        id: 'review',
        timeline: 'Review',
        title: 'A chance to review.',
        body: 'Around 90 days later, compare compatible results with guidance.',
      },
      {
        id: 'choice',
        timeline: 'Your choice',
        title: 'Your next focus.',
        body: 'Explore available panels with EVA, then choose what to measure.',
      },
    ],
  },
  es: {
    eyebrow: 'UNA SEÑAL PARA CONOCERTE',
    introHeading: ['Entiende mejor', 'las señales', 'de tu cuerpo.'],
    outcomeHeading: ['De los datos.', 'A tu vida.'],
    accessibleHeading: 'Entiende mejor las señales de tu cuerpo. De los datos. A tu vida.',
    timelineLabel: 'Etapas de la señal',
    chapters: [
      {
        id: 'body',
        timeline: 'Tu cuerpo',
        title: 'Tu cuerpo cambia.',
        body: 'Tus biomarcadores ayudan a observar esos cambios.',
      },
      {
        id: 'starting-point',
        timeline: 'Punto de partida',
        title: 'Tu punto de partida.',
        body: 'Empieza con 13 biomarcadores o aporta tus analíticas anteriores.',
      },
      {
        id: 'review',
        timeline: 'Revisión',
        title: 'Un momento para revisar.',
        body: 'En unos 90 días, compara resultados compatibles con orientación.',
      },
      {
        id: 'choice',
        timeline: 'Tu elección',
        title: 'Tu próximo enfoque.',
        body: 'Explora los paneles disponibles con EVA y elige qué medir.',
      },
    ],
  },
} as const;

export const panelChoiceCopy = {
  es: {
    ...signalStoryCopy.es,
    paths: ['Repetir LDL', 'Explorar panel ampliado'],
    chapters: [
      {id: 'first-panel', timeline: 'Primer panel', title: 'Tu primera referencia.', body: 'Tu primer panel incluye el colesterol LDL. Ese resultado queda en tu historial.'},
      {id: 'results', timeline: 'Resultados', title: 'Una pregunta concreta.', body: 'Si tu LDL está por encima del rango EVA, ¿lo ves solo esta vez o también en otras mediciones?'},
      {id: 'choice', timeline: 'Tu elección', title: 'Repite o profundiza.', body: 'Puedes volver a medir el LDL para ver cómo cambia, o elegir un panel ampliado con ApoB para conocer mejor tu perfil de colesterol.'},
      {id: 'quarter', timeline: 'Cada trimestre', title: 'Tu panel puede cambiar.', body: 'Cada trimestre puedes repetir el panel o elegir otro según lo que quieras entender.'},
    ],
  },
  en: {
    ...signalStoryCopy.en,
    paths: ['Retest LDL', 'Explore an expanded panel'],
    chapters: [
      {id: 'first-panel', timeline: 'First panel', title: 'Your first reference point.', body: 'Your first panel includes LDL cholesterol. That result stays in your history.'},
      {id: 'results', timeline: 'Results', title: 'A specific question.', body: 'If your LDL is above EVA’s range, is this a one-off result, or do other readings show the same?'},
      {id: 'choice', timeline: 'Your choice', title: 'Repeat or explore further.', body: 'You can measure LDL again to see how it changes, or choose an expanded panel with ApoB to better understand your cholesterol profile.'},
      {id: 'quarter', timeline: 'Each quarter', title: 'Your panel can change.', body: 'Each quarter, you can repeat your panel or choose another based on what you want to understand.'},
    ],
  },
} as const;

export type PanelChoiceContent = typeof panelChoiceCopy[keyof typeof panelChoiceCopy];
