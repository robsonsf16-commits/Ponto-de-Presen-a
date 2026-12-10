export interface AttendancePerson {
  id: string;
  order: number;
  name: string;
  roleOrDept?: string;
  present: boolean;
  arrivalDate: string | null; // YYYY-MM-DD
  arrivalTime: string | null; // HH:MM
  note: string;
}

export interface SessionMetadata {
  title: string;
  referenceDate: string; // YYYY-MM-DD
  location: string;
  coordinator: string;
  sourceFileName: string | null;
  importedAt: string | null;
}

export type FilterStatus = 'all' | 'present' | 'pending';
export type SortMode = 'order' | 'name' | 'arrival';
export type ActiveView = 'attendance' | 'import' | 'settings';

export interface PdfExportOptions {
  scope: 'all' | 'present';
  includeNotes: boolean;
  includeSignatureLine: boolean;
}
