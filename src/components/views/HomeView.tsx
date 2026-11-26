import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
} from 'lucide-react';
import {allocateRoutineMinutes} from '../../data/defaults';
import type {AppState, TabId} from '../../types/app';
import {
  calculateStreaks,
  formatTodayFullDate,
  getCurrentWeekSummary,
  getLocalDateKey,
} from '../../utils/storage';

interface HomeViewProps {
  state: AppState;
  onStartSession: () => void;
  onNavigate: (tab: TabId) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  onStartSession,
  onNavigate,
}) => {
  const todayKey = getLocalDateKey();
  const activeActivities = state.routineOrder.filter((item) => item.enabled);
  const allocations = allocateRoutineMinutes(state.routineOrder, state.duration);

  const completedTodayCount = activeActivities.filter(
    (item) => state.todayDraft.activities[item.id]?.completed,
  ).length;

  const todayLoggedMinutes = state.completedSessions
    .filter((s) => s.dateKey === todayKey)
    .reduce((sum, s) => sum + s.loggedMinutes, 0);

  const totalMinutesAllTime = state.completedSessions.reduce(
    (sum, s) => sum + s.loggedMinutes,
    0,
  );

  const {currentStreak} = calculateStreaks(state.completedSessions, todayKey);
  const weekDays = getCurrentWeekSummary(state.completedSessions);
  const maxWeekMinutes = Math.max(30, ...weekDays.map((d) => d.minutes));
  const weekTotalMinutes = weekDays.reduce((sum, d) => sum + d.minutes, 0);

  const hasAnyData =
    state.completedSessions.length > 0 ||
    state.vocabulary.length > 0 ||
    completedTodayCount > 0;

  return (
    <div className="space-y-8">
      {/* Hero / Today's Overview */}
      <section
        aria-labelledby="home-hero-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <p className="text-sm font-medium capitalize text-slate-500 dark:text-slate-400">
              {formatTodayFullDate()}
            </p>
            <h1
              id="home-hero-heading"
              className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance] dark:text-slate-100"
            >
              Tu rutina diaria de inglés estadounidense
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Organiza tu práctica diaria en bloques enfocados de escucha,
              vocabulario, habla, pronunciación y escritura, con tus datos
              guardados únicamente en este navegador.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartSession}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Empezar sesión
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('recursos')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Ver recursos gratuitos
              </button>
            </div>
          </div>

          {/* Right Summary Panel */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Rutina de hoy
              </h2>
              <span className="font-mono-tabular text-sm font-medium text-blue-700 dark:text-blue-400">
                {state.duration} min · {completedTodayCount}/{activeActivities.length} listas
              </span>
            </div>

            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {activeActivities.map((item) => {
                const isDone = Boolean(
                  state.todayDraft.activities[item.id]?.completed,
                );
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <span
                      className={`flex items-center gap-2 ${
                        isDone
                          ? 'text-slate-500 line-through dark:text-slate-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          isDone
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.title}</span>
                    </span>
                    <span className="font-mono-tabular text-xs text-slate-500 shrink-0 dark:text-slate-400">
                      {allocations[item.id]} min
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section aria-label="Resumen de tiempo de estudio">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Estudio hoy
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {todayLoggedMinutes} min
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Meta actual: {state.duration} min
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tiempo total acumulado
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {totalMinutesAllTime} min
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {state.completedSessions.length}{' '}
              {state.completedSessions.length === 1
                ? 'sesión guardada'
                : 'sesiones guardadas'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Racha actual
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {currentStreak} {currentStreak === 1 ? 'día' : 'días'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Días consecutivos con sesión
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Frases guardadas
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {state.vocabulary.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              En tu lista de vocabulario
            </p>
          </div>
        </div>
      </section>

      {/* Weekly Progress + Onboarding when empty */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="home-weekly-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="home-weekly-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Progreso semanal
            </h2>
            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              {weekTotalMinutes} min esta semana
            </span>
          </div>

          {state.completedSessions.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Aún no hay sesiones registradas esta semana
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Cuando completes y guardes tu primera rutina, verás aquí tus
                minutos reales por día.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-3">
              {weekDays.map((day) => {
                const heightPct =
                  day.minutes > 0
                    ? Math.max(14, Math.round((day.minutes / maxWeekMinutes) * 100))
                    : 0;
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center gap-2"
                  >
                    <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                      {day.minutes > 0 ? `${day.minutes}m` : '—'}
                    </span>
                    <div className="flex h-28 w-full max-w-[40px] items-end rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                      <div
                        style={{height: `${heightPct}%`}}
                        className={`w-full rounded-md transition-all ${
                          day.minutes > 0
                            ? 'bg-blue-700 dark:bg-blue-500'
                            : 'bg-transparent'
                        }`}
                        aria-label={`${day.shortLabel}: ${day.minutes} minutos`}
                      />
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        day.isToday
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {day.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Instructions for beginners / Quick Actions */}
        <section
          aria-labelledby="home-guide-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2
            id="home-guide-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {hasAnyData ? 'Accesos rápidos' : 'Cómo comenzar hoy'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {hasAnyData
              ? 'Continúa tu práctica diaria en tres áreas clave.'
              : 'Sigue estos tres pasos simples para tu primera sesión:'}
          </p>

          <ol className="mt-5 space-y-4">
            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={onStartSession}
                  className="text-left text-sm font-semibold text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                >
                  1. Elige 30, 60 o 90 minutos en Rutina
                </button>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Usa el temporizador opcional, anota tus observaciones y guarda
                  la sesión al terminar.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onNavigate('recursos')}
                  className="text-left text-sm font-semibold text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                >
                  2. Practica con recursos gratuitos externos
                </button>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Abre sitios confiables para escucha, fonética estadounidense y
                  gramática cuando tengas conexión.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onNavigate('vocabulario')}
                  className="text-left text-sm font-semibold text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                >
                  3. Guarda frases reales en Vocabulario
                </button>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Anota frases completas con tu propio ejemplo y repásalas con
                  tarjetas locales.
                </p>
              </div>
            </li>
          </ol>
        </section>
      </div>
    </div>
  );
};
