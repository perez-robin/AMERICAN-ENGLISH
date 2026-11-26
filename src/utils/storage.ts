import {
  createEmptyDraft,
  DEFAULT_ACTIVITIES,
  getInitialAppState,
} from '../data/defaults';
import type {
  AppState,
  CompletedSession,
  ReviewRating,
  RoutineActivityConfig,
  RoutineDuration,
  VocabEntry,
  VocabStatus,
} from '../types/app';

export const STORAGE_KEY = 'aed_state_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
}

export function formatReadableDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTodayFullDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export interface WeekDaySummary {
  dateKey: string;
  shortLabel: string;
  dayNumber: string;
  isToday: boolean;
  minutes: number;
  sessionsCount: number;
}

export function getCurrentWeekSummary(
  sessions: CompletedSession[],
  referenceDate: Date = new Date(),
): WeekDaySummary[] {
  const todayKey = getLocalDateKey(referenceDate);
  const dayOfWeek = referenceDate.getDay(); // 0 Sun .. 6 Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + diffToMonday,
  );

  const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const minutesByDay = new Map<string, {minutes: number; count: number}>();

  for (const session of sessions) {
    const prev = minutesByDay.get(session.dateKey) ?? {minutes: 0, count: 0};
    minutesByDay.set(session.dateKey, {
      minutes: prev.minutes + session.loggedMinutes,
      count: prev.count + 1,
    });
  }

  return dayNames.map((label, index) => {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + index,
    );
    const key = getLocalDateKey(d);
    const stat = minutesByDay.get(key) ?? {minutes: 0, count: 0};
    return {
      dateKey: key,
      shortLabel: label,
      dayNumber: String(d.getDate()),
      isToday: key === todayKey,
      minutes: stat.minutes,
      sessionsCount: stat.count,
    };
  });
}

export function calculateStreaks(
  sessions: CompletedSession[],
  todayKey: string = getLocalDateKey(),
): {currentStreak: number; bestStreak: number} {
  if (sessions.length === 0) {
    return {currentStreak: 0, bestStreak: 0};
  }

  const uniqueDays = Array.from(new Set(sessions.map((s) => s.dateKey))).sort();
  const daySet = new Set(uniqueDays);

  // Best streak across all logged unique days
  let bestStreak = 0;
  let running = 0;
  let prevKey: string | null = null;

  for (const key of uniqueDays) {
    if (prevKey && addDaysToDateKey(prevKey, 1) === key) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
    prevKey = key;
  }

  // Current streak: counts consecutive days ending today OR yesterday
  let currentStreak = 0;
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  let cursor: string | null = daySet.has(todayKey)
    ? todayKey
    : daySet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  while (cursor && daySet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  return {currentStreak, bestStreak};
}

export function loadAppState(): AppState {
  const todayKey = getLocalDateKey();
  const fallback = getInitialAppState(todayKey);

  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<AppState>;
    const validDuration: RoutineDuration =
      parsed.duration === 30 || parsed.duration === 60 || parsed.duration === 90
        ? parsed.duration
        : 30;

    // Reconcile routineOrder with defaults so missing IDs never break layout
    const savedOrder = Array.isArray(parsed.routineOrder)
      ? parsed.routineOrder
      : [];
    const defaultMap = new Map(DEFAULT_ACTIVITIES.map((a) => [a.id, a]));
    const seen = new Set<string>();
    const routineOrder: RoutineActivityConfig[] = [];

    for (const item of savedOrder) {
      if (item && defaultMap.has(item.id) && !seen.has(item.id)) {
        const base = defaultMap.get(item.id)!;
        routineOrder.push({
          ...base,
          enabled: typeof item.enabled === 'boolean' ? item.enabled : base.enabled,
        });
        seen.add(item.id);
      }
    }
    for (const base of DEFAULT_ACTIVITIES) {
      if (!seen.has(base.id)) {
        routineOrder.push({...base});
      }
    }
    if (routineOrder.every((item) => !item.enabled)) {
      routineOrder[0].enabled = true;
    }

    const draft =
      parsed.todayDraft && parsed.todayDraft.dateKey === todayKey
        ? {
            dateKey: todayKey,
            activities: {
              ...createEmptyDraft(todayKey).activities,
              ...(parsed.todayDraft.activities ?? {}),
            },
          }
        : createEmptyDraft(todayKey);

    const completedSessions = Array.isArray(parsed.completedSessions)
      ? parsed.completedSessions
      : [];

    const vocabulary = Array.isArray(parsed.vocabulary)
      ? parsed.vocabulary.filter(
          (entry): entry is VocabEntry =>
            Boolean(entry && typeof entry.phrase === 'string' && typeof entry.meaning === 'string'),
        )
      : [];

    return {
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : fallback.theme,
      duration: validDuration,
      routineOrder,
      todayDraft: draft,
      completedSessions,
      vocabulary,
    };
  } catch {
    return fallback;
  }
}

