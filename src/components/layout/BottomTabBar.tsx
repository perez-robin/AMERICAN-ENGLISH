import React from 'react';
import {
  BarChart3,
  BookOpen,
  Clock,
  ExternalLink,
  Home,
} from 'lucide-react';
import type {TabId} from '../../types/app';

interface BottomTabBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const MOBILE_TABS: Array<{
  id: TabId;
  label: string;
  Icon: React.FC<{className?: string; 'aria-hidden'?: boolean}>;
}> = [
  {id: 'inicio', label: 'Inicio', Icon: Home},
  {id: 'rutina', label: 'Rutina', Icon: Clock},
  {id: 'recursos', label: 'Recursos', Icon: ExternalLink},
  {id: 'vocabulario', label: 'Vocabulario', Icon: BookOpen},
  {id: 'progreso', label: 'Progreso', Icon: BarChart3},
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe md:hidden dark:border-slate-800 dark:bg-slate-900/95"
    >
      <div className="grid h-[60px] grid-cols-5 items-center">
        {MOBILE_TABS.map(({id, label, Icon}) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                active
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden={true} />
              <span className="text-[11px] font-medium tracking-tight truncate max-w-full">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
