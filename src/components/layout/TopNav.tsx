import React from 'react';
import {Moon, Sun} from 'lucide-react';
import type {TabId, ThemeMode} from '../../types/app';

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onStartSession: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{id: TabId; label: string}> = [
  {id: 'inicio', label: 'Inicio'},
  {id: 'rutina', label: 'Rutina'},
  {id: 'recursos', label: 'Recursos'},
  {id: 'vocabulario', label: 'Vocabulario'},
  {id: 'progreso', label: 'Progreso'},
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  onStartSession,
  theme,
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
      {/* Desktop Top Bar: strict 3-zone contract */}
      <div className="mx-auto hidden h-16 max-w-6xl items-center justify-between gap-8 px-6 md:flex">
        <button
          type="button"
          onClick={() => onSelectTab('inicio')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors dark:text-slate-100 dark:hover:text-blue-400"
        >
          American English Daily
        </button>

        <nav aria-label="Navegación principal" className="flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-blue-700 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onStartSession}
            className="min-h-[40px] rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Empezar sesión
          </button>
        </div>
      </div>

      {/* Mobile Compact Top Bar (48px height, keeps sticky height well under 15%) */}
      <div className="flex h-12 items-center justify-between px-4 md:hidden">
        <button
          type="button"
          onClick={() => onSelectTab('inicio')}
          className="font-display text-base font-bold tracking-tight text-slate-900 truncate dark:text-slate-100"
        >
          American English Daily
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Moon className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
};
