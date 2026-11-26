import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import {allocateRoutineMinutes} from '../../data/defaults';
import type {
  AppState,
  CompletedSession,
  RoutineActivityId,
  RoutineDuration,
} from '../../types/app';
import {getLocalDateKey} from '../../utils/storage';
import {ActivityTimer} from '../common/ActivityTimer';

interface RoutineViewProps {
  state: AppState;
  onChangeDuration: (duration: RoutineDuration) => void;
  onMoveActivity: (index: number, direction: 'up' | 'down') => void;
  onToggleActivityEnabled: (id: RoutineActivityId) => void;
  onToggleActivityCompleted: (id: RoutineActivityId) => void;
  onUpdateActivityNote: (id: RoutineActivityId, note: string) => void;
  onUpdateActivityElapsed: (id: RoutineActivityId, seconds: number) => void;
  onSaveCompletedSession: (session: CompletedSession) => void;
  onResetTodayDraft: () => void;
}

const DURATIONS: RoutineDuration[] = [30, 60, 90];

export const RoutineView: React.FC<RoutineViewProps> = ({
  state,
  onChangeDuration,
  onMoveActivity,
  onToggleActivityEnabled,
  onToggleActivityCompleted,
  onUpdateActivityNote,
  onUpdateActivityElapsed,
  onSaveCompletedSession,
  onResetTodayDraft,
}) => {
  const [showDisabled, setShowDisabled] = useState(false);
  const [summarySession, setSummarySession] = useState<CompletedSession | null>(
    null,
  );
  const [sessionSavedNotice, setSessionSavedNotice] = useState(false);

  const allocations = allocateRoutineMinutes(state.routineOrder, state.duration);
  const enabledActivities = state.routineOrder.filter((item) => item.enabled);
  const disabledCount = state.routineOrder.length - enabledActivities.length;

  const completedCount = enabledActivities.filter(
    (item) => state.todayDraft.activities[item.id]?.completed,
  ).length;

  const completedMinutes = enabledActivities.reduce((sum, item) => {
    const isDone = state.todayDraft.activities[item.id]?.completed;
    return isDone ? sum + allocations[item.id] : sum;
  }, 0);

  const visibleActivities = showDisabled
    ? state.routineOrder
    : enabledActivities;

  const handleFinishSession = () => {
    const todayKey = getLocalDateKey();
    const activitiesSummary = enabledActivities.map((item) => {
      const draft = state.todayDraft.activities[item.id];
      return {
        id: item.id,
        title: item.title,
        allocatedMinutes: allocations[item.id],
        completed: Boolean(draft?.completed),
        note: (draft?.note ?? '').trim(),
      };
    });

    const loggedMinutes = activitiesSummary.reduce(
      (sum, item) => (item.completed ? sum + item.allocatedMinutes : sum),
      0,
    );

    const draftSession: CompletedSession = {
      id: `session-${Date.now()}`,
      dateKey: todayKey,
      completedAt: new Date().toISOString(),
      durationMinutes: state.duration,
      loggedMinutes,
      activities: activitiesSummary,
    };

    setSummarySession(draftSession);
    setSessionSavedNotice(false);
  };

  const handleConfirmSaveSession = () => {
    if (!summarySession) return;
    onSaveCompletedSession(summarySession);
    setSessionSavedNotice(true);
  };

  const handleStartNewSession = () => {
    setSummarySession(null);
    setSessionSavedNotice(false);
    onResetTodayDraft();
  };

  return (
    <div className="space-y-6">
      {/* Header & Duration Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              Rutina diaria
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Elige la duración total y organiza el orden o estado de cada
              bloque de práctica.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Duración de la rutina"
              className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
            >
              {DURATIONS.map((mins) => {
                const active = state.duration === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onChangeDuration(mins)}
                    aria-pressed={active}
                    className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
                    }`}
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>

            {disabledCount > 0 && (
              <button
                type="button"
                onClick={() => setShowDisabled((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {showDisabled ? (
                  <>
                    <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Ocultar desactivadas ({disabledCount})
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Mostrar desactivadas ({disabledCount})
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Progress Summary Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
              {completedCount} de {enabledActivities.length} actividades
              completadas
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {completedMinutes} de {state.duration} min marcados
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleStartNewSession}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Reiniciar hoy
            </button>
            <button
              type="button"
              onClick={handleFinishSession}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Finalizar sesión
            </button>
          </div>
        </div>
      </section>

      {/* Session Summary Card */}
      {summarySession && (
        <section
          aria-labelledby="session-summary-title"
          className="rounded-2xl border border-blue-200 bg-blue-50/60 p-6 dark:border-blue-900 dark:bg-blue-950/30"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2
                id="session-summary-title"
                className="font-display text-xl font-bold text-slate-900 dark:text-slate-100"
              >
                Resumen de la sesión
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Completaste{' '}
                <span className="font-mono-tabular font-semibold">
                  {
                    summarySession.activities.filter((item) => item.completed)
                      .length
                  }
                </span>{' '}
                de{' '}
                <span className="font-mono-tabular font-semibold">
                  {summarySession.activities.length}
                </span>{' '}
                actividades ({summarySession.loggedMinutes} minutos efectivos).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!sessionSavedNotice ? (
                <button
                  type="button"
                  disabled={summarySession.loggedMinutes === 0}
                  onClick={handleConfirmSaveSession}
                  className="min-h-[44px] rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Guardar en Progreso
                </button>
              ) : (
                <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Sesión guardada
                </span>
              )}
              <button
                type="button"
                onClick={() => setSummarySession(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Seguir editando
              </button>
            </div>
          </div>

          {summarySession.loggedMinutes === 0 && (
            <p className="mt-3 text-sm text-amber-800 dark:text-amber-300">
              Marca al menos una actividad como completada antes de guardar la
              sesión en tu historial.
            </p>
          )}

          <ul className="mt-4 divide-y divide-blue-200/70 rounded-xl border border-blue-200/80 bg-white px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {summarySession.activities.map((item) => (
              <li key={item.id} className="py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {item.completed ? '✓ ' : '○ '}
                    {item.title}
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    {item.completed ? `${item.allocatedMinutes} min` : 'Pendiente'}
                  </span>
                </div>
                {item.note && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Nota: {item.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Activity Cards */}
      <div className="space-y-4">
        {visibleActivities.map((activity) => {
          const realIndex = state.routineOrder.findIndex(
            (a) => a.id === activity.id,
          );
          const draft = state.todayDraft.activities[activity.id] ?? {
            completed: false,
            note: '',
            elapsedSeconds: 0,
          };
          const mins = allocations[activity.id];
          const canDisable =
            !activity.enabled || enabledActivities.length > 1;

          return (
            <article
              key={activity.id}
              aria-labelledby={`activity-title-${activity.id}`}
              className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
                !activity.enabled
                  ? 'border-slate-200 bg-slate-100/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
                  : draft.completed
                    ? 'border-emerald-200 bg-white dark:border-emerald-900/80 dark:bg-slate-900'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={draft.completed}
                    disabled={!activity.enabled}
                    onClick={() => onToggleActivityCompleted(activity.id)}
                    aria-label={`Marcar "${activity.title}" como completada`}
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      !activity.enabled
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-300 dark:border-slate-700 dark:bg-slate-800'
                        : draft.completed
                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                          : 'border-slate-300 bg-white text-transparent hover:border-blue-600 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-blue-400'
                    }`}
                  >
                    <Check className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <h2
                        id={`activity-title-${activity.id}`}
                        className={`text-lg font-semibold ${
                          draft.completed
                            ? 'text-slate-500 line-through dark:text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {activity.title}
                      </h2>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        · {activity.englishSubtitle}
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-blue-700 dark:text-blue-400">
                        · {activity.enabled ? `${mins} min` : 'Desactivada'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {activity.description}
                    </p>
                  </div>
                </div>

                {/* Reorder & Enable/Disable Controls */}
                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-start">
                  <button
                    type="button"
                    disabled={realIndex === 0}
                    onClick={() => onMoveActivity(realIndex, 'up')}
                    aria-label={`Subir ${activity.title}`}
                    title="Subir"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={realIndex === state.routineOrder.length - 1}
                    onClick={() => onMoveActivity(realIndex, 'down')}
                    aria-label={`Bajar ${activity.title}`}
                    title="Bajar"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={!canDisable}
                    onClick={() => onToggleActivityEnabled(activity.id)}
                    className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    title={
                      !canDisable
                        ? 'Debe quedar al menos una actividad activa'
                        : undefined
                    }
                  >
                    {activity.enabled ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              </div>

              {activity.enabled && (
                <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-12 sm:items-start dark:border-slate-800">
                  <div className="sm:col-span-5">
                    <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      Temporizador opcional
                    </p>
                    <ActivityTimer
                      allocatedMinutes={mins}
                      activityTitle={activity.title}
                      initialElapsedSeconds={draft.elapsedSeconds}
                      onElapsedChange={(secs) =>
                        onUpdateActivityElapsed(activity.id, secs)
                      }
                    />
                  </div>

                  <div className="sm:col-span-7">
                    <label
                      htmlFor={`note-${activity.id}`}
                      className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400"
                    >
                      Nota breve (qué practicaste hoy)
                    </label>
                    <textarea
                      id={`note-${activity.id}`}
                      rows={2}
                      value={draft.note}
                      onChange={(e) =>
                        onUpdateActivityNote(activity.id, e.target.value)
                      }
                      placeholder="Ejemplo: Episodio de ELLLO sobre rutinas diarias, repetí 5 frases..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:bg-slate-900"
                    />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
