import React, {useEffect, useState} from 'react';
import {Pause, Play, RotateCcw} from 'lucide-react';
import {playCompletionChime} from '../../utils/sound';

interface ActivityTimerProps {
  allocatedMinutes: number;
  activityTitle: string;
  initialElapsedSeconds: number;
  onElapsedChange: (elapsedSeconds: number) => void;
  onTimerFinished?: () => void;
}

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ActivityTimer: React.FC<ActivityTimerProps> = ({
  allocatedMinutes,
  activityTitle,
  initialElapsedSeconds,
  onElapsedChange,
  onTimerFinished,
}) => {
  const totalSeconds = Math.max(60, allocatedMinutes * 60);
  const [elapsed, setElapsed] = useState<number>(() =>
    Math.min(initialElapsedSeconds, totalSeconds),
  );
  const [running, setRunning] = useState(false);

  // Sync if external reset or duration change reduces totalSeconds
  useEffect(() => {
    setElapsed(Math.min(initialElapsedSeconds, totalSeconds));
  }, [initialElapsedSeconds, totalSeconds]);

  useEffect(() => {
    if (!running) return;

    const timerId = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= totalSeconds) {
          setRunning(false);
          onElapsedChange(totalSeconds);
          playCompletionChime();
          onTimerFinished?.();
          return totalSeconds;
        }
        onElapsedChange(next);
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [running, totalSeconds, onElapsedChange, onTimerFinished]);

  const remaining = Math.max(0, totalSeconds - elapsed);
  const finished = remaining === 0;

  const handleToggle = () => {
    if (finished) {
      setElapsed(0);
      onElapsedChange(0);
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  };

  const handleReset = () => {
    setRunning(false);
    setElapsed(0);
    onElapsedChange(0);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        aria-live="off"
        className={`font-mono-tabular rounded-lg border px-2.5 py-1.5 text-sm font-medium ${
          finished
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            : running
              ? 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
              : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
        }`}
      >
        {finished ? '00:00 · Listo' : formatMMSS(remaining)}
      </div>

      <button
        type="button"
        onClick={handleToggle}
        aria-label={
          running
            ? `Pausar temporizador de ${activityTitle}`
            : finished
              ? `Reiniciar y comenzar temporizador de ${activityTitle}`
              : `Iniciar temporizador de ${activityTitle}`
        }
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        {running ? (
          <>
            <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Pausar
          </>
        ) : (
          <>
            <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {elapsed > 0 && !finished ? 'Continuar' : 'Temporizador'}
          </>
        )}
      </button>

      {elapsed > 0 && (
        <button
          type="button"
          onClick={handleReset}
          aria-label={`Reiniciar temporizador de ${activityTitle}`}
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          title="Reiniciar temporizador"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
