import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { CoScholasticEntry, SchoolProfile } from '../types/ems';
import type { StudentConsolidatedReport, StudentExamReport } from './calculations';
import { formatDate } from './helpers';

export function exportRowsToExcel(filename: string, sheetName: string, rows: Record<string, string | number | boolean | null | undefined>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportRowsToCSV(filename: string, rows: Record<string, string | number | boolean | null | undefined>[]) {
  if (rows.length === 0) return;
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportTableToPDF(
  title: string,
  subtitle: string,
  school: SchoolProfile,
  headers: string[],
  rows: (string | number)[][],
  filename: string,
  landscape = false
) {
  const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(26, 18, 15);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(school.name, pageWidth / 2, 10, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${school.address}, ${school.cityStatePin} | Affiliation: ${school.affiliationNo} | Ph: ${school.phone}`, pageWidth / 2, 16, { align: 'center' });

  doc.setTextColor(24, 22, 37);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, 14, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(112, 108, 132);
  doc.text(subtitle, 14, 40);
  doc.text(`Generated on: ${new Date().toLocaleString('en-IN')}`, pageWidth - 14, 40, { align: 'right' });

  autoTable(doc, {
    startY: 45,
    head: [headers],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [24, 22, 37] },
    headStyles: { fillColor: [235, 245, 254], textColor: [26, 18, 15], fontStyle: 'bold', lineColor: [200, 227, 252] },
    alternateRowStyles: { fillColor: [250, 249, 253] },
    margin: { left: 12, right: 12 },
  });

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 240;
  if (finalY < doc.internal.pageSize.getHeight() - 25) {
    const sigY = Math.max(finalY + 18, doc.internal.pageSize.getHeight() - 22);
    doc.setFontSize(8.5);
    doc.setTextColor(70, 68, 86);
    doc.text('Prepared By / Class Teacher', 20, sigY);
    doc.text(`Examination In-charge (${school.examInchargeName})`, pageWidth / 2, sigY, { align: 'center' });
    doc.text(`Principal (${school.principalName})`, pageWidth - 20, sigY, { align: 'right' });
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

function drawReportCardOnDoc(
  doc: jsPDF,
  school: SchoolProfile,
  sessionName: string,
  title: string,
  report: StudentExamReport | StudentConsolidatedReport,
  isConsolidated: boolean,
  coScholastic?: CoScholasticEntry
) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  // Outer border
  doc.setDrawColor(26, 18, 15);
  doc.setLineWidth(0.8);
  doc.rect(8, 8, pw - 16, ph - 16);
  doc.setDrawColor(220, 212, 251);
  doc.setLineWidth(0.3);
  doc.rect(10, 10, pw - 20, ph - 20);

  // School header band
  doc.setFillColor(26, 18, 15);
  doc.rect(10, 10, pw - 20, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(school.name.toUpperCase(), pw / 2, 20, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(school.boardLine, pw / 2, 25.5, { align: 'center' });
  doc.text(`${school.address}, ${school.cityStatePin} | Ph: ${school.phone} | Aff. No: ${school.affiliationNo}`, pw / 2, 30.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`${school.reportCardTitle}  ·  SESSION ${sessionName}`, pw / 2, 35.8, { align: 'center' });

  // Exam badge strip
  doc.setFillColor(235, 245, 254);
  doc.rect(10, 38, pw - 20, 9, 'F');
  doc.setTextColor(26, 18, 15);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(title, pw / 2, 44, { align: 'center' });

  // Student info box
  const s = report.student;
  doc.setTextColor(24, 22, 37);
  doc.setDrawColor(232, 228, 245);
  doc.rect(14, 51, pw - 28, 28);
  doc.setFontSize(9);

  const leftInfo = [
    ['Student Name', s.name],
    ['Admission No.', s.admissionNo],
    ["Father's Name", s.fatherName],
    ...(school.showMotherName ? [["Mother's Name", s.motherName]] : []),
  ];
  const rightInfo = [
    ['Class & Section', `Class ${s.classLevel} – ${s.section} (${s.stream})`],
    ['Roll Number', s.rollNo],
    ...(school.showDob ? [['Date of Birth', formatDate(s.dob)]] : []),
    ['Contact', s.guardianPhone],
  ];

  leftInfo.forEach(([k, v], idx) => {
    const y = 57 + idx * 6.2;
    doc.setFont('helvetica', 'bold');
    doc.text(`${k}:`, 18, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(v), 50, y);
  });
  rightInfo.forEach(([k, v], idx) => {
    const y = 57 + idx * 6.2;
    doc.setFont('helvetica', 'bold');
    doc.text(`${k}:`, 114, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(v), 146, y);
  });

  // Scholastic Table
  let tableHead: string[];
  let tableBody: (string | number)[][];

  if (!isConsolidated) {
    const exRep = report as StudentExamReport;
    tableHead = ['Code', 'Subject Name', 'Theory', 'Pract / IA', 'Obtained', 'Max', '%', 'Grade', 'Status'];
    tableBody = exRep.subjects.map((sub) => [
      sub.subject.code,
      sub.subject.name,
      sub.theoryMax > 0 ? `${sub.theoryObt ?? '—'}/${sub.theoryMax}` : '—',
      sub.practicalMax + sub.internalMax > 0 ? `${(sub.practicalObt ?? 0) + (sub.internalObt ?? 0) + (sub.maObt ?? 0) + (sub.portfolioObt ?? 0) + (sub.seObt ?? 0)}/${sub.practicalMax + sub.internalMax}` : '—',
      sub.obtained,
      sub.maxMarks,
      `${sub.percentage}%`,
      sub.grade,
      sub.statusText,
    ]);
  } else {
    const cRep = report as StudentConsolidatedReport;
    if (cRep.classGroup === 'VI-VIII') {
      tableHead = ['Subject', 'Term I (100)', 'T1 (40%)', 'Term II (100)', 'T2 (60%)', 'Final (100)', 'Grade', 'Status'];
      tableBody = cRep.subjects.map((sub) => [
        sub.subject.name,
        sub.term1Total ?? '—',
        sub.term1Weighted40 ?? '—',
        sub.term2Total ?? '—',
        sub.term2Weighted60 ?? '—',
        sub.finalObtained,
        sub.grade,
        sub.statusText,
      ]);
    } else {
      tableHead = ['Code', 'Subject', 'Theory', 'Pract / PA', 'Final Total', 'Max', '%', 'Grade', 'Status'];
      tableBody = cRep.subjects.map((sub) => [
        sub.subject.code,
        sub.subject.name,
        `${sub.theoryObt}/${sub.theoryMax}`,
        `${sub.practicalObt}/${sub.practicalMax}`,
        sub.finalObtained,
        sub.finalMax,
        `${sub.percentage}%`,
        sub.grade,
        sub.statusText,
      ]);
    }
  }

  autoTable(doc, {
    startY: 84,
    head: [tableHead],
    body: tableBody,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [24, 22, 37], halign: 'center' },
    columnStyles: { 1: { halign: 'left' } },
    headStyles: { fillColor: [26, 18, 15], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 249, 253] },
    margin: { left: 14, right: 14 },
  });

  let y = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 150) + 6;

  // Overall Summary Strip
  doc.setFillColor(241, 237, 255);
  doc.roundedRect(14, y, pw - 28, 16, 2, 2, 'F');
  doc.setTextColor(24, 22, 37);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Marks: ${report.totalObtained} / ${report.totalMax}`, 20, y + 10);
  doc.text(`Percentage: ${report.percentage}%`, 84, y + 10);
  doc.text(`Overall Grade: ${report.overallGrade}`, 132, y + 10);
  const passColor = report.resultStatus === 'PASS' ? [21, 132, 111] : [194, 45, 78];
  doc.setTextColor(passColor[0], passColor[1], passColor[2]);
  doc.text(`Result: ${report.resultStatus}`, pw - 20, y + 10, { align: 'right' });

  y += 23;

  // Co-Scholastic Box
  if (coScholastic) {
    const cg = report.classSection.classGroup;
    const coRows =
      cg === 'XI-XII'
        ? [
            ['General Studies', coScholastic.generalStudies],
            ['Health & Physical Education', coScholastic.healthPE],
            ['Work Experience / SEWA', coScholastic.workExperienceSEWA],
            ['Discipline', coScholastic.discipline],
          ]
        : [
            ['Art Education', coScholastic.artEducation],
            ['Health & Physical Education', coScholastic.healthPE],
            ['Work Experience / Games', coScholastic.workExperienceSEWA],
            ['Discipline', coScholastic.discipline],
          ];
    autoTable(doc, {
      startY: y,
      head: [['Co-Scholastic / Internal Area', 'Grade']],
      body: coRows,
      theme: 'grid',
      styles: { fontSize: 8.2, cellPadding: 2.5 },
      headStyles: { fillColor: [43, 180, 154], textColor: [255, 255, 255] },
      margin: { left: 14, right: 14 },
    });
    y = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 30) + 6;
  }

  // Remarks
  doc.setTextColor(24, 22, 37);
  doc.setDrawColor(232, 228, 245);
  doc.rect(14, y, pw - 28, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Class Teacher Remarks:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(coScholastic?.teacherRemark || 'Satisfactory academic performance. Keep up the steady effort.', 18, y + 12.5, { maxWidth: pw - 36 });

  // Signatures
  const sigY = ph - 32;
  doc.setDrawColor(160, 155, 180);
  doc.line(20, sigY, 64, sigY);
  doc.line(pw / 2 - 22, sigY, pw / 2 + 22, sigY);
  doc.line(pw - 64, sigY, pw - 20, sigY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Class Teacher', 42, sigY + 5, { align: 'center' });
  doc.text('Examination In-charge', pw / 2, sigY + 5, { align: 'center' });
  doc.text('Principal', pw - 42, sigY + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(112, 108, 132);
  doc.text(school.examInchargeName, pw / 2, sigY + 9, { align: 'center' });
  doc.text(school.principalName, pw - 42, sigY + 9, { align: 'center' });

  doc.setFontSize(7);
  doc.text(school.reportCardFooterNote, pw / 2, ph - 14, { align: 'center', maxWidth: pw - 32 });
}

export function downloadIndividualReportCardPDF(
  school: SchoolProfile,
  sessionName: string,
  examTitle: string,
  report: StudentExamReport | StudentConsolidatedReport,
  isConsolidated: boolean,
  coScholastic?: CoScholasticEntry
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawReportCardOnDoc(doc, school, sessionName, examTitle, report, isConsolidated, coScholastic);
  const safeName = `${report.student.admissionNo}_${report.student.name.replace(/\s+/g, '_')}.pdf`;
  doc.save(safeName);
}

export function downloadBulkReportCardsPDF(
  school: SchoolProfile,
  sessionName: string,
  examTitle: string,
  items: { report: StudentExamReport | StudentConsolidatedReport; coScholastic?: CoScholasticEntry }[],
  isConsolidated: boolean,
  filename: string
) {
  if (items.length === 0) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  items.forEach((item, idx) => {
    if (idx > 0) doc.addPage();
    drawReportCardOnDoc(doc, school, sessionName, examTitle, item.report, isConsolidated, item.coScholastic);
  });
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
