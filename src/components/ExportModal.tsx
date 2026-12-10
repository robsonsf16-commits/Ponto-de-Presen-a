import React, { useState } from 'react';
import { Check, FileDown, X } from 'lucide-react';
import { AttendancePerson, PdfExportOptions, SessionMetadata } from '../types/attendance';
import { exportAttendancePdf, formatIsoDateBR } from '../utils/pdfExporter';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  people: AttendancePerson[];
  metadata: SessionMetadata;
  onUpdateMetadata: (patch: Partial<SessionMetadata>) => void;
}

export function ExportModal({
  isOpen,
  onClose,
  people,
  metadata,
  onUpdateMetadata,
}: ExportModalProps) {
  const [options, setOptions] = useState<PdfExportOptions>({
    scope: 'all',
    includeNotes: true,
    includeSignatureLine: true,
  });
  const [exportedFile, setExportedFile] = useState<string | null>(null);

  if (!isOpen) return null;

  const presentCount = people.filter((p) => p.present).length;
  const totalCount = people.length;

  const handleDownload = (e: React.FormEvent) => {
    e.preventDefault();
    const fileName = exportAttendancePdf(people, metadata, options);
    setExportedFile(fileName);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="export-modal-title" className="font-display text-lg font-bold text-slate-900">
              Exportar relatório em PDF
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {presentCount} presentes registrados de {totalCount} pessoas na lista
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setExportedFile(null);
              onClose();
            }}
            aria-label="Fechar janela de exportação"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleDownload} className="p-6 space-y-5">
          <div>
            <label htmlFor="modal-report-title" className="block text-sm font-medium text-slate-800">
              Título do relatório
            </label>
            <input
              id="modal-report-title"
              type="text"
              value={metadata.title}
              onChange={(e) => onUpdateMetadata({ title: e.target.value })}
              placeholder="Chamada Diária"
              className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-report-date" className="block text-xs font-medium text-slate-700">
                Data de referência
              </label>
              <input
                id="modal-report-date"
                type="date"
                value={metadata.referenceDate}
                onChange={(e) => onUpdateMetadata({ referenceDate: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
            <div>
              <label htmlFor="modal-report-coord" className="block text-xs font-medium text-slate-700">
                Responsável (opcional)
              </label>
              <input
                id="modal-report-coord"
                type="text"
                value={metadata.coordinator}
                onChange={(e) => onUpdateMetadata({ coordinator: e.target.value })}
                placeholder="Nome do responsável"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-slate-800">
              Pessoas incluídas no relatório
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  options.scope === 'all'
                    ? 'border-teal-700 bg-teal-50/40'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="pdf-scope"
                  checked={options.scope === 'all'}
                  onChange={() => setOptions((prev) => ({ ...prev, scope: 'all' }))}
                  className="mt-0.5 accent-teal-700"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">Lista completa ({totalCount})</div>
                  <div className="text-slate-500 mt-0.5">Mostra presentes e ausentes</div>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  options.scope === 'present'
                    ? 'border-teal-700 bg-teal-50/40'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="pdf-scope"
                  checked={options.scope === 'present'}
                  onChange={() => setOptions((prev) => ({ ...prev, scope: 'present' }))}
                  className="mt-0.5 accent-teal-700"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">Somente presentes ({presentCount})</div>
                  <div className="text-slate-500 mt-0.5">Apenas chegadas registradas</div>
                </div>
              </label>
            </div>
          </fieldset>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeNotes}
                onChange={(e) => setOptions((prev) => ({ ...prev, includeNotes: e.target.checked }))}
                className="w-4 h-4 rounded accent-teal-700"
              />
              <span>Incluir coluna de observações</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeSignatureLine}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, includeSignatureLine: e.target.checked }))
                }
                className="w-4 h-4 rounded accent-teal-700"
              />
              <span>Incluir campo de assinatura ao final do PDF</span>
            </label>
          </div>

          {exportedFile && (
            <div className="flex items-center gap-2.5 p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-900">
              <Check className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>
                Relatório gerado: <strong className="font-mono">{exportedFile}</strong> (
                {formatIsoDateBR(metadata.referenceDate)})
              </span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setExportedFile(null);
                onClose();
              }}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Fechar
            </button>
            <button
              type="submit"
              disabled={options.scope === 'present' && presentCount === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4" aria-hidden="true" />
              <span>Baixar PDF</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
