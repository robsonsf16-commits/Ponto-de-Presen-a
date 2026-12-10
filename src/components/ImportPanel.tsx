import React, { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, ClipboardList, Download, Check, AlertCircle, X } from 'lucide-react';
import {
  ParsedAttendee,
  ParseResult,
  SAMPLE_ATTENDEES,
  downloadSampleWorkbook,
  parsePlainTextList,
  parseUploadedFile,
} from '../utils/listParser';

interface ImportPanelProps {
  existingCount: number;
  onConfirmImport: (attendees: ParsedAttendee[], fileName: string, mode: 'replace' | 'append') => void;
  onCancel?: () => void;
}

export function ImportPanel({ existingCount, onConfirmImport, onCancel }: ImportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [importStrategy, setImportStrategy] = useState<'replace' | 'append'>(
    existingCount > 0 ? 'replace' : 'replace'
  );

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setErrorMessage(null);
    setIsParsing(true);

    try {
      const result = await parseUploadedFile(file);
      if (result.attendees.length === 0) {
        setErrorMessage(
          'Nenhum nome válido foi encontrado neste arquivo. Verifique se há uma coluna ou linhas com os nomes.'
        );
        setParseResult(null);
      } else {
        setParseResult(result);
      }
    } catch {
      setErrorMessage(
        'Não foi possível ler o arquivo selecionado. Tente um arquivo .xlsx, .xls, .csv ou .txt.'
      );
      setParseResult(null);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    void handleFiles(e.dataTransfer.files);
  };

  const handleAnalyzePaste = () => {
    setErrorMessage(null);
    const result = parsePlainTextList(pastedText, 'lista-manual.txt');
    if (result.attendees.length === 0) {
      setErrorMessage('Cole ao menos um nome por linha antes de continuar.');
      setParseResult(null);
      return;
    }
    setParseResult(result);
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setParseResult({
      attendees: SAMPLE_ATTENDEES,
      detectedColumns: ['Nome Completo', 'Setor / Cargo'],
      fileName: 'lista-exemplo.xlsx',
    });
  };

  const handleConfirm = () => {
    if (!parseResult || parseResult.attendees.length === 0) return;
    onConfirmImport(parseResult.attendees, parseResult.fileName, importStrategy);
  };

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Importar lista de presença
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            Envie uma planilha ou arquivo de texto com os nomes das pessoas. Após confirmar, cada nome receberá uma caixa de marcação com registro automático de dia e horário de chegada.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={downloadSampleWorkbook}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Baixar modelo Excel</span>
          </button>
          {onCancel && existingCount > 0 && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Voltar</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
        <button
          type="button"
          onClick={() => {
            setInputMode('file');
            setErrorMessage(null);
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            inputMode === 'file'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
          <span>Enviar arquivo (.xlsx, .csv, .txt)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setInputMode('paste');
            setErrorMessage(null);
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            inputMode === 'paste'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4" aria-hidden="true" />
          <span>Colar nomes diretamente</span>
        </button>
      </div>

      {/* Input Area */}
      {inputMode === 'file' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`bg-white border rounded-xl p-8 sm:p-10 text-center transition-colors ${
            isDragging
              ? 'border-teal-700 bg-teal-50/40'
              : 'border-dashed border-slate-300 hover:border-slate-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.txt,.ods"
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="mx-auto w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 mb-4">
            <Upload className="w-5 h-5" aria-hidden="true" />
          </div>

          <h2 className="font-display text-base font-semibold text-slate-900">
            {isParsing ? 'Processando arquivo...' : 'Arraste sua lista aqui ou selecione um arquivo'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Formatos aceitos: Excel (.xlsx, .xls), CSV (.csv) ou Texto (.txt) com um nome por linha.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsing}
              className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              Selecionar arquivo do computador
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Testar com lista de exemplo
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <label htmlFor="paste-names" className="block text-sm font-medium text-slate-900">
              Cole os nomes abaixo (um por linha)
            </label>
            <p className="text-xs text-slate-500 mt-0.5">
              Você também pode colar linhas separadas por vírgula ou ponto-e-vírgula (ex.: Nome; Setor).
            </p>
          </div>
          <textarea
            id="paste-names"
            rows={7}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder={'Ana Clara Ferreira\nBruno Henrique Oliveira\nCamila Santos Almeida'}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700 font-sans"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleLoadSample}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4"
            >
              Preencher com lista de exemplo
            </button>
            <button
              type="button"
              onClick={handleAnalyzePaste}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Pré-visualizar nomes
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Preview Table */}
      {parseResult && parseResult.attendees.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Pré-visualização da lista importada
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Arquivo: <span className="font-medium text-slate-700">{parseResult.fileName}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="tabular-nums font-medium text-teal-700">
                  {parseResult.attendees.length}{' '}
                  {parseResult.attendees.length === 1 ? 'pessoa identificada' : 'pessoas identificadas'}
                </span>
              </p>
            </div>

            {existingCount > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Se já houver lista ativa:</span>
                <div className="inline-flex p-0.5 bg-slate-100 rounded-md border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setImportStrategy('replace')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      importStrategy === 'replace'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Substituir ({existingCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportStrategy('append')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      importStrategy === 'append'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Adicionar novos
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {parseResult.attendees.slice(0, 50).map((person, index) => (
              <div
                key={`${person.name}-${index}`}
                className="px-5 py-2.5 flex items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 text-xs font-mono tabular-nums text-slate-400 shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-medium text-slate-900 truncate">{person.name}</span>
                </div>
                {person.roleOrDept && (
                  <span className="text-xs text-slate-500 truncate max-w-[200px]">
                    {person.roleOrDept}
                  </span>
                )}
              </div>
            ))}
            {parseResult.attendees.length > 50 && (
              <div className="px-5 py-2.5 text-xs text-slate-500 bg-slate-50">
                Mostrando os primeiros 50 de {parseResult.attendees.length} nomes identificados.
              </div>
            )}
          </div>

          <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Ao confirmar, as caixas de marcação ficarão prontas para o registro de ponto.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setParseResult(null)}
                className="px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Limpar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Confirmar e abrir chamada</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
