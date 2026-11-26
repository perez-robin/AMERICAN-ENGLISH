import React, {useState} from 'react';
import {ExternalLink, WifiOff} from 'lucide-react';
import {EXTERNAL_RESOURCES, RESOURCE_SKILLS} from '../../data/defaults';
import {useOnlineStatus} from '../../hooks/useOnlineStatus';
import type {ResourceSkill} from '../../types/app';

export const ResourcesView: React.FC = () => {
  const [selectedSkill, setSelectedSkill] = useState<'all' | ResourceSkill>(
    'all',
  );
  const isOnline = useOnlineStatus();

  const filteredResources =
    selectedSkill === 'all'
      ? EXTERNAL_RESOURCES
      : EXTERNAL_RESOURCES.filter((res) => res.skills.includes(selectedSkill));

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Recursos gratuitos
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Directorio de herramientas y cursos abiertos mantenidos por sus
          respectivas instituciones y autores. Todos los enlaces se abren en una
          pestaña nueva fuera de American English Daily y requieren conexión a
          internet.
        </p>

        {!isOnline && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Estás sin conexión. Puedes consultar la lista, pero necesitarás
              internet para abrir los sitios externos.
            </span>
          </div>
        )}

        {/* Skill Filter Controls */}
        <div
          role="group"
          aria-label="Filtrar recursos por habilidad"
          className="mt-5 flex flex-wrap gap-2"
        >
          {RESOURCE_SKILLS.map((skill) => {
            const active = selectedSkill === skill.id;
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkill(skill.id)}
                aria-pressed={active}
                className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-700 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {skill.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Resource Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredResources.map((resource) => (
          <article
            key={resource.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {resource.primarySkillLabel}
              </p>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {resource.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {resource.provider}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {resource.description}
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Sitio externo · Requiere internet
              </p>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:border-blue-700 hover:bg-blue-700 hover:text-white whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-500 dark:hover:bg-blue-600"
              >
                Abrir recurso
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
