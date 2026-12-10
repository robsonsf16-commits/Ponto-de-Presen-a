import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  FileDown,
  Plus,
  Search,
  Trash2,
  Upload,
  RotateCcw,
} from 'lucide-react';
import {
  AttendancePerson,
  FilterStatus,
  SessionMetadata,
  SortMode,
} from '../types/attendance';
import { formatIsoDateBR } from '../utils/pdfExporter';

interface AttendanceWorkspaceProps {
  people: AttendancePerson[];
  metadata: SessionMetadata;
  onTogglePresent: (id: string) => void;
  onUpdateArrivalDate: (id: string, date: string) => void;
  onUpdateArrivalTime: (id: string, time: string) => void;
  onUpdateNote: (id: string, note: string) => void;
  onAddPerson: (name: string, roleOrDept?: string) => void;
  onRemovePerson: (id: string) => void;
  onMarkAllPresent: () => void;
  onClearAllMarks: () => void;
  onGoToImport: () => void;
  onOpenExport: () => void;
}

export function AttendanceWorkspace({
  people,
  metadata,
  onTogglePresent,
  onUpdateArrivalDate,
  onUpdateArrivalTime,
  onUpdateNote,
  onAddPerson,
  onRemovePerson,
  onMarkAllPresent,
  onClearAllMarks,
  onGoToImport,
  onOpenExport,
}: AttendanceWorkspaceProps) {
  const [now, setNow] = useState(() => new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortMode, setSortMode] = useState<SortMode>('order');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const [confirmClearMarks, setConfirmClearMarks] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const stats = useMemo(() => {
    const total = people.length;
    const present = people.filter((p) => p.present).length;
    const pending = total - present;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, pending, rate };
  }, [people]);

  const filteredPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = people.filter((person) => {
      if (filterStatus === 'present' && !person.present) return false;
      if (filterStatus === 'pending' && person.present) return false;
      if (!q) return true;
      return (
        person.name.toLowerCase().includes(q) ||
        (person.roleOrDept?.toLowerCase().includes(q) ?? false) ||
        person.note.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }
    if (sortMode === 'arrival') {
      return [...list].sort((a, b) => {
        if (a.present !== b.present) return a.present ? -1 : 1;
        const aStamp = `${a.arrivalDate ?? '9999-99-99'} ${a.arrivalTime ?? '99:99'}`;
        const bStamp = `${b.arrivalDate ?? '9999-99-99'} ${b.arrivalTime ?? '99:99'}`;
        return aStamp.localeCompare(bStamp);
      });
    }
    return [...list].sort((a, b) => a.order - b.order);
  }, [people, searchQuery, filterStatus, sortMode]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddPerson(trimmed, newDept.trim() || undefined);
    setNewName('');
    setNewDept('');
    setShowAddForm(false);
  };

  const formattedClock = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const formattedToday = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const hasDeptColumn = people.some((p) => Boolean(p.roleOrDept));

  if (people.length === 0) {
    return (
      <section className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Nenhuma lista de presença carregada
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
          Faça o upload de uma planilha (.xlsx, .csv, .txt) ou cole os nomes para iniciar o registro de ponto com dia e horário de chegada.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToImport}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Importar lista de nomes</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Session Header & Live Clock */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="capitalize">{formattedToday}</span>
            {metadata.location.trim() && (
              <>
                <span aria-hidden="true">·</span>
                <span>{metadata.location.trim()}</span>
              </>
            )}
            {metadata.sourceFileName && (
              <>
                <span aria-hidden="true">·</span>
                <span>Arquivo: {metadata.sourceFileName}</span>
              </>
            )}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 truncate">
            {metadata.title.trim() || 'Chamada Diária'}
          </h1>
          {metadata.coordinator.trim() && (
            <p className="mt-1 text-sm text-slate-600">
              Responsável: <span className="font-medium text-slate-800">{metadata.coordinator}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <div className="flex items-center gap-2.5 px-3.5 py-2 bg-white border border-slate-200 rounded-lg">
            <Clock className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <span className="text-xs text-slate-500">Horário atual</span>
            <span className="font-mono text-base font-semibold tabular-nums text-slate-900">
              {formattedClock}
            </span>
          </div>

          <button
            type="button"
            onClick={onGoToImport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Nova lista</span>
          </button>
        </div>
      </div>

      {/* 4-Column Summary Strip (Single Elevation, Hairline Dividers) */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
        <div className="p-4 sm:px-5">
          <div className="text-xs font-medium text-slate-500">Total na lista</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.total}
          </div>
        </div>
        <div className="p-4 sm:px-5">
          <div className="text-xs font-medium text-slate-500">Presenças registradas</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-teal-700">
            {stats.present}
          </div>
        </div>
        <div className="p-4 sm:px-5">
          <div className="text-xs font-medium text-slate-500">Aguardando chegada</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-700">
            {stats.pending}
          </div>
        </div>
        <div className="p-4 sm:px-5">
          <div className="text-xs font-medium text-slate-500">Taxa de presença</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.rate}%
          </div>
        </div>
      </div>

      {/* Main Checklist Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar pessoa..."
                aria-label="Buscar pessoa na lista"
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
            </div>

            {/* Segmented Filter */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
              {(
                [
                  { id: 'all', label: `Todos (${stats.total})` },
                  { id: 'present', label: `Presentes (${stats.present})` },
                  { id: 'pending', label: `Pendentes (${stats.pending})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    filterStatus === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Ordenar lista"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="order">Ordem da lista</option>
              <option value="name">Ordem alfabética (A–Z)</option>
              <option value="arrival">Horário de chegada</option>
            </select>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adicionar pessoa</span>
            </button>

            {stats.pending > 0 && (
              <button
                type="button"
                onClick={onMarkAllPresent}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Marcar todos
              </button>
            )}

            {stats.present > 0 && (
              confirmClearMarks ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-red-50 border border-red-200 rounded-lg text-xs">
                  <span className="text-red-800 font-medium">Limpar?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllMarks();
                      setConfirmClearMarks(false);
                    }}
                    className="px-2 py-0.5 bg-red-700 text-white rounded font-medium hover:bg-red-800"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearMarks(false)}
                    className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900"
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearMarks(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Limpar marcações</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* Inline Add Person Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddSubmit}
            className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome completo da pessoa"
              required
              autoFocus
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <input
              type="text"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="Setor / Cargo (opcional)"
              className="sm:w-56 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors"
              >
                Adicionar
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {/* Attendance Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th scope="col" className="py-3 pl-4 pr-2 w-12 text-center">
                  Ponto
                </th>
                <th scope="col" className="py-3 px-3">
                  Nome
                </th>
                {hasDeptColumn && (
                  <th scope="col" className="py-3 px-3 hidden md:table-cell">
                    Setor / Cargo
                  </th>
                )}
                <th scope="col" className="py-3 px-3 w-40">
                  Dia da chegada
                </th>
                <th scope="col" className="py-3 px-3 w-32">
                  Horário
                </th>
                <th scope="col" className="py-3 px-3 hidden lg:table-cell w-52">
                  Observação
                </th>
                <th scope="col" className="py-3 pl-2 pr-4 w-12 text-right">
                  <span className="sr-only">Remover</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredPeople.length === 0 ? (
                <tr>
                  <td
                    colSpan={hasDeptColumn ? 7 : 6}
                    className="py-10 px-4 text-center text-sm text-slate-500"
                  >
                    Nenhuma pessoa encontrada para os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredPeople.map((person) => {
                  const checkboxId = `attendance-check-${person.id}`;
                  return (
                    <tr
                      key={person.id}
                      className={`group transition-colors ${
                        person.present ? 'bg-teal-50/30 hover:bg-teal-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      {/* Checkbox Cell */}
                      <td className="py-2.5 pl-4 pr-2 align-middle text-center">
                        <label
                          htmlFor={checkboxId}
                          className="inline-flex items-center justify-center w-10 h-10 -my-1.5 rounded-lg cursor-pointer hover:bg-slate-100/80"
                          title={
                            person.present
                              ? 'Desmarcar presença'
                              : 'Marcar presença e registrar dia e horário atual'
                          }
                        >
                          <input
                            id={checkboxId}
                            type="checkbox"
                            checked={person.present}
                            onChange={() => onTogglePresent(person.id)}
                            className="sr-only peer"
                          />
                          <span
                            className={`w-5 h-5 rounded border flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-teal-700 peer-focus-visible:ring-offset-2 ${
                              person.present
                                ? 'bg-teal-700 border-teal-700 text-white'
                                : 'bg-white border-slate-300 group-hover:border-slate-400'
                            }`}
                          >
                            {person.present && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </span>
                        </label>
                      </td>

                      {/* Name Cell */}
                      <td className="py-2.5 px-3 align-middle">
                        <label
                          htmlFor={checkboxId}
                          className="block cursor-pointer select-none"
                        >
                          <div className="font-medium text-slate-900 leading-snug">
                            {person.name}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className={person.present ? 'text-teal-700 font-medium' : 'text-slate-400'}>
                              {person.present ? 'Presente' : 'Pendente'}
                            </span>
                            {hasDeptColumn && person.roleOrDept && (
                              <span className="md:hidden text-slate-400">
                                · {person.roleOrDept}
                              </span>
                            )}
                            {person.present && person.arrivalDate && person.arrivalTime && (
                              <span className="sm:hidden font-mono tabular-nums text-slate-500">
                                · {formatIsoDateBR(person.arrivalDate)} às {person.arrivalTime}
                              </span>
                            )}
                          </div>
                        </label>
                      </td>

                      {/* Optional Dept */}
                      {hasDeptColumn && (
                        <td className="py-2.5 px-3 align-middle hidden md:table-cell text-slate-600 text-xs">
                          {person.roleOrDept || '—'}
                        </td>
                      )}

                      {/* Arrival Date */}
                      <td className="py-2.5 px-3 align-middle">
                        {person.present ? (
                          <input
                            type="date"
                            aria-label={`Dia de chegada de ${person.name}`}
                            value={person.arrivalDate ?? ''}
                            onChange={(e) => onUpdateArrivalDate(person.id, e.target.value)}
                            className="w-full font-mono text-xs tabular-nums text-slate-800 bg-white border border-slate-200 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-700"
                          />
                        ) : (
                          <span className="font-mono text-xs tabular-nums text-slate-300">
                            --/--/----
                          </span>
                        )}
                      </td>

                      {/* Arrival Time */}
                      <td className="py-2.5 px-3 align-middle">
                        {person.present ? (
                          <input
                            type="time"
                            aria-label={`Horário de chegada de ${person.name}`}
                            value={person.arrivalTime ?? ''}
                            onChange={(e) => onUpdateArrivalTime(person.id, e.target.value)}
                            className="w-full font-mono text-xs tabular-nums text-slate-800 bg-white border border-slate-200 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-700"
                          />
                        ) : (
                          <span className="font-mono text-xs tabular-nums text-slate-300">
                            --:--
                          </span>
                        )}
                      </td>

                      {/* Note */}
                      <td className="py-2.5 px-3 align-middle hidden lg:table-cell">
                        <input
                          type="text"
                          value={person.note}
                          onChange={(e) => onUpdateNote(person.id, e.target.value)}
                          placeholder="Adicionar nota..."
                          aria-label={`Observação para ${person.name}`}
                          className="w-full text-xs text-slate-700 placeholder:text-slate-300 bg-transparent border border-transparent hover:border-slate-200 focus:bg-white focus:border-teal-700 rounded-md px-2 py-1.5 focus:outline-none"
                        />
                      </td>

                      {/* Remove */}
                      <td className="py-2.5 pl-2 pr-4 align-middle text-right">
                        <button
                          type="button"
                          onClick={() => onRemovePerson(person.id)}
                          aria-label={`Remover ${person.name} da lista`}
                          title="Remover da lista"
                          className="p-2 text-slate-300 hover:text-red-600 rounded-md transition-colors opacity-60 group-hover:opacity-100 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Clean Footer Action Bar */}
        <div className="px-4 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Marque a caixa de seleção ao lado do nome para registrar automaticamente o dia e o horário de chegada. Você pode ajustar data ou horário diretamente na tabela.
          </p>
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Fechar dia e exportar PDF</span>
          </button>
        </div>
      </div>
    </section>
  );
}
