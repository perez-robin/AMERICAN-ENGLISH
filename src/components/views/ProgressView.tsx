import React, {useState} from 'react';
import {Trash2} from 'lucide-react';
import type {CompletedSession} from '../../types/app';
import {
  calculateStreaks,
  formatReadableDate,
  getCurrentWeekSummary,
  getLocalDateKey,
} from '../../utils/storage';
import {ConfirmDialog} from '../common/ConfirmDialog';

interface ProgressViewProps {
  sessions: CompletedSession[];
  vocabularyCount: number;
  onClearAllData: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  sessions,
  vocabularyCount,
  onClearAllData,
}) => {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const todayKey = getLocalDateKey();
  const totalSessions = sessions.length;
  const totalMinutes = sessions.reduce((sum, s) => sum + s.loggedMinutes, 0);
  const {currentStreak, bestStreak} = calculateStreaks(sessions, todayKey);
  const weekDays = getCurrentWeekSummary(sessions);
  const maxWeekMinutes = Math.max(30, ...weekDays.map((d) => d.minutes));
  const weekMinutes = weekDays.reduce((sum, d) => sum + d.minutes, 0);

  const sortedSessions = [...sessions].sort((a, b) =>
    b.completedAt.localeCompare(a.completedAt),
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Progreso
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Registro real basado únicamente en las sesiones que completas y
          guardas en este dispositivo.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sesiones completadas
            </p>
            <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {totalSessions}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Minutos estudiados
            </p>
            <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {totalMinutes}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Racha actual
            </p>
            <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {currentStreak} {currentStreak === 1 ? 'día' : 'días'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Mejor racha
            </p>
            <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {bestStreak} {bestStreak === 1 ? 'día' : 'días'}
            </p>
          </div>
        </div>
      </section>

      {/* Weekly Chart */}
      <section
        aria-labelledby="progress-week-title"
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="progress-week-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Vista semanal (lunes a domingo)
          </h2>
          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            {weekMinutes} min acumulados esta semana
          </span>
        </div>

        {totalSessions === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-950/50">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Todavía no hay datos de estudio
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Completa actividades en la pestaña Rutina y selecciona «Finalizar
              sesión» para guardar tu avance real.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-4">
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
                  <span className="font-mono-tabular text-xs text-slate-600 dark:text-slate-300">
                    {day.minutes > 0 ? `${day.minutes}m` : '0m'}
                  </span>
                  <div className="flex h-32 w-full max-w-[44px] items-end rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                    <div
                      style={{height: `${heightPct}%`}}
                      className={`w-full rounded-lg ${
                        day.minutes > 0
                          ? 'bg-blue-700 dark:bg-blue-500'
                          : 'bg-transparent'
                      }`}
                    />
                  </div>
                  <div className="text-center">
                    <p
                      className={`text-xs font-medium ${
                        day.isToday
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {day.shortLabel}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-slate-400">
                      {day.dayNumber}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Session History */}
      <section
        aria-labelledby="progress-history-title"
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2
          id="progress-history-title"
          className="text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          Historial de sesiones
        </h2>

        {sortedSessions.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            No hay sesiones registradas por ahora.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {sortedSessions.map((session) => {
              const doneActivities = session.activities.filter(
                (a) => a.completed,
              );
              return (
                <li key={session.id} className="py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatReadableDate(session.dateKey)}
                    </p>
                    <p className="font-mono-tabular text-xs font-medium text-blue-700 dark:text-blue-400">
                      {session.loggedMinutes} min estudiados · Meta{' '}
                      {session.durationMinutes} min
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Actividades completadas:{' '}
                    {doneActivities.map((a) => a.title).join(' · ') ||
                      'Ninguna'}
                  </p>
                  {doneActivities.some((a) => a.note) && (
                    <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {doneActivities
                        .filter((a) => a.note)
                        .map((a) => (
                          <p key={a.id}>
                            <span className="font-medium">{a.title}:</span>{' '}
                            {a.note}
                          </p>
                        ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Local Data Management */}
      <section
        aria-labelledby="progress-data-title"
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="progress-data-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Datos guardados en este navegador
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Tienes {totalSessions} sesiones, {vocabularyCount} frases de
              vocabulario y tu configuración de rutina guardadas localmente.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/50"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Borrar todos los datos
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Borrar todos los datos guardados"
        description="Se eliminarán de forma permanente todas tus sesiones completadas, rachas, notas del día, frases de vocabulario y preferencias de rutina guardadas en este navegador. Si quieres conservar tu vocabulario, expórtalo primero en CSV o JSON."
        confirmLabel="Sí, borrar todo"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onClearAllData();
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
};
