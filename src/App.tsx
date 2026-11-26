import {useEffect, useState} from 'react';
import {Moon, Sun, WifiOff} from 'lucide-react';
import {PWAInstallButton} from './components/common/PWAInstallButton';
import {BottomTabBar} from './components/layout/BottomTabBar';
import {TopNav} from './components/layout/TopNav';
import {HomeView} from './components/views/HomeView';
import {ProgressView} from './components/views/ProgressView';
import {ResourcesView} from './components/views/ResourcesView';
import {RoutineView} from './components/views/RoutineView';
import {VocabularyView} from './components/views/VocabularyView';
import {createEmptyDraft, getInitialAppState} from './data/defaults';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import type {
  AppState,
  CompletedSession,
  RoutineActivityId,
  RoutineDuration,
  TabId,
  VocabEntry,
} from './types/app';
import {
  clearAllAppData,
  getLocalDateKey,
  loadAppState,
  saveAppState,
} from './utils/storage';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const isOnline = useOnlineStatus();

  // Persist state locally and sync dark class + theme-color meta tag
  useEffect(() => {
    saveAppState(state);
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.theme === 'dark' ? '#020617' : '#F8FAFC',
      );
    }
  }, [state]);

  // Roll over today's draft automatically if day changes while app stays open
  useEffect(() => {
    const todayKey = getLocalDateKey();
    if (state.todayDraft.dateKey !== todayKey) {
      setState((prev) => ({
        ...prev,
        todayDraft: createEmptyDraft(todayKey),
      }));
    }
  }, [activeTab, state.todayDraft.dateKey]);

  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleStartSession = () => {
    setActiveTab('rutina');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleChangeDuration = (duration: RoutineDuration) => {
    setState((prev) => ({...prev, duration}));
  };

  const handleMoveActivity = (index: number, direction: 'up' | 'down') => {
    setState((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.routineOrder.length) {
        return prev;
      }
      const nextOrder = [...prev.routineOrder];
      const [moved] = nextOrder.splice(index, 1);
      nextOrder.splice(targetIndex, 0, moved);
      return {...prev, routineOrder: nextOrder};
    });
  };

  const handleToggleActivityEnabled = (id: RoutineActivityId) => {
    setState((prev) => {
      const enabledCount = prev.routineOrder.filter((a) => a.enabled).length;
      const target = prev.routineOrder.find((a) => a.id === id);
      if (target?.enabled && enabledCount <= 1) {
        return prev;
      }
      return {
        ...prev,
        routineOrder: prev.routineOrder.map((item) =>
          item.id === id ? {...item, enabled: !item.enabled} : item,
        ),
      };
    });
  };

  const handleToggleActivityCompleted = (id: RoutineActivityId) => {
    setState((prev) => {
      const current = prev.todayDraft.activities[id] ?? {
        completed: false,
        note: '',
        elapsedSeconds: 0,
      };
      return {
        ...prev,
        todayDraft: {
          ...prev.todayDraft,
          activities: {
            ...prev.todayDraft.activities,
            [id]: {
              ...current,
              completed: !current.completed,
            },
          },
        },
      };
    });
  };

  const handleUpdateActivityNote = (id: RoutineActivityId, note: string) => {
    setState((prev) => {
      const current = prev.todayDraft.activities[id] ?? {
        completed: false,
        note: '',
        elapsedSeconds: 0,
      };
      return {
        ...prev,
        todayDraft: {
          ...prev.todayDraft,
          activities: {
            ...prev.todayDraft.activities,
            [id]: {
              ...current,
              note,
            },
          },
        },
      };
    });
  };

  const handleUpdateActivityElapsed = (
    id: RoutineActivityId,
    elapsedSeconds: number,
  ) => {
    setState((prev) => {
      const current = prev.todayDraft.activities[id] ?? {
        completed: false,
        note: '',
        elapsedSeconds: 0,
      };
      return {
        ...prev,
        todayDraft: {
          ...prev.todayDraft,
          activities: {
            ...prev.todayDraft.activities,
            [id]: {
              ...current,
              elapsedSeconds,
            },
          },
        },
      };
    });
  };

  const handleSaveCompletedSession = (session: CompletedSession) => {
    setState((prev) => ({
      ...prev,
      completedSessions: [...prev.completedSessions, session],
    }));
  };

  const handleResetTodayDraft = () => {
    const todayKey = getLocalDateKey();
    setState((prev) => ({
      ...prev,
      todayDraft: createEmptyDraft(todayKey),
    }));
  };

  const handleAddVocab = (entry: VocabEntry) => {
    setState((prev) => ({
      ...prev,
      vocabulary: [entry, ...prev.vocabulary],
    }));
  };

  const handleUpdateVocab = (entry: VocabEntry) => {
    setState((prev) => ({
      ...prev,
      vocabulary: prev.vocabulary.map((item) =>
        item.id === entry.id ? entry : item,
      ),
    }));
  };

  const handleDeleteVocab = (id: string) => {
    setState((prev) => ({
      ...prev,
      vocabulary: prev.vocabulary.filter((item) => item.id !== id),
    }));
  };

  const handleImportVocab = (imported: VocabEntry[]) => {
    setState((prev) => {
      const existingPhrases = new Set(
        prev.vocabulary.map((v) => v.phrase.trim().toLowerCase()),
      );
      const uniqueNew = imported.filter(
        (item) => !existingPhrases.has(item.phrase.trim().toLowerCase()),
      );
      return {
        ...prev,
        vocabulary: [...uniqueNew, ...prev.vocabulary],
      };
    });
  };

  const handleClearAllData = () => {
    clearAllAppData();
    const fresh = getInitialAppState(getLocalDateKey());
    setState({...fresh, theme: state.theme});
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Saltar al contenido principal
      </a>

      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onStartSession={handleStartSession}
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
      />

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 md:pb-12 md:pt-6"
      >
        {/* Workspace Utility Toolbar (non-sticky: theme, install, offline state) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Almacenamiento local en este navegador</span>
            {!isOnline && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 font-medium text-amber-800 dark:text-amber-300"
                >
                  <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Sin conexión (enlaces externos no disponibles)
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-pressed={state.theme === 'dark'}
              className="hidden min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap md:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {state.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Modo claro
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Modo oscuro
                </>
              )}
            </button>
          </div>
        </div>

        {activeTab === 'inicio' && (
          <HomeView
            state={state}
            onStartSession={handleStartSession}
            onNavigate={handleSelectTab}
          />
        )}

        {activeTab === 'rutina' && (
          <RoutineView
            state={state}
            onChangeDuration={handleChangeDuration}
            onMoveActivity={handleMoveActivity}
            onToggleActivityEnabled={handleToggleActivityEnabled}
            onToggleActivityCompleted={handleToggleActivityCompleted}
            onUpdateActivityNote={handleUpdateActivityNote}
            onUpdateActivityElapsed={handleUpdateActivityElapsed}
            onSaveCompletedSession={handleSaveCompletedSession}
            onResetTodayDraft={handleResetTodayDraft}
          />
        )}

        {activeTab === 'recursos' && <ResourcesView />}

        {activeTab === 'vocabulario' && (
          <VocabularyView
            entries={state.vocabulary}
            onAddEntry={handleAddVocab}
            onUpdateEntry={handleUpdateVocab}
            onDeleteEntry={handleDeleteVocab}
            onImportEntries={handleImportVocab}
          />
        )}

        {activeTab === 'progreso' && (
          <ProgressView
            sessions={state.completedSessions}
            vocabularyCount={state.vocabulary.length}
            onClearAllData={handleClearAllData}
          />
        )}

        <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              American English Daily · Organizador personal sin cuentas ni envío
              de datos a terceros.
            </p>
            <p>
              Los sitios enlazados en Recursos pertenecen a sus respectivos
              autores e instituciones.
            </p>
          </div>
        </footer>
      </main>

      <BottomTabBar activeTab={activeTab} onSelectTab={handleSelectTab} />
    </div>
  );
}
