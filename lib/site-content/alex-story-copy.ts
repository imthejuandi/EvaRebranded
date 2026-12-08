/** A fictional case shared by Alex's detailed result and the later Trendlines chapter. */
export const alexStoryReadings = [
  {id: 1, value: 0.8, workout: false},
  {id: 2, value: 0.9, workout: false},
  {id: 3, value: 2.1, workout: true},
  {id: 4, value: 0.8, workout: false},
] as const;

// Front-end review cutoff, inclusive. Reconcile with the dashboard reference during migration.
export const alexExampleOptimalUpper = 0.9;

export const alexFocusReading = alexStoryReadings.find(reading => reading.id === 3)!;

export function formatAlexValue(value: number, locale: 'en' | 'es') {
  return value.toFixed(1).replace('.', locale === 'es' ? ',' : '.');
}

export function formatAlexReadingId(id: number) {
  return String(id).padStart(2, '0');
}

export const alexStoryCopy = {
  en: {
    reading: 'Reading',
    contextTitle: 'Blood-draw notes',
    contextSource: 'Self-reported by Alex',
    contextNotes: ['Hard workout in the previous 24 hours', 'No recent illness reported'],
    languageLabel: 'Choose a language level.',
    levels: {simple: 'Beginner language', advanced: 'Advanced language'},
    previous: 'Previous result',
    workout: 'Alex reported a hard workout in the 24 hours before this blood draw.',
    optimalStatus: 'Above the optimal range',
    optimalLimit: 'Optimal range: up to {value} mg/L',
    question: 'What does this result mean?',
    paragraphs: {
      simple: 'This test measures a protein that can rise when there’s inflammation. Alex’s level went up since his last test. A hard workout can raise it for a while, so his training could be part of the story. One result alone can’t tell us why it rose or whether it will stay higher.',
      advanced: 'hs-CRP is a nonspecific marker of inflammation. Alex’s result is higher than his prior reading. Recent strenuous exercise could have contributed to a transient rise, but a single measurement cannot establish its cause or whether it persists.',
    },
    paragraphEmphasis: {
      simple: ['Alex’s level went up', 'his training could be part of the story', 'One result alone can’t tell us why'],
      advanced: ['nonspecific marker of inflammation', 'could have contributed to a transient rise', 'cannot establish its cause or whether it persists'],
    },
    history: 'Results up to this reading',
    limit: 'Context informs the interpretation. It does not prove the cause.',
    disclosure: 'Fictional example. Not a medical assessment.',
    detailsLabel: 'View history and blood-draw notes',
    explore: 'Explore sample dashboard',
    exploreDetail: 'Markers, history and ranges',
  },
  es: {
    reading: 'Lectura',
    contextTitle: 'Datos de la extracción',
    contextSource: 'Según Alex',
    contextNotes: ['Entrenamiento intenso en las 24 horas previas', 'No refirió ninguna enfermedad reciente'],
    languageLabel: 'Elige el nivel de lenguaje.',
    levels: {simple: 'Lenguaje básico', advanced: 'Lenguaje avanzado'},
    previous: 'Resultado anterior',
    workout: 'Alex contó que había entrenado intensamente en las 24 horas previas a esta extracción.',
    optimalStatus: 'Por encima del rango óptimo',
    optimalLimit: 'Rango óptimo: hasta {value} mg/L',
    question: '¿Qué significa este resultado?',
    paragraphs: {
      simple: 'Este análisis mide una proteína que puede subir cuando hay inflamación. El nivel de Alex subió respecto a su último análisis. Un entrenamiento intenso puede elevarlo durante un tiempo, así que el ejercicio pudo influir. Un solo resultado no dice por qué subió ni si se mantendrá más alto.',
      advanced: 'La hs-CRP es un marcador inespecífico de inflamación. El resultado de Alex es superior al anterior. El ejercicio intenso reciente pudo contribuir a una elevación transitoria, pero una sola medición no permite determinar su causa ni si persiste.',
    },
    paragraphEmphasis: {
      simple: ['El nivel de Alex subió', 'el ejercicio pudo influir', 'Un solo resultado no dice por qué subió'],
      advanced: ['marcador inespecífico de inflamación', 'pudo contribuir a una elevación transitoria', 'no permite determinar su causa ni si persiste'],
    },
    history: 'Resultados hasta esta lectura',
    limit: 'El contexto orienta la interpretación. No demuestra la causa.',
    disclosure: 'Ejemplo ficticio. No es una valoración médica.',
    detailsLabel: 'Ver historial y datos de la extracción',
    explore: 'Explora el panel de ejemplo',
    exploreDetail: 'Marcadores, historial e intervalos',
  },
} as const;
