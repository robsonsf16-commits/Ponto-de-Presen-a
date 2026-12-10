import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AttendancePerson, PdfExportOptions, SessionMetadata } from '../types/attendance';

export function formatIsoDateBR(isoDate: string | null): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function exportAttendancePdf(
  people: AttendancePerson[],
  metadata: SessionMetadata,
  options: PdfExportOptions
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  const totalCount = people.length;
  const presentPeople = people.filter((p) => p.present);
  const absentCount = totalCount - presentPeople.length;
  const attendanceRate = totalCount > 0 ? Math.round((presentPeople.length / totalCount) * 100) : 0;

  const rowsSource = options.scope === 'present' ? presentPeople : people;

  // Header Bar
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Relatório de Ponto de Presença', marginX, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225); // Slate 300
  const subtitleParts = [
    metadata.title.trim() || 'Chamada Geral',
    `Data de referência: ${formatIsoDateBR(metadata.referenceDate)}`,
  ];
  if (metadata.location.trim()) {
    subtitleParts.push(metadata.location.trim());
  }
  doc.text(subtitleParts.join('  ·  '), marginX, 20);

  // Generation Timestamp on right of header
  const now = new Date();
  const generatedLabel = `Emitido em ${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(generatedLabel, pageWidth - marginX, 12, { align: 'right' });

  // Summary Metrics Strip
  const summaryTop = 34;
  const boxWidth = (pageWidth - marginX * 2 - 9) / 4;
  const summaryItems = [
    { label: 'Total na Lista', value: String(totalCount) },
    { label: 'Presentes', value: String(presentPeople.length) },
    { label: 'Ausentes', value: String(absentCount) },
    { label: 'Taxa de Presença', value: `${attendanceRate}%` },
  ];

  summaryItems.forEach((item, index) => {
    const x = marginX + index * (boxWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, summaryTop, boxWidth, 16, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, x + 3.5, summaryTop + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(index === 1 ? 15 : 15, index === 1 ? 118 : 23, index === 1 ? 110 : 42);
    doc.text(item.value, x + 3.5, summaryTop + 12.5);
  });

  // Coordinator / Scope meta line
  let tableStartY = 56;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const metaDetails: string[] = [];
  if (metadata.coordinator.trim()) {
    metaDetails.push(`Responsável: ${metadata.coordinator.trim()}`);
  }
  metaDetails.push(
    options.scope === 'present'
      ? `Filtro: Somente presentes registrados (${rowsSource.length})`
      : `Filtro: Lista completa (${rowsSource.length} registros)`
  );
  doc.text(metaDetails.join('   |   '), marginX, tableStartY);
  tableStartY += 4;

  const hasDept = rowsSource.some((p) => Boolean(p.roleOrDept));

  const headRow = ['#', 'Nome'];
  if (hasDept) headRow.push('Setor / Cargo');
  headRow.push('Status', 'Dia da Chegada', 'Horário');
  if (options.includeNotes) headRow.push('Observações');

  const bodyRows = rowsSource.map((person, idx) => {
    const row: string[] = [String(idx + 1), person.name];
    if (hasDept) row.push(person.roleOrDept || '—');
    row.push(
      person.present ? 'Presente' : 'Ausente',
      person.present ? formatIsoDateBR(person.arrivalDate) : '—',
      person.present && person.arrivalTime ? person.arrivalTime : '—'
    );
    if (options.includeNotes) row.push(person.note.trim() || '—');
    return row;
  });

  const statusColumnIndex = hasDept ? 3 : 2;

  autoTable(doc, {
    startY: tableStartY,
    head: [headRow],
    body: bodyRows,
    margin: { left: marginX, right: marginX, bottom: 24 },
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: { top: 2.8, right: 3, bottom: 2.8, left: 3 },
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [30, 41, 59],
      fontStyle: 'bold',
      fontSize: 8.5,
      lineWidth: 0.2,
      lineColor: [203, 213, 225],
    },
    alternateRowStyles: {
      fillColor: [250, 251, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      [statusColumnIndex]: { cellWidth: 22, fontStyle: 'bold' },
      [statusColumnIndex + 1]: { cellWidth: 26, halign: 'center' },
      [statusColumnIndex + 2]: { cellWidth: 20, halign: 'center' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === statusColumnIndex) {
        const val = String(data.cell.raw);
        if (val === 'Presente') {
          data.cell.styles.textColor = [15, 118, 110]; // Teal 700
        } else {
          data.cell.styles.textColor = [148, 163, 184]; // Slate 400
          data.cell.styles.fontStyle = 'normal';
        }
      }
    },
    didDrawPage: () => {
      const pageCount = doc.getNumberOfPages();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Ponto de Presença  ·  ${metadata.title.trim() || 'Relatório Diário'}`,
        marginX,
        pageHeight - 9
      );
      doc.text(
        `Página ${doc.getCurrentPageInfo().pageNumber} de ${pageCount}`,
        pageWidth - marginX,
        pageHeight - 9,
        { align: 'right' }
      );
    },
  });

  // Optional signature block at the end of the table
  if (options.includeSignatureLine) {
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
    let sigY = finalY + 18;
    if (sigY > pageHeight - 28) {
      doc.addPage();
      sigY = 30;
    }
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(marginX, sigY, marginX + 80, sigY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      metadata.coordinator.trim()
        ? `${metadata.coordinator.trim()} — Responsável pela conferência`
        : 'Assinatura do responsável pela conferência',
      marginX,
      sigY + 4.5
    );
  }

  const safeTitle = (metadata.title.trim() || 'presenca')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const fileName = `relatorio-${safeTitle || 'presenca'}-${metadata.referenceDate || getTodayIsoDate()}.pdf`;

  doc.save(fileName);
  return fileName;
}
