import { useEffect, useState } from 'react';
import { ActiveView, AttendancePerson, SessionMetadata } from './types/attendance';
import { ParsedAttendee } from './utils/listParser';
import { getCurrentTimeHHMM, getTodayIsoDate } from './utils/pdfExporter';
import { TopBar } from './components/TopBar';
import { ImportPanel } from './components/ImportPanel';
import { AttendanceWorkspace } from './components/AttendanceWorkspace';
import { ReportSettingsPanel } from './components/ReportSettingsPanel';
import { ExportModal } from './components/ExportModal';

const STORAGE_PEOPLE_KEY = 'ponto-presenca:people:v1';
const STORAGE_METADATA_KEY = 'ponto-presenca:metadata:v1';

function createInitialMetadata(): SessionMetadata {
  return {
    title: 'Lista de Presença Diária',
    referenceDate: getTodayIsoDate(),
    location: '',
    coordinator: '',
    sourceFileName: null,
    importedAt: null,
  };
}

function loadStoredPeople(): AttendancePerson[] {
  try {
    const raw = localStorage.getItem(STORAGE_PEOPLE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredMetadata(): SessionMetadata {
  try {
    const raw = localStorage.getItem(STORAGE_METADATA_KEY);
    if (!raw) return createInitialMetadata();
    const parsed = JSON.parse(raw);
    return { ...createInitialMetadata(), ...parsed };
  } catch {
    return createInitialMetadata();
  }
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [people, setPeople] = useState<AttendancePerson[]>(() => loadStoredPeople());
  const [metadata, setMetadata] = useState<SessionMetadata>(() => loadStoredMetadata());
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    loadStoredPeople().length > 0 ? 'attendance' : 'import'
  );
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PEOPLE_KEY, JSON.stringify(people));
    } catch {
      // Ignore storage quota errors
    }
  }, [people]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_METADATA_KEY, JSON.stringify(metadata));
    } catch {
      // Ignore storage quota errors
    }
  }, [metadata]);

  const handleConfirmImport = (
    attendees: ParsedAttendee[],
    fileName: string,
    mode: 'replace' | 'append'
  ) => {
    const nowIso = new Date().toISOString();

    if (mode === 'replace') {
      const nextPeople: AttendancePerson[] = attendees.map((item, idx) => ({
        id: createId(),
        order: idx + 1,
        name: item.name,
        roleOrDept: item.roleOrDept,
        present: false,
        arrivalDate: null,
        arrivalTime: null,
        note: '',
      }));
      setPeople(nextPeople);
      setMetadata((prev) => ({
        ...prev,
        referenceDate: getTodayIsoDate(),
        sourceFileName: fileName,
        importedAt: nowIso,
      }));
    } else {
      setPeople((prev) => {
        const existingNames = new Set(prev.map((p) => p.name.trim().toLowerCase()));
        const maxOrder = prev.reduce((max, p) => Math.max(max, p.order), 0);
        const additions: AttendancePerson[] = [];
        let offset = 1;
        attendees.forEach((item) => {
          if (!existingNames.has(item.name.trim().toLowerCase())) {
            additions.push({
              id: createId(),
              order: maxOrder + offset,
              name: item.name,
              roleOrDept: item.roleOrDept,
              present: false,
              arrivalDate: null,
              arrivalTime: null,
              note: '',
            });
            offset += 1;
          }
        });
        return [...prev, ...additions];
      });
      setMetadata((prev) => ({
        ...prev,
        sourceFileName: fileName,
        importedAt: nowIso,
      }));
    }

    setActiveView('attendance');
  };

  const handleTogglePresent = (id: string) => {
    const today = getTodayIsoDate();
    const currentTime = getCurrentTimeHHMM();

    setPeople((prev) =>
      prev.map((person) => {
        if (person.id !== id) return person;
        if (person.present) {
          return {
            ...person,
            present: false,
            arrivalDate: null,
            arrivalTime: null,
          };
        }
        return {
          ...person,
          present: true,
          arrivalDate: today,
          arrivalTime: currentTime,
        };
      })
    );
  };

  const handleUpdateArrivalDate = (id: string, date: string) => {
    setPeople((prev) =>
      prev.map((person) => (person.id === id ? { ...person, arrivalDate: date } : person))
    );
  };

  const handleUpdateArrivalTime = (id: string, time: string) => {
    setPeople((prev) =>
      prev.map((person) => (person.id === id ? { ...person, arrivalTime: time } : person))
    );
  };

  const handleUpdateNote = (id: string, note: string) => {
    setPeople((prev) =>
      prev.map((person) => (person.id === id ? { ...person, note } : person))
    );
  };

  const handleAddPerson = (name: string, roleOrDept?: string) => {
    setPeople((prev) => {
      const maxOrder = prev.reduce((max, p) => Math.max(max, p.order), 0);
      return [
        ...prev,
        {
          id: createId(),
          order: maxOrder + 1,
          name,
          roleOrDept,
          present: false,
          arrivalDate: null,
          arrivalTime: null,
          note: '',
        },
      ];
    });
  };

  const handleRemovePerson = (id: string) => {
    setPeople((prev) => prev.filter((person) => person.id !== id));
  };

  const handleMarkAllPresent = () => {
    const today = getTodayIsoDate();
    const currentTime = getCurrentTimeHHMM();
    setPeople((prev) =>
      prev.map((person) =>
        person.present
          ? person
          : {
              ...person,
              present: true,
              arrivalDate: today,
              arrivalTime: currentTime,
            }
      )
    );
  };

  const handleClearAllMarks = () => {
    setPeople((prev) =>
      prev.map((person) => ({
        ...person,
        present: false,
        arrivalDate: null,
        arrivalTime: null,
      }))
    );
  };

  const handleUpdateMetadata = (patch: Partial<SessionMetadata>) => {
    setMetadata((prev) => ({ ...prev, ...patch }));
  };

  const handleResetSession = () => {
    setPeople([]);
    setMetadata(createInitialMetadata());
    setActiveView('import');
  };

  const presentCount = people.filter((p) => p.present).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenExport={() => setIsExportOpen(true)}
        hasPeople={people.length > 0}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {activeView === 'import' && (
          <ImportPanel
            existingCount={people.length}
            onConfirmImport={handleConfirmImport}
            onCancel={people.length > 0 ? () => setActiveView('attendance') : undefined}
          />
        )}

        {activeView === 'attendance' && (
          <AttendanceWorkspace
            people={people}
            metadata={metadata}
            onTogglePresent={handleTogglePresent}
            onUpdateArrivalDate={handleUpdateArrivalDate}
            onUpdateArrivalTime={handleUpdateArrivalTime}
            onUpdateNote={handleUpdateNote}
            onAddPerson={handleAddPerson}
            onRemovePerson={handleRemovePerson}
            onMarkAllPresent={handleMarkAllPresent}
            onClearAllMarks={handleClearAllMarks}
            onGoToImport={() => setActiveView('import')}
            onOpenExport={() => setIsExportOpen(true)}
          />
        )}

        {activeView === 'settings' && (
          <ReportSettingsPanel
            metadata={metadata}
            peopleCount={people.length}
            presentCount={presentCount}
            onUpdateMetadata={handleUpdateMetadata}
            onOpenExport={() => setIsExportOpen(true)}
            onResetSession={handleResetSession}
            onBackToAttendance={() => setActiveView('attendance')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Ponto de Presença — Registro local com exportação em PDF</span>
          <span>Os dados da chamada permanecem salvos automaticamente neste navegador.</span>
        </div>
      </footer>

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        people={people}
        metadata={metadata}
        onUpdateMetadata={handleUpdateMetadata}
      />
    </div>
  );
}
