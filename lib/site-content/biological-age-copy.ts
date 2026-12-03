/** Public educational example; availability is not an inclusion promise for the starting kit. */
export const biologicalAgeCopy = {
  en: {
    kicker: 'YOUR EVOLUTION',
    availability: 'ONLY EVA SCORE AT LAUNCH',
    headline: ['Your age tells', 'part of the story.'],
    intro: 'Individual values tell you one part. These two measures bring them together from different perspectives.',
    definitions: [
      {
        id: 'biological-age',
        label: 'Estimated biological age',
        description: 'An estimate of the age your biomarker pattern resembles in a reference population.',
      },
      {
        id: 'longevity-score',
        label: 'EVA Score',
        description: 'How close your values are to the targets used by EVA’s method.',
      },
    ],
    exampleLabel: 'Biological age prototype · fictional data',
    ageValue: '29 years',
    ageDifference: '5 years below chronological age',
    note: 'At launch, you’ll see your EVA Score if there’s enough data. Biological age is shown only in the prototype.',
    link: 'How these measures work',
  },
  es: {
    kicker: 'TU EVOLUCIÓN',
    availability: 'SOLO EVA SCORE EN EL LANZAMIENTO',
    headline: ['Tu edad cuenta', 'una parte.'],
    intro: 'Cada valor cuenta una parte. Estas dos medidas los reúnen desde perspectivas distintas.',
    definitions: [
      {
        id: 'biological-age',
        label: 'Edad biológica estimada',
        description: 'Una estimación de la edad a la que se parece tu patrón de biomarcadores en una población de referencia.',
      },
      {
        id: 'longevity-score',
        label: 'EVA Score',
        description: 'Hasta qué punto tus valores se acercan a los objetivos del método de EVA.',
      },
    ],
    exampleLabel: 'Prototipo de edad biológica · datos ficticios',
    ageValue: '29 años',
    ageDifference: '5 años menos que la edad cronológica',
    note: 'En el lanzamiento verás tu EVA Score si hay datos suficientes. La edad biológica solo aparece en el prototipo.',
    link: 'Cómo funcionan estas medidas',
  },
} as const;
