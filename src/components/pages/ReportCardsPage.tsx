import React, { useEffect, useMemo, useState } from 'react';
import { Search, Printer, Download, Users, User, FileBadge2, CheckSquare, Square } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import { buildConsolidatedStudentReport, buildStudentExamReport } from '../../utils/calculations';
import { downloadBulkReportCardsPDF, downloadIndividualReportCardPDF } from '../../utils/exportUtils';
import { Button, Card, EmptyState, TabPills, inputCls, selectCls } from '../ui/Common';
import { REPORT_CARD_TEMPLATE_META, ReportCardSheet } from './ReportCardSheet';
import type { ReportCardTemplateId } from '../../types/ems';

export const ReportCardsPage: React.FC = () => {
  const { state, activeSession, reportCardFocus, setReportCardFocus, updateSchoolProfile, notify } = useEMS();
  const [mode, setMode] = useState<'individual' | 'bulk'>('individual');
  const [sessionId, setSessionId] = useState(activeSession.id);

  const targetSession = state.sessions.find((s) => s.id === sessionId) || activeSession;
  const sessionSections = useMemo(
    () => state.classSections.filter((c) => c.sessionId === targetSession.id),
    [state.classSections, targetSession.id]
  );
  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === targetSession.id && e.status !== 'Draft' && e.status !== 'Scheduled'),
    [state.examinations, targetSession.id]
  );

  const [lookupQuery, setLookupQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [examChoice, setExamChoice] = useState<string>('CONSOLIDATED');

  const [bulkCsId, setBulkCsId] = useState(sessionSections[0]?.id || '');
  const [bulkExamChoice, setBulkExamChoice] = useState<string>('CONSOLIDATED');
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setSessionId(activeSession.id);
  }, [activeSession.id]);

  useEffect(() => {
    if (reportCardFocus) {
      setMode('individual');
      if (reportCardFocus.studentId) setSelectedStudentId(reportCardFocus.studentId);
      if (reportCardFocus.classSectionId) setBulkCsId(reportCardFocus.classSectionId);
      if (reportCardFocus.examId) setExamChoice(reportCardFocus.examId);
      setReportCardFocus(null);
    }
  }, [reportCardFocus, setReportCardFocus]);

  const sessionStudents = useMemo(
    () => state.students.filter((s) => s.sessionId === targetSession.id),
    [state.students, targetSession.id]
  );

  const matchingStudents = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return sessionStudents;
    return sessionStudents.filter(
      (s) => s.rollNo.toLowerCase().includes(q) || s.admissionNo.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    );
  }, [lookupQuery, sessionStudents]);

  const activeStudent = sessionStudents.find((s) => s.id === selectedStudentId) || matchingStudents[0] || null;
  const activeCs = activeStudent ? state.classSections.find((c) => c.id === activeStudent.classSectionId) : null;
  const activeExam = examChoice !== 'CONSOLIDATED' ? sessionExams.find((e) => e.id === examChoice) : undefined;

  const individualReport = useMemo(() => {
    if (!activeStudent || !activeCs) return null;
    return !activeExam
      ? buildConsolidatedStudentReport(activeStudent, activeCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig)
      : buildStudentExamReport(activeStudent, activeCs, activeExam, state.subjects, state.markEntries, state.gradingConfig);
  }, [activeStudent, activeCs, activeExam, state.subjects, sessionExams, state.markEntries, state.gradingConfig]);

  const activeCoScholastic = activeStudent
    ? state.coScholastic.find((c) => c.studentId === activeStudent.id && c.sessionId === targetSession.id && c.term === 'Term II') ||
      state.coScholastic.find((c) => c.studentId === activeStudent.id && c.sessionId === targetSession.id)
    : undefined;

  const selectedBulkCs = sessionSections.find((c) => c.id === bulkCsId) || sessionSections[0];
  const bulkStudents = useMemo(
    () => (selectedBulkCs ? state.students.filter((s) => s.classSectionId === selectedBulkCs.id) : []),
    [state.students, selectedBulkCs]
  );

  useEffect(() => {
    setBulkSelectedIds(bulkStudents.map((s) => s.id));
  }, [bulkCsId, bulkStudents]);

  const bulkExam = bulkExamChoice !== 'CONSOLIDATED' ? sessionExams.find((e) => e.id === bulkExamChoice) : undefined;

  const bulkItems = useMemo(() => {
    if (!selectedBulkCs) return [];
    return bulkStudents
      .filter((s) => bulkSelectedIds.includes(s.id))
      .map((stu) => ({
        student: stu,
        report: !bulkExam
          ? buildConsolidatedStudentReport(stu, selectedBulkCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig)
          : buildStudentExamReport(stu, selectedBulkCs, bulkExam, state.subjects, state.markEntries, state.gradingConfig),
        coScholastic:
          state.coScholastic.find((c) => c.studentId === stu.id && c.sessionId === targetSession.id && c.term === 'Term II') ||
          state.coScholastic.find((c) => c.studentId === stu.id && c.sessionId === targetSession.id),
      }));
  }, [selectedBulkCs, bulkStudents, bulkSelectedIds, bulkExam, state.subjects, sessionExams, state.markEntries, state.gradingConfig, state.coScholastic, targetSession.id]);

  const individualTitle = activeExam ? activeExam.name : 'CONSOLIDATED ANNUAL PROGRESS REPORT';
  const bulkTitle = bulkExam ? bulkExam.name : 'CONSOLIDATED ANNUAL PROGRESS REPORT';

  return (
    <div className="space-y-5">
      {/* Top Mode Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-bold text-[#1A120F]">Report Cards &amp; PDF Printing</h2>
          <p className="text-[13px] text-[#6B6460]">Search by Roll/Admission No or print one-click combined PDFs for an entire class.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TabPills
            active={mode}
            onChange={(id) => setMode(id as 'individual' | 'bulk')}
            tabs={[
              { id: 'individual', label: 'Individual Search', icon: <User className="h-3.5 w-3.5" /> },
              { id: 'bulk', label: 'Bulk Class PDF', icon: <Users className="h-3.5 w-3.5" /> },
            ]}
          />
          <select value={targetSession.id} onChange={(e) => setSessionId(e.target.value)} className="rounded-xl border border-[#E6E4DF] bg-white px-3 py-1.5 text-[12.5px] font-semibold">
            {state.sessions.map((s) => (
              <option key={s.id} value={s.id}>Session {s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Clean 2-Pane Split Studio */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Control Panel */}
        <Card className="no-print flex flex-col gap-3 p-4 xl:col-span-4 xl:sticky xl:top-0 xl:max-h-[calc(100vh-130px)]">
          {mode === 'individual' ? (
            <>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#4A5068]">Search Student</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#838AA2]" />
                  <input
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder="Roll No, Admission No or Name..."
                    className={`${inputCls} pl-9`}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#4A5068]">Report Format</label>
                <select value={examChoice} onChange={(e) => setExamChoice(e.target.value)} className={selectCls}>
                  <option value="CONSOLIDATED">Annual Consolidated Report Card</option>
                  {sessionExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.name} ({ex.classGroup})</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 space-y-1 overflow-y-auto border-t border-[#ECEAE5] pt-2">
                {matchingStudents.map((stu) => {
                  const sel = activeStudent?.id === stu.id;
                  return (
                    <button
                      key={stu.id}
                      onClick={() => setSelectedStudentId(stu.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                        sel ? 'bg-[#EBF5FE] text-[#2E86E5]' : 'hover:bg-[#F6F7FB]'
                      }`}
                    >
                      <img src={stu.photoDataUrl} alt={stu.name} className="h-8 w-8 rounded-full" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold">{stu.name}</p>
                        <p className="text-[11px] text-[#6B6460]">
                          {stu.classLevel}-{stu.section} · Roll {stu.rollNo} · {stu.admissionNo}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#4A5068]">Select Class &amp; Section</label>
                <select value={selectedBulkCs?.id || ''} onChange={(e) => setBulkCsId(e.target.value)} className={selectCls}>
                  {sessionSections.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      Class {cs.classLevel}–{cs.section} {cs.stream !== 'General' ? `(${cs.stream})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#4A5068]">Select Examination</label>
                <select value={bulkExamChoice} onChange={(e) => setBulkExamChoice(e.target.value)} className={selectCls}>
                  <option value="CONSOLIDATED">Annual Consolidated Report Card</option>
                  {sessionExams
                    .filter((ex) => selectedBulkCs && ex.classSectionIds.includes(selectedBulkCs.id))
                    .map((ex) => (
                      <option key={ex.id} value={ex.id}>{ex.name}</option>
                    ))}
                </select>
              </div>
              <div className="flex items-center justify-between border-t border-[#ECEAE5] pt-2.5">
                <span className="text-[12px] font-semibold text-[#4A5068]">
                  Selected: {bulkSelectedIds.length} / {bulkStudents.length}
                </span>
                <button
                  onClick={() =>
                    setBulkSelectedIds((prev) => (prev.length === bulkStudents.length ? [] : bulkStudents.map((s) => s.id)))
                  }
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#2E86E5] hover:underline"
                >
                  {bulkSelectedIds.length === bulkStudents.length ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                  Toggle All
                </button>
              </div>
              <div className="flex-1 space-y-1 overflow-y-auto">
                {bulkStudents.map((stu) => {
                  const checked = bulkSelectedIds.includes(stu.id);
                  return (
                    <label
                      key={stu.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition ${
                        checked ? 'bg-[#EBF5FE]/60' : 'hover:bg-[#F6F7FB]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setBulkSelectedIds((prev) => (checked ? prev.filter((id) => id !== stu.id) : [...prev, stu.id]))
                        }
                        className="h-4 w-4 accent-[#2E86E5]"
                      />
                      <span className="font-mono text-[11.5px] font-bold text-[#2E86E5]">{stu.rollNo}</span>
                      <span className="truncate font-medium text-[#1A120F]">{stu.name}</span>
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </Card>

        {/* Right Live A4 Preview */}
        <div className="space-y-4 xl:col-span-8">
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E4DF] bg-white px-4 py-3">
            <span className="text-[13px] font-semibold text-[#4A5068]">
              {mode === 'individual'
                ? activeStudent
                  ? `Previewing: ${activeStudent.name} (${activeStudent.admissionNo})`
                  : 'Select a student'
                : `Bulk Preview: ${bulkItems.length} Report Card(s) Ready`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={state.schoolProfile.reportCardTemplate || 'modern-minimal'}
                onChange={(e) => updateSchoolProfile({ reportCardTemplate: e.target.value as ReportCardTemplateId })}
                className="rounded-full border border-[#E4E2DD] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1A120F] outline-none"
                title="Switch Report Card Template"
              >
                {REPORT_CARD_TEMPLATE_META.map((tm) => (
                  <option key={tm.id} value={tm.id}>{tm.name}</option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="sm"
                disabled={mode === 'individual' ? !individualReport : bulkItems.length === 0}
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" /> Print {mode === 'bulk' ? `All (${bulkItems.length})` : ''}
              </Button>
              <Button
                size="sm"
                disabled={mode === 'individual' ? !individualReport : bulkItems.length === 0}
                onClick={() => {
                  if (mode === 'individual' && individualReport) {
                    downloadIndividualReportCardPDF(
                      state.schoolProfile,
                      targetSession.name,
                      individualTitle,
                      individualReport,
                      examChoice === 'CONSOLIDATED',
                      activeCoScholastic
                    );
                    notify(`Downloaded PDF for ${individualReport.student.name}`);
                  } else if (mode === 'bulk' && bulkItems.length > 0) {
                    downloadBulkReportCardsPDF(
                      state.schoolProfile,
                      targetSession.name,
                      bulkTitle,
                      bulkItems.map((b) => ({ report: b.report, coScholastic: b.coScholastic })),
                      bulkExamChoice === 'CONSOLIDATED',
                      `Bulk_ReportCards_${selectedBulkCs?.classLevel}${selectedBulkCs?.section}_${targetSession.name}.pdf`
                    );
                    notify(`Downloaded combined PDF with ${bulkItems.length} report cards!`);
                  }
                }}
              >
                <Download className="h-3.5 w-3.5" /> Download {mode === 'bulk' ? 'Combined PDF' : 'PDF'}
              </Button>
            </div>
          </div>

          {mode === 'individual' ? (
            individualReport ? (
              <ReportCardSheet
                school={state.schoolProfile}
                sessionName={targetSession.name}
                examTitle={individualTitle}
                report={individualReport}
                isConsolidated={examChoice === 'CONSOLIDATED'}
                coScholastic={activeCoScholastic}
              />
            ) : (
              <EmptyState icon={<FileBadge2 className="h-6 w-6" />} title="Select a Student" description="Pick a student from the left list to view and download their PDF report card." />
            )
          ) : bulkItems.length > 0 ? (
            <div className="space-y-6">
              {bulkItems.map((item) => (
                <ReportCardSheet
                  key={item.student.id}
                  school={state.schoolProfile}
                  sessionName={targetSession.name}
                  examTitle={bulkTitle}
                  report={item.report}
                  isConsolidated={bulkExamChoice === 'CONSOLIDATED'}
                  coScholastic={item.coScholastic}
                />
              ))}
            </div>
          ) : (
            <EmptyState icon={<Users className="h-6 w-6" />} title="No Students Selected" description="Check at least one student in the left panel to generate bulk PDFs." />
          )}
        </div>
      </div>
    </div>
  );
};
