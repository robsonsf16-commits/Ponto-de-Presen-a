import * as XLSX from 'xlsx';

export interface ParsedAttendee {
  name: string;
  roleOrDept?: string;
}

export interface ParseResult {
  attendees: ParsedAttendee[];
  detectedColumns: string[];
  fileName: string;
}

const NAME_HEADER_HINTS = [
  'nome',
  'nome completo',
  'participante',
  'colaborador',
  'funcionario',
  'funcionário',
  'aluno',
  'estudante',
  'pessoa',
  'servidor',
  'membro',
  'name',
  'full name',
];

const DEPT_HEADER_HINTS = [
  'setor',
  'departamento',
  'cargo',
  'funcao',
  'função',
  'turma',
  'equipe',
  'area',
  'área',
  'unidade',
  'matricula',
  'matrícula',
  'empresa',
  'grupo',
  'department',
  'role',
];

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function cleanCell(value: unknown): string {
  return String(value ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyHeaderValue(value: string): boolean {
  const norm = normalizeHeader(value);
  return NAME_HEADER_HINTS.some((hint) => norm === normalizeHeader(hint));
}

function findColumnIndex(headers: string[], hints: string[]): number {
  const normalizedHeaders = headers.map((h) => normalizeHeader(h));
  for (const hint of hints) {
    const normHint = normalizeHeader(hint);
    const exactIdx = normalizedHeaders.findIndex((h) => h === normHint);
    if (exactIdx !== -1) return exactIdx;
  }
  for (const hint of hints) {
    const normHint = normalizeHeader(hint);
    const partialIdx = normalizedHeaders.findIndex((h) => h.includes(normHint));
    if (partialIdx !== -1) return partialIdx;
  }
  return -1;
}

export function parsePlainTextList(rawText: string, fileName = 'lista-colada.txt'): ParseResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return { attendees: [], detectedColumns: [], fileName };
  }

  // Check if lines look like CSV/TSV
  const firstLine = lines[0];
  const delimiter = firstLine.includes(';')
    ? ';'
    : firstLine.includes('\t')
      ? '\t'
      : firstLine.includes(',')
        ? ','
        : null;

  if (delimiter && lines.some((l) => l.includes(delimiter))) {
    const rows = lines.map((line) =>
      line.split(delimiter).map((cell) => cell.replace(/^["']|["']$/g, '').trim())
    );
    return extractFromRows(rows, fileName);
  }

  // Pure line-by-line names
  const attendees: ParsedAttendee[] = [];
  lines.forEach((line, idx) => {
    const cleaned = line.replace(/^\d+[\.\)\-\s]+/, '').trim();
    if (!cleaned) return;
    if (idx === 0 && isLikelyHeaderValue(cleaned)) return;
    attendees.push({ name: cleaned });
  });

  return {
    attendees,
    detectedColumns: ['Nome'],
    fileName,
  };
}

function extractFromRows(rows: unknown[][], fileName: string): ParseResult {
  const nonEmptyRows = rows
    .map((row) => row.map(cleanCell))
    .filter((row) => row.some((cell) => cell.length > 0));

  if (nonEmptyRows.length === 0) {
    return { attendees: [], detectedColumns: [], fileName };
  }

  const firstRow = nonEmptyRows[0];
  let nameIdx = findColumnIndex(firstRow, NAME_HEADER_HINTS);
  let deptIdx = findColumnIndex(firstRow, DEPT_HEADER_HINTS);
  let startRow = 0;

  if (nameIdx !== -1 || deptIdx !== -1) {
    startRow = 1;
    if (nameIdx === -1) {
      nameIdx = firstRow.findIndex((_, idx) => idx !== deptIdx);
      if (nameIdx === -1) nameIdx = 0;
    }
  } else {
    // No recognizable header row: check if first row is a generic header or actual data
    nameIdx = 0;
    deptIdx = firstRow.length > 1 ? 1 : -1;
    if (isLikelyHeaderValue(firstRow[0])) {
      startRow = 1;
    }
  }

  const attendees: ParsedAttendee[] = [];
  for (let i = startRow; i < nonEmptyRows.length; i++) {
    const row = nonEmptyRows[i];
    const name = row[nameIdx] ?? '';
    if (!name || isLikelyHeaderValue(name)) continue;

    const roleOrDept = deptIdx !== -1 && deptIdx !== nameIdx ? row[deptIdx] || undefined : undefined;
    attendees.push({
      name,
      roleOrDept,
    });
  }

  const detectedColumns = startRow === 1 ? firstRow.filter(Boolean) : ['Nome'];

  return {
    attendees,
    detectedColumns,
    fileName,
  };
}

export async function parseUploadedFile(file: File): Promise<ParseResult> {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (extension === 'txt') {
    const text = await file.text();
    return parsePlainTextList(text, file.name);
  }

  if (extension === 'csv') {
    const buffer = await file.arrayBuffer();
    const utf8Text = new TextDecoder('utf-8').decode(buffer);
    // Detect UTF-8 replacement character (common in Latin-1/Windows-1252 CSVs exported from Brazilian Excel)
    const text = utf8Text.includes('\uFFFD')
      ? new TextDecoder('windows-1252').decode(buffer)
      : utf8Text;
    return parsePlainTextList(text, file.name);
  }

  if (extension === 'xlsx' || extension === 'xls' || extension === 'ods') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return { attendees: [], detectedColumns: [], fileName: file.name };
    }
    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: '' });
    return extractFromRows(rows, file.name);
  }

  // Fallback attempt as text
  const text = await file.text();
  return parsePlainTextList(text, file.name);
}

export function downloadSampleWorkbook(): void {
  const sampleData = [
    ['Nome Completo', 'Setor / Cargo'],
    ['Ana Clara Ferreira', 'Recursos Humanos'],
    ['Bruno Henrique Oliveira', 'Engenharia de Produto'],
    ['Camila Santos Almeida', 'Operações'],
    ['Daniel Costa Ribeiro', 'Financeiro'],
    ['Eduarda Lima Martins', 'Atendimento ao Cliente'],
    ['Felipe Augusto Souza', 'Logística'],
    ['Gabriela Mendes Rocha', 'Marketing'],
    ['Henrique Pereira Carvalho', 'Tecnologia da Informação'],
    ['Isabela Rodrigues Dias', 'Jurídico'],
    ['João Victor Nascimento', 'Comercial'],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
  worksheet['!cols'] = [{ wch: 30 }, { wch: 26 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Lista de Presença');
  XLSX.writeFile(workbook, 'modelo-lista-presenca.xlsx');
}

export const SAMPLE_ATTENDEES: ParsedAttendee[] = [
  { name: 'Ana Clara Ferreira', roleOrDept: 'Recursos Humanos' },
  { name: 'Bruno Henrique Oliveira', roleOrDept: 'Engenharia de Produto' },
  { name: 'Camila Santos Almeida', roleOrDept: 'Operações' },
  { name: 'Daniel Costa Ribeiro', roleOrDept: 'Financeiro' },
  { name: 'Eduarda Lima Martins', roleOrDept: 'Atendimento ao Cliente' },
  { name: 'Felipe Augusto Souza', roleOrDept: 'Logística' },
  { name: 'Gabriela Mendes Rocha', roleOrDept: 'Marketing' },
  { name: 'Henrique Pereira Carvalho', roleOrDept: 'Tecnologia da Informação' },
  { name: 'Isabela Rodrigues Dias', roleOrDept: 'Jurídico' },
  { name: 'João Victor Nascimento', roleOrDept: 'Comercial' },
];
