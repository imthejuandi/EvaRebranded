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
    paths: ['Repite el LDL', 'Panel ampliado con ApoB'],
    chapters: [
      {id: 'first-panel', timeline: 'Referencia', title: 'Tu primera referencia.', body: 'Empiezas con un panel base de 13 biomarcadores.'},
      {id: 'results', timeline: 'Pregunta', title: 'Una pregunta concreta.', body: 'Supongamos que tu LDL está por encima del rango EVA. ¿Ocurre solo esta vez o también en otras mediciones?'},
      {id: 'choice', timeline: 'Opciones', title: 'Repite o profundiza.', body: 'El siguiente trimestre puedes repetir el panel base para comparar tu LDL o elegir un panel ampliado con ApoB para saber más.'},
      {id: 'quarter', timeline: 'Cada trimestre', title: 'Tu panel puede cambiar.', body: 'Cada trimestre puedes volver a elegir entre los paneles disponibles según lo que quieras entender.'},
    ],
  },
  en: {
    ...signalStoryCopy.en,
    paths: ['Repeat LDL', 'Expanded panel with ApoB'],
    chapters: [
      {id: 'first-panel', timeline: 'Reference', title: 'Your first reference point.', body: 'You start with a base panel of 13 biomarkers.'},
      {id: 'results', timeline: 'Question', title: 'A specific question.', body: 'Suppose your LDL is above the EVA range. Is this a one-time result, or do you see it in other readings too?'},
      {id: 'choice', timeline: 'Options', title: 'Repeat or go deeper.', body: 'Next quarter, you can repeat the base panel to track your LDL or choose an expanded panel with ApoB to learn more.'},
      {id: 'quarter', timeline: 'Each quarter', title: 'Your panel can change.', body: 'Each quarter, you get to choose again from the available panels based on what you want to understand about your health.'},
    ],
  },
} as const;

export type PanelChoiceContent = typeof panelChoiceCopy[keyof typeof panelChoiceCopy];
