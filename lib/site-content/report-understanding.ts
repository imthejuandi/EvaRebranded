export const reportUnderstanding = {
  es: {
    discover: 'Descubre por qué',
    explore: 'Explora',
    exploreLabel: 'Explora cómo EVA te ayuda a entender tu salud',
    heading: ['¿Qué significa estar «sano»', 'de verdad?'],
    lead: 'Entre los adultos que valoraron su salud como buena o muy buena:',
    statistics: [
      {
        value: '10%',
        text: 'tenían prediabetes.',
        sourceHref: 'https://www.ons.gov.uk/peoplepopulationandcommunity/healthandsocialcare/healthinequalities/bulletins/riskfactorsforprediabetesandundiagnosedtype2diabetesinengland/2013to2019',
        sourceLabel: 'Estudio de la ONS',
        sourceDescription: 'Estudio de la ONS sobre prediabetes, Inglaterra, 2013–2019',
      },
      {
        value: '46%',
        text: 'de quienes tenían diabetes tipo 2 no estaban diagnosticados.',
        sourceHref: 'https://www.ons.gov.uk/peoplepopulationandcommunity/healthandsocialcare/healthinequalities/datasets/riskfactorsforprediabetesandundiagnosedtype2diabetesinengland',
        sourceLabel: 'Tablas de la ONS',
        sourceDescription: 'Tablas de la ONS sobre diabetes tipo 2 sin diagnosticar, Inglaterra, 2013–2019',
      },
    ],
    sourceContext: 'Health Survey for England · 2013–2019',
    explanation: 'Entiende qué significan los datos de tu cuerpo y sigue su evolución.',
    action: 'Empieza gratis',
  },
  en: {
    discover: 'Discover why',
    explore: 'Explore',
    exploreLabel: 'Explore how EVA helps you understand your health',
    heading: ['What does “healthy”', 'really mean?'],
    lead: 'Among adults who rated their health as good or very good:',
    statistics: [
      {
        value: '10%',
        text: 'had prediabetes.',
        sourceHref: 'https://www.ons.gov.uk/peoplepopulationandcommunity/healthandsocialcare/healthinequalities/bulletins/riskfactorsforprediabetesandundiagnosedtype2diabetesinengland/2013to2019',
        sourceLabel: 'ONS study',
        sourceDescription: 'ONS study on prediabetes, England, 2013–2019',
      },
      {
        value: '46%',
        text: 'of those with type 2 diabetes were undiagnosed.',
        sourceHref: 'https://www.ons.gov.uk/peoplepopulationandcommunity/healthandsocialcare/healthinequalities/datasets/riskfactorsforprediabetesandundiagnosedtype2diabetesinengland',
        sourceLabel: 'ONS data tables',
        sourceDescription: 'ONS data tables on undiagnosed type 2 diabetes, England, 2013–2019',
      },
    ],
    sourceContext: 'Health Survey for England · 2013–2019',
    explanation: 'Understand what your body’s data means—and follow how it changes.',
    action: 'Start for free',
  },
} as const;
