export type TabId = 'inicio' | 'rutina' | 'recursos' | 'vocabulario' | 'progreso';

export type ThemeMode = 'light' | 'dark';

export type RoutineDuration = 30 | 60 | 90;

export type RoutineActivityId =
  | 'listening'
  | 'vocabulary'
  | 'speaking'
  | 'pronunciation'
  | 'writing';

export interface RoutineActivityConfig {
  id: RoutineActivityId;
  title: string;
  englishSubtitle: string;
  description: string;
  weight: number;
  enabled: boolean;
}

export interface TodayActivityProgress {
  completed: boolean;
  note: string;
  elapsedSeconds: number;
}

export interface TodaySessionDraft {
  dateKey: string;
  activities: Record<RoutineActivityId, TodayActivityProgress>;
}

export interface CompletedSessionActivity {
  id: RoutineActivityId;
  title: string;
  allocatedMinutes: number;
  completed: boolean;
  note: string;
}

export interface CompletedSession {
  id: string;
  dateKey: string;
  completedAt: string;
  durationMinutes: RoutineDuration;
  loggedMinutes: number;
  activities: CompletedSessionActivity[];
}

export type ResourceSkill =
  | 'escucha'
  | 'pronunciación'
  | 'vocabulario'
  | 'gramática'
  | 'curso general';

export interface ExternalResource {
  id: string;
  name: string;
  url: string;
  provider: string;
  skills: ResourceSkill[];
  primarySkillLabel: string;
  description: string;
}

export type VocabStatus = 'new' | 'review' | 'learned';

export type ReviewRating = 'again' | 'hard' | 'easy';

export interface VocabEntry {
  id: string;
  phrase: string;
  meaning: string;
  example: string;
  createdAt: string;
  status: VocabStatus;
  nextReviewAt: string;
  intervalDays: number;
  reviewCount: number;
}

export interface AppState {
  theme: ThemeMode;
  duration: RoutineDuration;
  routineOrder: RoutineActivityConfig[];
  todayDraft: TodaySessionDraft;
  completedSessions: CompletedSession[];
  vocabulary: VocabEntry[];
}