export function saveAppState(state: AppState): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearAllAppData(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function applySimpleSpacedRepetition(
  entry: VocabEntry,
  rating: ReviewRating,
  todayKey: string = getLocalDateKey(),
): VocabEntry {
  const nextCount = (entry.reviewCount ?? 0) + 1;

  if (rating === 'again') {
    return {
      ...entry,
      status: 'review',
      intervalDays: 0,
      nextReviewAt: todayKey,
      reviewCount: nextCount,
    };
  }

  if (rating === 'hard') {
    return {
      ...entry,
      status: 'review',
      intervalDays: 1,
      nextReviewAt: addDaysToDateKey(todayKey, 1),
      reviewCount: nextCount,
    };
  }

  // rating === 'easy'
  const nextInterval = entry.intervalDays >= 3 ? 7 : 3;
  const nextStatus: VocabStatus = entry.intervalDays >= 3 ? 'learned' : 'review';

  return {
    ...entry,
    status: nextStatus,
    intervalDays: nextInterval,
    nextReviewAt: addDaysToDateKey(todayKey, nextInterval),
    reviewCount: nextCount,
  };
}

function escapeCsvField(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ');
  if (/[",]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function exportVocabularyToCsv(entries: VocabEntry[]): string {
  const header = [
    'phrase',
    'meaning',
    'example',
    'createdAt',
    'status',
    'nextReviewAt',
    'intervalDays',
    'reviewCount',
  ].join(',');

  const rows = entries.map((item) =>
    [
      escapeCsvField(item.phrase),
      escapeCsvField(item.meaning),
      escapeCsvField(item.example ?? ''),
      escapeCsvField(item.createdAt),
      escapeCsvField(item.status),
      escapeCsvField(item.nextReviewAt),
      String(item.intervalDays ?? 0),
      String(item.reviewCount ?? 0),
    ].join(','),
  );

  return `\uFEFF${[header, ...rows].join('\n')}`;
}

export function exportVocabularyToJson(entries: VocabEntry[]): string {
  return JSON.stringify(
    {
      app: 'American English Daily',
      exportedAt: new Date().toISOString(),
      entries,
    },
    null,
    2,
  );
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizeStatus(raw: string | undefined): VocabStatus {
  const lower = (raw ?? '').trim().toLowerCase();
  if (lower === 'learned' || lower === 'aprendida') return 'learned';
  if (lower === 'review' || lower === 'por repasar') return 'review';
  return 'new';
}

export function parseImportedVocabulary(
  content: string,
  fileName: string,
): {entries: VocabEntry[]; error?: string} {
  const trimmed = content.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return {entries: [], error: 'El archivo seleccionado está vacío.'};
  }

  const todayKey = getLocalDateKey();
  const isJson =
    fileName.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (isJson) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as {entries?: unknown}).entries)
          ? (parsed as {entries: unknown[]}).entries
          : null;

      if (!list) {
        return {
          entries: [],
          error: 'Formato JSON inválido. Se esperaba una lista de entradas o un objeto con "entries".',
        };
      }

      const valid: VocabEntry[] = [];
      for (const rawItem of list) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const item = rawItem as Record<string, unknown>;
        const phrase = String(item.phrase ?? item.frase ?? '').trim();
        const meaning = String(item.meaning ?? item.significado ?? '').trim();
        if (!phrase || !meaning) continue;

        valid.push({
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim()
              : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          phrase,
          meaning,
          example: String(item.example ?? item.ejemplo ?? '').trim(),
          createdAt:
            typeof item.createdAt === 'string' && item.createdAt.trim()
              ? item.createdAt.trim()
              : todayKey,
          status: normalizeStatus(typeof item.status === 'string' ? item.status : undefined),
          nextReviewAt:
            typeof item.nextReviewAt === 'string' && item.nextReviewAt.trim()
              ? item.nextReviewAt.trim()
              : todayKey,
          intervalDays: Number.isFinite(Number(item.intervalDays))
            ? Math.max(0, Number(item.intervalDays))
            : 0,
          reviewCount: Number.isFinite(Number(item.reviewCount))
            ? Math.max(0, Number(item.reviewCount))
            : 0,
        });
      }

      if (valid.length === 0) {
        return {
          entries: [],
          error: 'No se encontraron entradas válidas con frase y significado en el archivo JSON.',
        };
      }
      return {entries: valid};
    } catch {
      return {entries: [], error: 'No se pudo leer el archivo JSON. Revisa la sintaxis.'};
    }
  }

  // CSV parsing
  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return {
      entries: [],
      error: 'El archivo CSV debe incluir una fila de encabezados y al menos una entrada.',
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const phraseIdx = headers.findIndex((h) => h === 'phrase' || h === 'frase');
  const meaningIdx = headers.findIndex((h) => h === 'meaning' || h === 'significado');
  const exampleIdx = headers.findIndex((h) => h === 'example' || h === 'ejemplo');
  const createdIdx = headers.findIndex((h) => h === 'createdat' || h === 'fecha');
  const statusIdx = headers.findIndex((h) => h === 'status' || h === 'estado');
  const nextReviewIdx = headers.findIndex((h) => h === 'nextreviewat');
  const intervalIdx = headers.findIndex((h) => h === 'intervaldays');
  const reviewCountIdx = headers.findIndex((h) => h === 'reviewcount');

  if (phraseIdx === -1 || meaningIdx === -1) {
    return {
      entries: [],
      error: 'El CSV debe incluir las columnas "phrase" (o "frase") y "meaning" (o "significado").',
    };
  }

  const entries: VocabEntry[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const phrase = (cols[phraseIdx] ?? '').trim();
    const meaning = (cols[meaningIdx] ?? '').trim();
    if (!phrase || !meaning) continue;

    entries.push({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      phrase,
      meaning,
      example: exampleIdx >= 0 ? (cols[exampleIdx] ?? '').trim() : '',
      createdAt:
        createdIdx >= 0 && cols[createdIdx]
          ? cols[createdIdx].trim()
          : todayKey,
      status: normalizeStatus(statusIdx >= 0 ? cols[statusIdx] : undefined),
      nextReviewAt:
        nextReviewIdx >= 0 && cols[nextReviewIdx]
          ? cols[nextReviewIdx].trim()
          : todayKey,
      intervalDays:
        intervalIdx >= 0 && Number.isFinite(Number(cols[intervalIdx]))
          ? Math.max(0, Number(cols[intervalIdx]))
          : 0,
      reviewCount:
        reviewCountIdx >= 0 && Number.isFinite(Number(cols[reviewCountIdx]))
          ? Math.max(0, Number(cols[reviewCountIdx]))
          : 0,
    });
  }

  if (entries.length === 0) {
    return {
      entries: [],
      error: 'No se encontraron filas válidas en el archivo CSV.',
    };
  }

  return {entries};
}
