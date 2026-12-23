import React, { useMemo, useState } from 'react';
import { Printer, FileSpreadsheet, FileText, ChevronRight } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import { buildConsolidatedStudentReport, calculateComponentTotal, getExamComponentsForSubject } from '../../utils/calculations';
import { exportRowsToCSV, exportRowsToExcel, exportTableToPDF } from '../../utils/exportUtils';
import { formatDate } from '../../utils/helpers';
import { Badge, Button, Card, selectCls } from '../ui/Common';

type ReportTypeId =
  | 'result_sheet'
  | 'class_summary'
  | 'pass_fail'
  | 'pending_marks'
  | 'subject_marks'
  | 'exam_marks'
  | 'student_perf'
  | 'class_students'
  | 'section_students'
  | 'timetable';

const REPORT_CATALOG: { id: ReportTypeId; title: string; group: string }[] = [
  { id: 'result_sheet', title: 'Result Sheet (Broadsheet)', group: 'Results' },
  { id: 'class_summary', title: 'Class-wise Result Summary', group: 'Results' },
  { id: 'pass_fail', title: 'Pass / Fail Summary', group: 'Results' },
  { id: 'pending_marks', title: 'Pending Marks Entry', group: 'Tracking' },
  { id: 'subject_marks', title: 'Subject-wise Marks Report', group: 'Analysis' },
  { id: 'exam_marks', title: 'Examination-wise Marks', group: 'Analysis' },
  { id: 'student_perf', title: 'Student Performance Report', group: 'Analysis' },
  { id: 'class_students', title: 'Class-wise Student List', group: 'Directory' },
  { id: 'section_students', title: 'Section-wise Student List', group: 'Directory' },
  { id: 'timetable', title: 'Examination Timetable', group: 'Schedule' },
];

