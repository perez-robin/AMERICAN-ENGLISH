import type {
  AppState,
  ExternalResource,
  ResourceSkill,
  RoutineActivityConfig,
  RoutineActivityId,
  RoutineDuration,
  TodaySessionDraft,
} from '../types/app';

export const DEFAULT_ACTIVITIES: RoutineActivityConfig[] = [
  {
    id: 'listening',
    title: 'Escucha comprensible',
    englishSubtitle: 'Comprehensible input',
    description:
      'Escucha audios o conversaciones en inglés estadounidense que puedas seguir con comodidad, apoyándote en transcripciones cuando lo necesites.',
    weight: 30,
    enabled: true,
  },
  {
    id: 'vocabulary',
    title: 'Vocabulario en contexto',
    englishSubtitle: 'Vocabulary in context',
    description:
      'Extrae frases completas de lo que escuchas o lees y guárdalas en tu lista con tu propio ejemplo.',
    weight: 20,
    enabled: true,
  },
  {
    id: 'speaking',
    title: 'Hablar y grabarse',
    englishSubtitle: 'Speaking & self-recording',
    description:
      'Responde en voz alta a una pregunta o resume lo que escuchaste grabando tu voz en tu teléfono o computadora para escucharte luego.',
    weight: 20,
    enabled: true,
  },
  {
    id: 'pronunciation',
    title: 'Pronunciación',
    englishSubtitle: 'Pronunciation & shadowing',
    description:
      'Practica sonidos específicos del inglés estadounidense, ritmo o repetición inmediata (shadowing) sobre frases cortas.',
    weight: 15,
    enabled: true,
  },
  {
    id: 'writing',
    title: 'Escritura breve',
    englishSubtitle: 'Short writing',
    description:
      'Redacta de 3 a 5 oraciones propias usando expresiones nuevas del día para fijar estructuras reales.',
    weight: 15,
    enabled: true,
  },
];

export const RESOURCE_SKILLS: Array<{id: 'all' | ResourceSkill; label: string}> = [
  {id: 'all', label: 'Todos'},
  {id: 'escucha', label: 'Escucha'},
  {id: 'pronunciación', label: 'Pronunciación'},
  {id: 'vocabulario', label: 'Vocabulario'},
  {id: 'gramática', label: 'Gramática'},
  {id: 'curso general', label: 'Curso general'},
];

export const EXTERNAL_RESOURCES: ExternalResource[] = [
  {
    id: 'usa-learns',
    name: 'USA Learns',
    url: 'https://www.usalearns.org/',
    provider: 'Sacramento County Office of Education',
    skills: ['curso general', 'gramática', 'escucha'],
    primarySkillLabel: 'Curso general · Gramática · Escucha',
    description:
      'Sitio web gratuito con lecciones guiadas de inglés estadounidense para estudiar gramática, lectura, vocabulario y comprensión auditiva.',
  },
  {
    id: 'elllo',
    name: 'ELLLO',
    url: 'https://elllo.org/',
    provider: 'English Listening Lesson Library Online',
    skills: ['escucha', 'vocabulario', 'gramática'],
    primarySkillLabel: 'Escucha · Vocabulario · Gramática',
    description:
      'Biblioteca gratuita de grabaciones y conversaciones en inglés con transcripciones y actividades de comprensión y gramática.',
  },
  {
    id: 'cmu-speech',
    name: 'Carnegie Mellon, American English Speech',
    url: 'https://oli.cmu.edu/courses/american-english-speech-open-free/',
    provider: 'Carnegie Mellon University (OLI)',
    skills: ['pronunciación'],
    primarySkillLabel: 'Pronunciación',
    description:
      'Curso abierto y gratuito de la Universidad Carnegie Mellon centrado en los sonidos y la pronunciación del inglés estadounidense.',
  },
  {
    id: 'berkeley-phonetics',
    name: 'Berkeley, English Phonetics Workbook',
    url: 'https://linguistics.berkeley.edu/~kjohnson/English_Phonetics/',
    provider: 'UC Berkeley Linguistics',
    skills: ['pronunciación'],
    primarySkillLabel: 'Pronunciación',
    description:
      'Cuaderno universitario abierto de fonética del inglés para consultar y practicar la articulación de sonidos.',
  },
  {
    id: 'youglish',
    name: 'YouGlish',
    url: 'https://youglish.com/',
    provider: 'YouGlish',
    skills: ['pronunciación', 'escucha', 'vocabulario'],
    primarySkillLabel: 'Pronunciación · Escucha · Vocabulario',
    description:
      'Herramienta gratuita para buscar palabras o frases y escuchar cómo se pronuncian en videos reales en inglés estadounidense.',
  },
  {
    id: 'anki',
    name: 'Anki',
    url: 'https://apps.ankiweb.net/',
    provider: 'Anki',
    skills: ['vocabulario'],
    primarySkillLabel: 'Vocabulario',
    description:
      'Aplicación gratuita de tarjetas de estudio con repetición espaciada para repasar vocabulario a largo plazo en tus dispositivos.',
  },
];

export function createEmptyDraft(dateKey: string): TodaySessionDraft {
  const emptyActivity = () => ({
    completed: false,
    note: '',
    elapsedSeconds: 0,
  });

  return {
    dateKey,
    activities: {
      listening: emptyActivity(),
      vocabulary: emptyActivity(),
      speaking: emptyActivity(),
      pronunciation: emptyActivity(),
      writing: emptyActivity(),
    },
  };
}

export function allocateRoutineMinutes(
  activities: RoutineActivityConfig[],
  totalDuration: RoutineDuration,
): Record<RoutineActivityId, number> {
  const result: Record<RoutineActivityId, number> = {
    listening: 0,
    vocabulary: 0,
    speaking: 0,
    pronunciation: 0,
    writing: 0,
  };

  const enabled = activities.filter((item) => item.enabled);
  if (enabled.length === 0) {
    return result;
  }

  const totalWeight = enabled.reduce((sum, item) => sum + item.weight, 0);
  const rawAllocations = enabled.map((item) => {
    const exact = (item.weight / totalWeight) * totalDuration;
    const floored = Math.floor(exact);
    return {
      id: item.id,
      floored,
      remainder: exact - floored,
    };
  });

  let remaining =
    totalDuration - rawAllocations.reduce((sum, item) => sum + item.floored, 0);

  const byRemainder = [...rawAllocations].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < byRemainder.length && remaining > 0; i += 1) {
    byRemainder[i].floored += 1;
    remaining -= 1;
  }

  for (const item of rawAllocations) {
    result[item.id] = item.floored;
  }

  return result;
}

export function getInitialAppState(todayKey: string): AppState {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    theme: prefersDark ? 'dark' : 'light',
    duration: 30,
    routineOrder: DEFAULT_ACTIVITIES.map((item) => ({...item})),
    todayDraft: createEmptyDraft(todayKey),
    completedSessions: [],
    vocabulary: [],
  };
}
