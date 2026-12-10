import React from 'react';
import { FileDown, Trash2 } from 'lucide-react';
import { SessionMetadata } from '../types/attendance';
import { formatIsoDateBR } from '../utils/pdfExporter';

interface ReportSettingsPanelProps {
  metadata: SessionMetadata;
  peopleCount: number;
  presentCount: number;
  onUpdateMetadata: (patch: Partial<SessionMetadata>) => void;
  onOpenExport: () => void;
  onResetSession: () => void;
  onBackToAttendance: () => void;
}

export function ReportSettingsPanel({
  metadata,
  peopleCount,
  presentCount,
  onUpdateMetadata,
  onOpenExport,
  onResetSession,
  onBackToAttendance,
}: ReportSettingsPanelProps) {
  const [confirmReset, setConfirmReset] = React.useState(false);

  return (
    <section className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Dados do relatório PDF
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Defina o título da chamada, data de referência, local e responsável que aparecerão no cabeçalho do documento exportado.
          </p>
        </div>

        {peopleCount > 0 && (
          <button
            type="button"
            onClick={onBackToAttendance}
            className="text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
          >
            Voltar para a chamada
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="session-title" className="block text-sm font-medium text-slate-800">
              Nome do evento, turma ou turno
            </label>
            <input
              id="session-title"
              type="text"
              value={metadata.title}
              onChange={(e) => onUpdateMetadata({ title: e.target.value })}
              placeholder="Ex.: Reunião Geral de Equipe — Manhã"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div>
            <label htmlFor="session-date" className="block text-sm font-medium text-slate-800">
              Data de referência
            </label>
            <input
              id="session-date"
              type="date"
              value={metadata.referenceDate}
              onChange={(e) => onUpdateMetadata({ referenceDate: e.target.value })}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div>
            <label htmlFor="session-location" className="block text-sm font-medium text-slate-800">
              Local ou unidade (opcional)
            </label>
            <input
              id="session-location"
              type="text"
              value={metadata.location}
              onChange={(e) => onUpdateMetadata({ location: e.target.value })}
              placeholder="Ex.: Auditório Central"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="session-coordinator" className="block text-sm font-medium text-slate-800">
              Responsável pela chamada (opcional)
            </label>
            <input
              id="session-coordinator"
              type="text"
              value={metadata.coordinator}
              onChange={(e) => onUpdateMetadata({ coordinator: e.target.value })}
              placeholder="Ex.: Mariana Souza — Coordenação"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>
        </div>

        {/* Preview Summary */}
        <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500 space-y-1">
            <div>
              Cabeçalho previsto:{' '}
              <span className="font-medium text-slate-800">
                {metadata.title.trim() || 'Chamada Diária'}
              </span>{' '}
              · <span className="font-mono tabular-nums">{formatIsoDateBR(metadata.referenceDate)}</span>
            </div>
            <div className="tabular-nums">
              Presenças atuais: <span className="font-medium text-teal-700">{presentCount}</span> de{' '}
              <span className="font-medium text-slate-800">{peopleCount}</span> pessoas
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenExport}
            disabled={peopleCount === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="w-4 h-4" aria-hidden="true" />
            <span>Gerar relatório PDF</span>
          </button>
        </div>
      </div>

      {/* Session Reset Zone */}
      {peopleCount > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Encerrar e limpar lista atual</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Remove todos os nomes e registros salvos neste navegador para iniciar uma nova chamada do zero.
            </p>
          </div>

          {confirmReset ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetSession();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors"
              >
                Confirmar exclusão
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Apagar lista atual</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