export const ReportsSheetsPage: React.FC = () => {
  const { state, activeSession, notify } = useEMS();
  const [reportType, setReportType] = useState<ReportTypeId>('result_sheet');

  const sessionSections = useMemo(
    () => state.classSections.filter((c) => c.sessionId === activeSession.id),
    [state.classSections, activeSession.id]
  );
  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === activeSession.id),
    [state.examinations, activeSession.id]
  );

  const [csFilter, setCsFilter] = useState(sessionSections[0]?.id || 'ALL');
  const [examFilter, setExamFilter] = useState(sessionExams.find((e) => e.category === 'HALF_YEARLY')?.id || sessionExams[0]?.id || '');

  const currentMeta = REPORT_CATALOG.find((r) => r.id === reportType)!;
  const selectedCs = sessionSections.find((c) => c.id === csFilter) || sessionSections[0];
  const selectedExam = sessionExams.find((e) => e.id === examFilter) || sessionExams[0];

  const reportData = useMemo((): { headers: string[]; rows: (string | number)[][]; landscape?: boolean } => {
    const studentsInScope =
      csFilter === 'ALL'
        ? state.students.filter((s) => s.sessionId === activeSession.id)
        : state.students.filter((s) => s.classSectionId === csFilter);

    if (reportType === 'timetable') {
      const list = state.timetable
        .filter((t) => t.sessionId === activeSession.id && (csFilter === 'ALL' || t.classSectionId === csFilter))
        .sort((a, b) => a.date.localeCompare(b.date));
      return {
        headers: ['Date', 'Time', 'Class-Sec', 'Subject', 'Max', 'Room', 'Status'],
        rows: list.map((t) => {
          const cs = state.classSections.find((c) => c.id === t.classSectionId);
          const sub = state.subjects.find((s) => s.id === t.subjectId);
          return [formatDate(t.date), `${t.startTime}-${t.endTime}`, `${cs?.classLevel}-${cs?.section}`, sub?.name || '', t.maxMarks, t.roomNo, t.published ? 'Published' : 'Draft'];
        }),
      };
    }

    if (reportType === 'class_students' || reportType === 'section_students') {
      return {
        headers: ['Adm No', 'Roll No', 'Student Name', 'Class-Sec', 'Gender', 'DOB', "Father's Name", 'Phone', 'Status'],
        rows: studentsInScope.map((s) => [
          s.admissionNo, s.rollNo, s.name, `${s.classLevel}-${s.section}`, s.gender, formatDate(s.dob), s.fatherName, s.guardianPhone, s.status,
        ]),
        landscape: true,
      };
    }

    if (reportType === 'pending_marks') {
      const sheets = state.markSheets.filter((m) => m.sessionId === activeSession.id && m.status !== 'Approved' && m.status !== 'Locked');
      return {
        headers: ['Examination', 'Class-Sec', 'Subject', 'Status', 'Missing', 'Submitted By'],
        rows: sheets.map((ms) => {
          const ex = state.examinations.find((e) => e.id === ms.examId);
          const cs = state.classSections.find((c) => c.id === ms.classSectionId);
          const sub = state.subjects.find((s) => s.id === ms.subjectId);
          const stus = state.students.filter((s) => s.classSectionId === ms.classSectionId);
          const missing =
            ex && sub
              ? stus.filter((st) => {
                  const me = state.markEntries.find(
                    (m) => m.examId === ms.examId && m.classSectionId === ms.classSectionId && m.subjectId === ms.subjectId && m.studentId === st.id
                  );
                  return calculateComponentTotal(me?.values, getExamComponentsForSubject(ex, sub)).isIncomplete;
                }).length
              : 0;
          return [ex?.shortName || '—', `${cs?.classLevel}-${cs?.section}`, sub?.name || '—', ms.status, `${missing}/${stus.length}`, ms.submittedBy || 'Not submitted'];
        }),
      };
    }

    if (reportType === 'class_summary' || reportType === 'pass_fail') {
      return {
        headers: ['Class-Sec', 'Group', 'Stream', 'Students', 'Passed', 'Comp/Fail', 'Pass %', 'Avg %'],
        rows: sessionSections.map((cs) => {
          const stus = state.students.filter((s) => s.classSectionId === cs.id);
          const reps = stus.map((st) => buildConsolidatedStudentReport(st, cs, state.subjects, sessionExams, state.markEntries, state.gradingConfig));
          const pass = reps.filter((r) => r.passedAll).length;
          const avg = reps.length ? (reps.reduce((a, b) => a + b.percentage, 0) / reps.length).toFixed(1) : '0.0';
          const pp = reps.length ? ((pass / reps.length) * 100).toFixed(1) : '0.0';
          return [`${cs.classLevel}-${cs.section}`, cs.classGroup, cs.stream, stus.length, pass, reps.length - pass, `${pp}%`, `${avg}%`];
        }),
      };
    }

    if (reportType === 'subject_marks' && selectedCs) {
      const subs = state.subjects.filter((s) => s.applicableClasses.includes(selectedCs.classLevel) && (s.stream === 'All' || s.stream === selectedCs.stream));
      const stus = state.students.filter((s) => s.classSectionId === selectedCs.id);
      return {
        headers: ['Code', 'Subject Name', 'Students', 'Average', 'Highest', 'Lowest', 'Pass Count'],
        rows: subs.map((sub) => {
          const scores = stus.map((st) => {
            const rep = buildConsolidatedStudentReport(st, selectedCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig);
            return rep.subjects.find((x) => x.subject.id === sub.id)?.finalObtained ?? 0;
          });
          const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '0';
          return [sub.code, sub.name, stus.length, avg, scores.length ? Math.max(...scores) : 0, scores.length ? Math.min(...scores) : 0, `${scores.filter((v) => v >= state.gradingConfig.minPassPercentage).length}/${stus.length}`];
        }),
      };
    }

    if (reportType === 'result_sheet' && selectedCs) {
      const stus = state.students.filter((s) => s.classSectionId === selectedCs.id);
      const subs = state.subjects.filter((s) => s.applicableClasses.includes(selectedCs.classLevel) && (s.stream === 'All' || s.stream === selectedCs.stream) && s.category !== 'VOCATIONAL_ART_PE');
      return {
        headers: ['Roll', 'Student Name', ...subs.map((s) => s.code), 'Total', '%', 'Grade', 'Result'],
        rows: stus.map((st) => {
          const rep = buildConsolidatedStudentReport(st, selectedCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig);
          return [st.rollNo, st.name, ...subs.map((s) => rep.subjects.find((x) => x.subject.id === s.id)?.finalObtained ?? '—'), `${rep.totalObtained}/${rep.totalMax}`, `${rep.percentage}%`, rep.overallGrade, rep.resultStatus];
        }),
        landscape: true,
      };
    }

    return {
      headers: ['Adm No', 'Roll', 'Student Name', 'Class', 'Total', '%', 'Grade', 'Status', 'Failed Subjects'],
      rows: studentsInScope.map((st) => {
        const cs = state.classSections.find((c) => c.id === st.classSectionId)!;
        const rep = buildConsolidatedStudentReport(st, cs, state.subjects, sessionExams, state.markEntries, state.gradingConfig);
        return [st.admissionNo, st.rollNo, st.name, `${cs.classLevel}-${cs.section}`, `${rep.totalObtained}/${rep.totalMax}`, `${rep.percentage}%`, rep.overallGrade, rep.resultStatus, rep.failedSubjects.join(', ') || 'None'];
      }),
      landscape: true,
    };
  }, [reportType, csFilter, selectedCs, sessionSections, sessionExams, state, activeSession.id]);

  const handleExportExcel = () => {
    const jsonRows = reportData.rows.map((r) => {
      const obj: Record<string, string | number> = {};
      reportData.headers.forEach((h, i) => (obj[h] = r[i]));
      return obj;
    });
    exportRowsToExcel(`${currentMeta.title.replace(/\s+/g, '_')}_${activeSession.name}.xlsx`, 'Report', jsonRows);
    notify(`Exported ${currentMeta.title} to Excel.`);
  };

  const handleExportPDF = () => {
    exportTableToPDF(
      currentMeta.title,
      `Session: ${activeSession.name} | Scope: ${csFilter === 'ALL' ? 'All Classes' : `Class ${selectedCs?.classLevel}-${selectedCs?.section}`} | Exam: ${selectedExam?.shortName || 'Consolidated'}`,
      state.schoolProfile,
      reportData.headers,
      reportData.rows,
      `${currentMeta.title.replace(/\s+/g, '_')}_${activeSession.name}.pdf`,
      Boolean(reportData.landscape)
    );
    notify(`Downloaded ${currentMeta.title} as PDF.`);
  };

  return (
    <div className="space-y-5">
      <div className="no-print">
        <h2 className="text-[20px] font-bold text-[#1A120F]">Reports &amp; Exportable Sheets</h2>
        <p className="text-[13px] text-[#6B6460]">Pick any of the 9 official school reports on the left to preview, print, or export as PDF / Excel.</p>
      </div>

      {/* Clean Left Menu + Right Sheet Preview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="no-print p-2.5 lg:col-span-3 lg:self-start">
          <div className="space-y-0.5">
            {REPORT_CATALOG.map((item) => {
              const active = reportType === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setReportType(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] transition ${
                    active ? 'bg-[#EBF5FE] font-semibold text-[#2E86E5]' : 'font-medium text-[#4A5068] hover:bg-[#F6F7FB]'
                  }`}
                >
                  <span className="truncate">{item.title}</span>
                  <ChevronRight className={`h-4 w-4 shrink-0 ${active ? 'text-[#2E86E5]' : 'text-[#C2C7D6]'}`} />
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="print-landscape overflow-hidden lg:col-span-9">
          {/* Single Clean Filter + Export Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAE5] bg-[#F8F7F5] px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <select value={csFilter} onChange={(e) => setCsFilter(e.target.value)} className={`${selectCls} w-auto`}>
                <option value="ALL">All Classes</option>
                {sessionSections.map((cs) => (
                  <option key={cs.id} value={cs.id}>Class {cs.classLevel}–{cs.section}</option>
                ))}
              </select>
              <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} className={`${selectCls} w-auto`}>
                {sessionExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.shortName} ({ex.classGroup})</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" /> Print
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const jsonRows = reportData.rows.map((r) => {
                    const obj: Record<string, string | number> = {};
                    reportData.headers.forEach((h, i) => (obj[h] = r[i]));
                    return obj;
                  });
                  exportRowsToCSV(`${currentMeta.title.replace(/\s+/g, '_')}_${activeSession.name}.csv`, jsonRows);
                  notify(`Exported ${currentMeta.title} to CSV.`);
                }}
              >
                CSV
              </Button>
              <Button variant="mint" size="sm" onClick={handleExportExcel}>
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </Button>
              <Button size="sm" onClick={handleExportPDF}>
                <FileText className="h-3.5 w-3.5" /> PDF
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-[#ECEAE5] px-5 py-3">
            <div>
              <h3 className="text-[15px] font-bold text-[#1A120F]">{currentMeta.title}</h3>
              <p className="text-[12px] text-[#6B6460]">
                {state.schoolProfile.name} · Session {activeSession.name}
              </p>
            </div>
            <Badge className="bg-[#F2F4F8] text-[#4A5068]">{reportData.rows.length} rows</Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#ECEAE5] bg-[#F8F7F5] text-[11.5px] font-semibold text-[#6B6460]">
                  {reportData.headers.map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE5]">
                {reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F8F7F5]">
                    {row.map((cell, ci) => (
                      <td key={ci} className={`whitespace-nowrap px-4 py-2.5 ${ci === 0 ? 'font-mono font-bold text-[#2E86E5]' : ci === 1 ? 'font-semibold text-[#1A120F]' : 'text-[#4A5068]'}`}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
