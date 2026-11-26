import React, {useMemo, useRef, useState} from 'react';
import {
  Check,
  Download,
  Edit3,
  Plus,
  RotateCw,
  Search,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type {ReviewRating, VocabEntry, VocabStatus} from '../../types/app';
import {
  applySimpleSpacedRepetition,
  exportVocabularyToCsv,
  exportVocabularyToJson,
  formatReadableDate,
  getLocalDateKey,
  parseImportedVocabulary,
} from '../../utils/storage';
import {ConfirmDialog} from '../common/ConfirmDialog';

interface VocabularyViewProps {
  entries: VocabEntry[];
  onAddEntry: (entry: VocabEntry) => void;
  onUpdateEntry: (entry: VocabEntry) => void;
  onDeleteEntry: (id: string) => void;
  onImportEntries: (imported: VocabEntry[]) => void;
}

type VocabSubTab = 'list' | 'review';
type StatusFilter = 'all' | VocabStatus;

const STATUS_LABELS: Record<VocabStatus, string> = {
  new: 'Nueva',
  review: 'Por repasar',
  learned: 'Aprendida',
};

function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const VocabularyView: React.FC<VocabularyViewProps> = ({
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onImportEntries,
}) => {
  const todayKey = getLocalDateKey();
  const [subTab, setSubTab] = useState<VocabSubTab>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Add / Edit form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [phrase, setPhrase] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<VocabEntry | null>(null);

  // Import/export feedback
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Flashcard review state
  const [revealed, setRevealed] = useState(false);
  const [practiceAll, setPracticeAll] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);

  const dueEntries = useMemo(
    () =>
      entries.filter(
        (item) => item.status === 'new' || item.nextReviewAt <= todayKey,
      ),
    [entries, todayKey],
  );

  const reviewQueue = practiceAll ? entries : dueEntries;
  const activeCard =
    reviewQueue.length > 0
      ? reviewQueue[reviewIndex % reviewQueue.length]
      : null;

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        item.phrase.toLowerCase().includes(query) ||
        item.meaning.toLowerCase().includes(query) ||
        item.example.toLowerCase().includes(query)
      );
    });
  }, [entries, searchQuery, statusFilter]);

  const canSpeak =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleSpeak = (text: string) => {
    if (!canSpeak) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore speech synthesis errors on unsupported browsers
    }
  };

  const openAddForm = () => {
    setEditingId(null);
    setPhrase('');
    setMeaning('');
    setExample('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (entry: VocabEntry) => {
    setEditingId(entry.id);
    setPhrase(entry.phrase);
    setMeaning(entry.meaning);
    setExample(entry.example);
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhrase = phrase.trim();
    const cleanMeaning = meaning.trim();
    const cleanExample = example.trim();

    if (!cleanPhrase || !cleanMeaning) {
      setFormError('Escribe la frase en inglés y su significado en español.');
      return;
    }

    if (editingId) {
      const existing = entries.find((item) => item.id === editingId);
      if (existing) {
        onUpdateEntry({
          ...existing,
          phrase: cleanPhrase,
          meaning: cleanMeaning,
          example: cleanExample,
        });
      }
      setFeedbackMessage({
        type: 'success',
        text: 'Entrada de vocabulario actualizada.',
      });
    } else {
      const newEntry: VocabEntry = {
        id: `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        phrase: cleanPhrase,
        meaning: cleanMeaning,
        example: cleanExample,
        createdAt: todayKey,
        status: 'new',
        nextReviewAt: todayKey,
        intervalDays: 0,
        reviewCount: 0,
      };
      onAddEntry(newEntry);
      setFeedbackMessage({
        type: 'success',
        text: 'Frase guardada en tu vocabulario local.',
      });
    }

    setFormOpen(false);
    setEditingId(null);
    setPhrase('');
    setMeaning('');
    setExample('');
    setFormError(null);
  };

  const handleRateCard = (rating: ReviewRating) => {
    if (!activeCard) return;
    const updated = applySimpleSpacedRepetition(activeCard, rating, todayKey);
    onUpdateEntry(updated);
    setRevealed(false);
    if (rating === 'again' && reviewQueue.length > 1) {
      setReviewIndex((prev) => (prev + 1) % reviewQueue.length);
    } else if (practiceAll && reviewQueue.length > 1) {
      setReviewIndex((prev) => (prev + 1) % reviewQueue.length);
    } else {
      setReviewIndex(0);
    }
  };

  const handleExportJson = () => {
    if (entries.length === 0) {
      setFeedbackMessage({
        type: 'error',
        text: 'No hay entradas para exportar.',
      });
      return;
    }
    const content = exportVocabularyToJson(entries);
    downloadTextFile(
      content,
      `american-english-daily-vocabulario-${todayKey}.json`,
      'application/json;charset=utf-8',
    );
    setFeedbackMessage({
      type: 'success',
      text: `Se exportaron ${entries.length} entradas en formato JSON.`,
    });
  };

  const handleExportCsv = () => {
    if (entries.length === 0) {
      setFeedbackMessage({
        type: 'error',
        text: 'No hay entradas para exportar.',
      });
      return;
    }
    const content = exportVocabularyToCsv(entries);
    downloadTextFile(
      content,
      `american-english-daily-vocabulario-${todayKey}.csv`,
      'text/csv;charset=utf-8',
    );
    setFeedbackMessage({
      type: 'success',
      text: `Se exportaron ${entries.length} entradas en formato CSV.`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const {entries: parsedEntries, error} = parseImportedVocabulary(
        text,
        file.name,
      );
      if (error) {
        setFeedbackMessage({type: 'error', text: error});
      } else {
        onImportEntries(parsedEntries);
        setFeedbackMessage({
          type: 'success',
          text: `Se importaron ${parsedEntries.length} entradas correctamente.`,
        });
      }
    } catch {
      setFeedbackMessage({
        type: 'error',
        text: 'No se pudo leer el archivo seleccionado.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              Vocabulario
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Guarda frases en inglés estadounidense con tu propio ejemplo y
              repásalas con tarjetas locales.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Modo de vocabulario"
            className="inline-flex rounded-xl bg-slate-100 p-1 self-start dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'list'}
              onClick={() => setSubTab('list')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'list'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
              }`}
            >
              Lista ({entries.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'review'}
              onClick={() => {
                setSubTab('review');
                setRevealed(false);
                setReviewIndex(0);
              }}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'review'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
              }`}
            >
              Repasar tarjetas ({dueEntries.length})
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Añadir frase
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Exportar JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Importar CSV / JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Seleccionar archivo CSV o JSON para importar vocabulario"
            />
          </div>
        </div>

        {feedbackMessage && (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
              feedbackMessage.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            {feedbackMessage.text}
          </div>
        )}
      </section>

      {/* Add / Edit Form */}
      {formOpen && (
        <section
          aria-labelledby="vocab-form-title"
          className="rounded-2xl border border-blue-200 bg-white p-6 dark:border-blue-900 dark:bg-slate-900"
        >
          <h2
            id="vocab-form-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingId ? 'Editar palabra o frase' : 'Nueva palabra o frase'}
          </h2>
          <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="vocab-phrase"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Frase en inglés *
                </label>
                <input
                  id="vocab-phrase"
                  type="text"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  placeholder="Ej. figure something out"
                  required
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="vocab-meaning"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Significado en español *
                </label>
                <input
                  id="vocab-meaning"
                  type="text"
                  value={meaning}
                  onChange={(e) => setMeaning(e.target.value)}
                  placeholder="Ej. resolver o entender algo"
                  required
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="vocab-example"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Ejemplo propio
              </label>
              <input
                id="vocab-example"
                type="text"
                value={example}
                onChange={(e) => setExample(e.target.value)}
                placeholder="Ej. I need a few minutes to figure this out."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:bg-slate-900"
              />
            </div>

            {formError && (
              <p className="text-sm text-red-700 dark:text-red-400">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                {editingId ? 'Guardar cambios' : 'Guardar entrada'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setFormError(null);
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      {/* SUBTAB 1: LIST VIEW */}
      {subTab === 'list' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por frase, significado o ejemplo..."
                aria-label="Buscar en vocabulario"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:bg-slate-900"
              />
            </div>

            <div
              role="group"
              aria-label="Filtrar vocabulario por estado"
              className="flex flex-wrap gap-1.5"
            >
              {(
                [
                  {id: 'all', label: 'Todas'},
                  {id: 'new', label: 'Nuevas'},
                  {id: 'review', label: 'Por repasar'},
                  {id: 'learned', label: 'Aprendidas'},
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    aria-pressed={active}
                    className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-700 text-white dark:bg-blue-600'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Empty States or Entries List */}
          {entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Tu lista de vocabulario está vacía
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Añade frases útiles que escuches hoy o importa una lista en CSV
                o JSON. Guardar frases en contexto te ayudará a recordarlas
                mejor que palabras aisladas.
              </p>
              <button
                type="button"
                onClick={openAddForm}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Añadir tu primera frase
              </button>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No hay entradas que coincidan con tu búsqueda o filtro actual.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {filteredEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {entry.phrase}
                        </h3>
                        {canSpeak && (
                          <button
                            type="button"
                            onClick={() => handleSpeak(entry.phrase)}
                            aria-label={`Escuchar pronunciación de "${entry.phrase}"`}
                            title="Escuchar con voz del navegador (en-US)"
                            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                          >
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                        {entry.meaning}
                      </p>

                      {entry.example && (
                        <p className="mt-2 text-sm italic text-slate-600 dark:text-slate-300">
                          “{entry.example}”
                        </p>
                      )}

                      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        {STATUS_LABELS[entry.status]} · Creada{' '}
                        {formatReadableDate(entry.createdAt)} · Próximo repaso:{' '}
                        {entry.nextReviewAt <= todayKey
                          ? 'hoy'
                          : formatReadableDate(entry.nextReviewAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
                      <button
                        type="button"
                        onClick={() => openEditForm(entry)}
                        aria-label={`Editar "${entry.phrase}"`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(entry)}
                        aria-label={`Borrar "${entry.phrase}"`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Borrar
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: FLASHCARD REVIEW */}
      {subTab === 'review' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              Regla simple de repaso local:
            </strong>{' '}
            «Otra vez» mantiene la tarjeta para hoy (estado: Por repasar).
            «Difícil» la programa para 1 día después. «Fácil» aumenta el
            intervalo a 3 días y luego a 7 días (estado: Aprendida).
          </div>

          {entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No tienes tarjetas para repasar
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Agrega al menos una palabra o frase en la pestaña Lista para
                practicar con tarjetas.
              </p>
            </div>
          ) : !activeCard ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <Check className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                ¡Al día por hoy!
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-300">
                No quedan tarjetas pendientes para hoy. Puedes añadir más frases
                o repasar toda tu lista si quieres practicar de nuevo.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPracticeAll(true);
                  setReviewIndex(0);
                  setRevealed(false);
                }}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                Practicar todas ({entries.length})
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {practiceAll ? 'Práctica libre' : 'Pendientes para hoy'} ·{' '}
                  {STATUS_LABELS[activeCard.status]}
                </span>
                <span className="font-mono-tabular">
                  Tarjeta {(reviewIndex % reviewQueue.length) + 1} de{' '}
                  {reviewQueue.length}
                </span>
              </div>

              <div className="my-8 text-center">
                <p className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-slate-100">
                  {activeCard.phrase}
                </p>

                {canSpeak && (
                  <button
                    type="button"
                    onClick={() => handleSpeak(activeCard.phrase)}
                    className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Escuchar (voz del dispositivo)
                  </button>
                )}

                {revealed && (
                  <div className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-800">
                    <p className="text-lg font-semibold text-blue-700 dark:text-blue-400">
                      {activeCard.meaning}
                    </p>
                    {activeCard.example && (
                      <p className="mt-2 text-sm italic text-slate-600 dark:text-slate-300">
                        “{activeCard.example}”
                      </p>
                    )}
                  </div>
                )}
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="w-full min-h-[48px] rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Mostrar significado
                </button>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => handleRateCard('again')}
                    className="min-h-[48px] rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/50"
                  >
                    Otra vez (hoy)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRateCard('hard')}
                    className="min-h-[48px] rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
                  >
                    Difícil (1 día)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRateCard('easy')}
                    className="min-h-[48px] rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
                  >
                    Fácil ({activeCard.intervalDays >= 3 ? '7 días' : '3 días'})
                  </button>
                </div>
              )}

              {practiceAll && dueEntries.length === 0 && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setPracticeAll(false)}
                    className="text-xs font-medium text-slate-500 underline hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    Volver a pendientes de hoy
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Borrar palabra o frase"
        description={
          deleteTarget
            ? `¿Seguro que quieres borrar "${deleteTarget.phrase}" de tu vocabulario guardado? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Borrar entrada"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteEntry(deleteTarget.id);
            setDeleteTarget(null);
            setFeedbackMessage({
              type: 'success',
              text: 'Entrada eliminada del vocabulario.',
            });
          }
        }}
      />
    </div>
  );
};
