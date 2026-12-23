import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Save,
  Send,
  Download,
  Upload,
  Lock,
  AlertTriangle,
  CheckCircle2,
  Users,
  User,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { MarkComponentValues } from '../../types/ems';
import { calculateComponentTotal, getExamComponentsForSubject, getGradeForPercentage } from '../../utils/calculations';
import { exportRowsToExcel } from '../../utils/exportUtils';
import { getGradeBadgeStyle, getWorkflowBadgeStyle, round2 } from '../../utils/helpers';
import { Badge, Button, Card, EmptyState, TabPills, selectCls } from '../ui/Common';

export const MarksEntryPage: React.FC = () => {
  const {
    state,
    activeSession,
    currentRole,
    marksFocus,
    setMarksFocus,
    canAccessClassSection,
    canAccessSubject,
    saveMarkSheetEntries,
    clearMarkSheet,
    setActiveRoute,
    notify,
  } = useEMS();

  const [entryMode, setEntryMode] = useState<'subject' | 'student'>('subject');

  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === activeSession.id && e.status !== 'Draft'),
    [state.examinations, activeSession.id]
  );

  const [examId, setExamId] = useState(marksFocus?.examId || sessionExams[0]?.id || '');
  const selectedExam = sessionExams.find((e) => e.id === examId) || sessionExams[0];

  const availableSections = useMemo(() => {
    if (!selectedExam) return [];
    return state.classSections.filter(
      (cs) => cs.sessionId === activeSession.id && selectedExam.classSectionIds.includes(cs.id) && canAccessClassSection(cs.id)
    );
  }, [state.classSections, activeSession.id, selectedExam, canAccessClassSection]);

  const [csId, setCsId] = useState(marksFocus?.classSectionId || availableSections[0]?.id || '');
  const selectedCs = availableSections.find((c) => c.id === csId) || availableSections[0];

  const availableSubjects = useMemo(() => {
    if (!selectedExam || !selectedCs) return [];
    return state.subjects.filter(
      (sub) =>
        selectedExam.subjectIds.includes(sub.id) &&
        sub.applicableClasses.includes(selectedCs.classLevel) &&
        (sub.stream === 'All' || sub.stream === selectedCs.stream) &&
        canAccessSubject(sub.id)
    );
  }, [state.subjects, selectedExam, selectedCs, canAccessSubject]);

  const [subId, setSubId] = useState(marksFocus?.subjectId || availableSubjects[0]?.id || '');
  const selectedSub = availableSubjects.find((s) => s.id === subId) || availableSubjects[0];

  const studentsInSection = useMemo(
    () => (selectedCs ? state.students.filter((s) => s.classSectionId === selectedCs.id) : []),
    [state.students, selectedCs]
  );

  const [selectedStudentId, setSelectedStudentId] = useState(studentsInSection[0]?.id || '');
  const selectedStudent = studentsInSection.find((s) => s.id === selectedStudentId) || studentsInSection[0];

  const [draft, setDraft] = useState<Record<string, MarkComponentValues>>({});
  const [studentWiseDraft, setStudentWiseDraft] = useState<Record<string, MarkComponentValues>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (marksFocus) {
      if (marksFocus.examId) setExamId(marksFocus.examId);
      if (marksFocus.classSectionId) setCsId(marksFocus.classSectionId);
      if (marksFocus.subjectId) setSubId(marksFocus.subjectId);
      setMarksFocus(null);
    }
  }, [marksFocus, setMarksFocus]);

  const components = useMemo(
    () => (selectedExam && selectedSub ? getExamComponentsForSubject(selectedExam, selectedSub) : []),
    [selectedExam, selectedSub]
  );

  const sheetId = selectedExam && selectedCs && selectedSub ? `${selectedExam.id}__${selectedCs.id}__${selectedSub.id}` : '';
  const sheetMeta = state.markSheets.find((ms) => ms.id === sheetId);
  const isLocked =
    sheetMeta?.status === 'Locked' ||
    sheetMeta?.status === 'Approved' ||
    (currentRole === 'teacher' && (sheetMeta?.status === 'Submitted' || sheetMeta?.status === 'Under Review'));

  useEffect(() => {
    if (!selectedExam || !selectedCs || !selectedSub) return;
    const next: Record<string, MarkComponentValues> = {};
    studentsInSection.forEach((stu) => {
      const existing = state.markEntries.find(
        (m) => m.examId === selectedExam.id && m.classSectionId === selectedCs.id && m.subjectId === selectedSub.id && m.studentId === stu.id
      );
      next[stu.id] = existing ? { ...existing.values } : {};
    });
    setDraft(next);
    setValidationError(null);
  }, [selectedExam, selectedCs, selectedSub, studentsInSection, state.markEntries]);

  useEffect(() => {
    if (!selectedExam || !selectedCs || !selectedStudent) return;
    const next: Record<string, MarkComponentValues> = {};
    availableSubjects.forEach((sub) => {
      const existing = state.markEntries.find(
        (m) => m.examId === selectedExam.id && m.classSectionId === selectedCs.id && m.subjectId === sub.id && m.studentId === selectedStudent.id
      );
      next[sub.id] = existing ? { ...existing.values } : {};
    });
    setStudentWiseDraft(next);
  }, [selectedExam, selectedCs, selectedStudent, availableSubjects, state.markEntries]);

  const updateCell = (studentId: string, key: keyof MarkComponentValues, raw: string, maxMarks: number) => {
    if (isLocked) return;
    let val: number | 'AB' | 'EX' | null = null;
    const trimmed = raw.trim().toUpperCase();
    if (trimmed === '') val = null;
    else if (trimmed === 'AB') val = 'AB';
    else if (trimmed === 'EX') val = 'EX';
    else {
      const num = Number(trimmed);
      if (Number.isNaN(num)) return;
      val = num;
      if (num > maxMarks || num < 0) setValidationError(`Marks must be between 0 and ${maxMarks}.`);
      else setValidationError(null);
    }
    setDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], [key]: val },
    }));
  };

  const setSpecialMark = (studentId: string, key: keyof MarkComponentValues, status: 'AB' | 'EX' | null) => {
    if (isLocked) return;
    setDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], [key]: prev[studentId]?.[key] === status ? null : status },
    }));
  };

  const hasAnyInvalid = useMemo(() => {
    for (const stu of studentsInSection) {
      for (const comp of components) {
        const v = draft[stu.id]?.[comp.key as keyof MarkComponentValues];
        if (typeof v === 'number' && (v < 0 || v > comp.maxMarks)) return true;
      }
    }
    return false;
  }, [studentsInSection, components, draft]);

  const incompleteCount = useMemo(
    () => studentsInSection.filter((stu) => calculateComponentTotal(draft[stu.id], components).isIncomplete).length,
    [studentsInSection, draft, components]
  );

  const handleSaveSubjectSheet = (submit: boolean) => {
    if (!selectedExam || !selectedCs || !selectedSub) return;
    if (hasAnyInvalid) {
      notify('Please fix red cells exceeding maximum marks.', 'error');
      return;
    }
    if (submit && incompleteCount > 0) {
      notify(`Please enter marks for all ${incompleteCount} missing student(s) before submitting.`, 'warning');
      return;
    }
    saveMarkSheetEntries(
      selectedExam.id,
      selectedCs.id,
      selectedSub.id,
      studentsInSection.map((s) => ({ studentId: s.id, values: draft[s.id] || {} })),
      submit
    );
  };

  const handleSaveStudentWise = () => {
    if (!selectedExam || !selectedCs || !selectedStudent) return;
    availableSubjects.forEach((sub) => {
      const existingOthers = studentsInSection
        .filter((s) => s.id !== selectedStudent.id)
        .map((s) => {
          const ex = state.markEntries.find(
            (m) => m.examId === selectedExam.id && m.classSectionId === selectedCs.id && m.subjectId === sub.id && m.studentId === s.id
          );
          return { studentId: s.id, values: ex ? ex.values : {} };
        });
      const targetSheet = state.markSheets.find((ms) => ms.id === `${selectedExam.id}__${selectedCs.id}__${sub.id}`);
      if (targetSheet?.status === 'Locked' || targetSheet?.status === 'Approved') return;
      saveMarkSheetEntries(selectedExam.id, selectedCs.id, sub.id, [
        ...existingOthers,
        { studentId: selectedStudent.id, values: studentWiseDraft[sub.id] || {} },
      ]);
    });
    notify(`Saved all subject marks for ${selectedStudent.name}.`);
  };

  const handleExportTemplate = () => {
    if (!selectedExam || !selectedCs || !selectedSub) return;
    const rows = studentsInSection.map((stu) => {
      const r: Record<string, string | number> = {
        AdmissionNo: stu.admissionNo,
        RollNo: stu.rollNo,
        StudentName: stu.name,
      };
      components.forEach((c) => {
        const v = draft[stu.id]?.[c.key as keyof MarkComponentValues];
        r[`${c.label} (Max ${c.maxMarks})`] = v === null || v === undefined ? '' : v;
      });
      return r;
    });
    exportRowsToExcel(`Marks_${selectedExam.shortName}_${selectedCs.classLevel}${selectedCs.section}_${selectedSub.code}.xlsx`, 'Marks', rows);
    notify('Excel marks sheet downloaded.');
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isLocked) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target?.result as ArrayBuffer), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json<Record<string, string | number>>(wb.Sheets[wb.SheetNames[0]]);
        const next = { ...draft };
        let count = 0;
        rows.forEach((row) => {
          const stu = studentsInSection.find(
            (s) => s.admissionNo === String(row.AdmissionNo || '').trim() || s.rollNo === String(row.RollNo || '').trim()
          );
          if (!stu) return;
          const vals: MarkComponentValues = { ...(next[stu.id] || {}) };
          components.forEach((c) => {
            const k = Object.keys(row).find((x) => x.toLowerCase().startsWith(c.label.toLowerCase()));
            if (k !== undefined) {
              const raw = String(row[k]).trim().toUpperCase();
              if (raw === 'AB' || raw === 'EX') vals[c.key as keyof MarkComponentValues] = raw;
              else if (raw !== '' && !Number.isNaN(Number(raw))) vals[c.key as keyof MarkComponentValues] = Math.min(c.maxMarks, Math.max(0, Number(raw)));
            }
          });
          next[stu.id] = vals;
          count++;
        });
        setDraft(next);
        notify(`Imported marks for ${count} students. Review and click Save / Submit.`);
      } catch {
        notify('Could not read Excel file.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="space-y-5">
      {/* Simple 1-row Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[20px] font-bold text-[#1A120F]">Marks Entry</h2>
          <p className="text-[13px] text-[#6B6460]">Pick an examination and class, then choose a subject card to enter or submit marks.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TabPills
            active={entryMode}
            onChange={(id) => setEntryMode(id as 'subject' | 'student')}
            tabs={[
              { id: 'subject', label: 'Subject-wise Grid', icon: <Users className="h-3.5 w-3.5" /> },
              { id: 'student', label: 'Student-wise Entry', icon: <User className="h-3.5 w-3.5" /> },
            ]}
          />
          <Button variant="secondary" size="sm" onClick={() => setActiveRoute('coscholastic')}>
            <Sparkles className="h-3.5 w-3.5" /> Co-Scholastic
          </Button>
        </div>
      </div>

      {/* Step 1: Select Exam & Class */}
      <Card className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[#4A5068]">1. Select Examination</label>
          <select value={selectedExam?.id || ''} onChange={(e) => setExamId(e.target.value)} className={selectCls}>
            {sessionExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.classGroup}) — {ex.status}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[#4A5068]">2. Select Class &amp; Section</label>
          <select value={selectedCs?.id || ''} onChange={(e) => setCsId(e.target.value)} className={selectCls}>
            {availableSections.map((cs) => (
              <option key={cs.id} value={cs.id}>
                Class {cs.classLevel}–{cs.section} {cs.stream !== 'General' ? `(${cs.stream})` : ''}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {!selectedExam || !selectedCs ? (
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="No Assigned Classes for This Examination"
          description="Try choosing a different examination above, or switch roles from the top-right user menu."
        />
      ) : entryMode === 'subject' ? (
        <>
          {/* Step 2: Visual Subject Status Cards — super easy to understand! */}
          <div>
            <p className="mb-2 text-[12px] font-semibold text-[#4A5068]">3. Choose Subject Sheet</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {availableSubjects.map((sub) => {
                const ms = state.markSheets.find((m) => m.id === `${selectedExam.id}__${selectedCs.id}__${sub.id}`);
                const active = selectedSub?.id === sub.id;
                const status = ms?.status || 'Draft';
                return (
                  <button
                    key={sub.id}
                    onClick={() => setSubId(sub.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-[#2E86E5] bg-[#EBF5FE] ring-1 ring-[#2E86E5]/20'
                        : 'border-[#E6E4DF] bg-white hover:border-[#CFD3E6]'
                    }`}
                  >
                    <p className={`truncate text-[13px] font-bold ${active ? 'text-[#2E86E5]' : 'text-[#1A120F]'}`}>{sub.name}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-mono text-[#838AA2]">{sub.code}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          status === 'Locked' || status === 'Approved'
                            ? 'bg-[#EBF8F5] text-[#15846F]'
                            : status === 'Submitted' || status === 'Under Review'
                              ? 'bg-[#EBF5FE] text-[#2E86E5]'
                              : status === 'Correction Requested'
                                ? 'bg-[#FDF0F2] text-[#C4314B]'
                                : 'bg-[#FEF6E8] text-[#B4690E]'
                        }`}
                      >
                        {status === 'Correction Requested' ? 'Fix' : status === 'Under Review' ? 'Review' : status}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedSub && (
            <>
              {sheetMeta?.status === 'Correction Requested' && (
                <div className="flex items-center gap-2.5 rounded-xl border border-[#F5C6CE] bg-[#FDF0F2] px-4 py-3 text-[13px] text-[#B02A42]">
                  <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
                  <span>
                    <strong>Correction Requested:</strong> {sheetMeta.reviewComment || 'Please re-check marks and re-submit.'}
                  </span>
                </div>
              )}

              {validationError && (
                <div className="flex items-center gap-2 rounded-xl border border-[#F5C6CE] bg-[#FDF0F2] px-4 py-2.5 text-[12.5px] font-semibold text-[#B02A42]">
                  <AlertTriangle className="h-4 w-4" /> {validationError}
                </div>
              )}

              {/* Subject-wise Performance Summary Strip (Old SOW Sec 2.3) */}
              {(() => {
                const validTotals = studentsInSection
                  .map((s) => calculateComponentTotal(draft[s.id], components))
                  .filter((c) => !c.isIncomplete && c.maxMarks > 0)
                  .map((c) => (c.obtained / c.maxMarks) * 100);
                const avg = validTotals.length ? round2(validTotals.reduce((a, b) => a + b, 0) / validTotals.length) : 0;
                const hi = validTotals.length ? round2(Math.max(...validTotals)) : 0;
                const lo = validTotals.length ? round2(Math.min(...validTotals)) : 0;
                const passed = validTotals.filter((v) => v >= state.gradingConfig.minPassPercentage).length;
                return (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-[#ECEAE5] bg-white px-4 py-2.5">
                      <p className="text-[11px] font-medium text-[#6B6460]">Subject Average</p>
                      <p className="text-[18px] font-bold text-[#1A120F]">{validTotals.length ? `${avg}%` : '—'}</p>
                    </div>
                    <div className="rounded-2xl border border-[#ECEAE5] bg-white px-4 py-2.5">
                      <p className="text-[11px] font-medium text-[#6B6460]">Highest Score</p>
                      <p className="text-[18px] font-bold text-[#1C64B8]">{validTotals.length ? `${hi}%` : '—'}</p>
                    </div>
                    <div className="rounded-2xl border border-[#ECEAE5] bg-white px-4 py-2.5">
                      <p className="text-[11px] font-medium text-[#6B6460]">Lowest Score</p>
                      <p className="text-[18px] font-bold text-[#A8620B]">{validTotals.length ? `${lo}%` : '—'}</p>
                    </div>
                    <div className="rounded-2xl border border-[#ECEAE5] bg-white px-4 py-2.5">
                      <p className="text-[11px] font-medium text-[#6B6460]">Passed / Entered</p>
                      <p className="text-[18px] font-bold text-[#1A120F]">{passed} / {validTotals.length}</p>
                    </div>
                  </div>
                );
              })()}

              <Card className="overflow-hidden">
                {/* Clean Sheet Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAE5] bg-[#F8F7F5] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-[15px] font-bold text-[#1A120F]">
                      Class {selectedCs.classLevel}-{selectedCs.section} · {selectedSub.name}
                    </h3>
                    {sheetMeta && <Badge className={getWorkflowBadgeStyle(sheetMeta.status)}>{sheetMeta.status}</Badge>}
                    {isLocked && (
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6B6460]">
                        <Lock className="h-3.5 w-3.5" /> Read-only
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={handleExportTemplate}>
                      <Download className="h-3.5 w-3.5" /> Excel Template
                    </Button>
                    <input ref={uploadRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImportExcel} className="hidden" />
                    <Button variant="secondary" size="sm" disabled={isLocked} onClick={() => uploadRef.current?.click()}>
                      <Upload className="h-3.5 w-3.5" /> Upload Excel
                    </Button>
                    {!isLocked && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[#C4314B] hover:bg-[#FDF0F2]"
                        onClick={() => clearMarkSheet(selectedExam.id, selectedCs.id, selectedSub.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Clear Sheet
                      </Button>
                    )}
                  </div>
                </div>

                {/* Spacious, Readable Grid */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-[13.5px]">
                    <thead>
                      <tr className="border-b border-[#ECEAE5] bg-white text-[12px] font-semibold text-[#6B6460]">
                        <th className="w-24 px-5 py-3">Roll No</th>
                        <th className="px-3 py-3">Student Name</th>
                        {components.map((c) => (
                          <th key={c.id} className="px-3 py-3 text-center">
                            <span className="block text-[#1A120F]">{c.label}</span>
                            <span className="text-[11px] font-normal text-[#8B92A9]">Max {c.maxMarks}</span>
                          </th>
                        ))}
                        <th className="px-4 py-3 text-center">Total</th>
                        <th className="px-5 py-3 text-right">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEAE5]">
                      {studentsInSection.map((stu) => {
                        const rowVals = draft[stu.id] || {};
                        const calc = calculateComponentTotal(rowVals, components);
                        const pct = calc.maxMarks > 0 ? round2((calc.obtained / calc.maxMarks) * 100) : 0;
                        const grade = calc.isIncomplete
                          ? '—'
                          : getGradeForPercentage(pct, selectedCs.classGroup, state.gradingConfig, selectedCs.classGroup === 'XI-XII');
                        return (
                          <tr key={stu.id} className={calc.isIncomplete ? 'bg-[#FFFDF5]' : 'hover:bg-[#F8F7F5]'}>
                            <td className="px-5 py-3 font-mono text-[12.5px] font-bold text-[#2E86E5]">{stu.rollNo}</td>
                            <td className="px-3 py-3">
                              <p className="font-semibold text-[#1A120F]">{stu.name}</p>
                              <p className="text-[11px] text-[#838AA2]">{stu.admissionNo}</p>
                            </td>
                            {components.map((c) => {
                              const v = rowVals[c.key as keyof MarkComponentValues];
                              const isInvalid = typeof v === 'number' && (v < 0 || v > c.maxMarks);
                              return (
                                <td key={c.id} className="px-3 py-3 text-center">
                                  <div className="inline-flex flex-col items-center gap-1">
                                    <input
                                      type="text"
                                      disabled={isLocked}
                                      value={v === null || v === undefined ? '' : String(v)}
                                      onChange={(e) => updateCell(stu.id, c.key as keyof MarkComponentValues, e.target.value, c.maxMarks)}
                                      placeholder="—"
                                      className={`w-20 rounded-lg border px-2 py-1.5 text-center text-[13.5px] font-bold outline-none transition ${
                                        isInvalid
                                          ? 'border-[#C4314B] bg-[#FDF0F2] text-[#C4314B]'
                                          : v === 'AB'
                                            ? 'border-[#E9C17B] bg-[#FEF6E8] text-[#B4690E]'
                                            : v === 'EX'
                                              ? 'border-[#C9CFE0] bg-[#F2F4F8] text-[#4A5068]'
                                              : 'border-[#DCE0EC] bg-white focus:border-[#2E86E5] focus:ring-2 focus:ring-[#2E86E5]/15'
                                      } disabled:bg-[#F3F4F8] disabled:text-[#7B8299]`}
                                    />
                                    {!isLocked && (
                                      <div className="flex gap-1 text-[10px] font-semibold">
                                        <button
                                          type="button"
                                          onClick={() => setSpecialMark(stu.id, c.key as keyof MarkComponentValues, 'AB')}
                                          className={`rounded px-1.5 py-0.5 ${v === 'AB' ? 'bg-[#B4690E] text-white' : 'bg-[#F2F4F8] text-[#6B6460] hover:bg-[#FEF6E8]'}`}
                                        >
                                          AB
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setSpecialMark(stu.id, c.key as keyof MarkComponentValues, 'EX')}
                                          className={`rounded px-1.5 py-0.5 ${v === 'EX' ? 'bg-[#4A5068] text-white' : 'bg-[#F2F4F8] text-[#6B6460] hover:bg-[#E4E7F0]'}`}
                                        >
                                          EX
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                            <td className="px-4 py-3 text-center font-bold text-[#1A120F]">
                              {calc.isIncomplete ? <span className="text-[#B4690E]">Missing</span> : `${calc.obtained} / ${calc.maxMarks}`}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <Badge className={`border ${calc.isIncomplete ? 'border-[#E6E4DF] bg-[#F3F4F8] text-[#838AA2]' : getGradeBadgeStyle(grade)}`}>
                                {grade}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Clear Bottom Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAE5] bg-[#F8F7F5] px-5 py-3.5">
                  <div className="flex items-center gap-2 text-[13px] font-medium">
                    {incompleteCount > 0 ? (
                      <span className="flex items-center gap-1.5 text-[#B4690E]">
                        <AlertTriangle className="h-4 w-4" />
                        <strong>{incompleteCount}</strong> student(s) missing marks
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[#15846F]">
                        <CheckCircle2 className="h-4 w-4" />
                        All {studentsInSection.length} students complete
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" disabled={isLocked || hasAnyInvalid} onClick={() => handleSaveSubjectSheet(false)}>
                      <Save className="h-4 w-4" /> Save Draft
                    </Button>
                    <Button disabled={isLocked || hasAnyInvalid} onClick={() => handleSaveSubjectSheet(true)}>
                      <Send className="h-4 w-4" /> Submit to Exam In-charge
                    </Button>
                  </div>
                </div>
              </Card>
            </>
          )}
        </>
      ) : (
        /* Student-wise Marks Entry (Explicit SOW Section 9 feature!) */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="p-3 lg:col-span-4">
            <p className="px-2 pb-2 text-[12px] font-semibold text-[#6B6460]">Select Student</p>
            <div className="max-h-[520px] space-y-1 overflow-y-auto">
              {studentsInSection.map((stu) => {
                const active = selectedStudent?.id === stu.id;
                return (
                  <button
                    key={stu.id}
                    onClick={() => setSelectedStudentId(stu.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active ? 'bg-[#EBF5FE] text-[#2E86E5]' : 'hover:bg-[#F6F7FB]'
                    }`}
                  >
                    <span className="font-mono text-[12px] font-bold">{stu.rollNo}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{stu.name}</p>
                      <p className="text-[11px] text-[#838AA2]">{stu.admissionNo}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-5 lg:col-span-8">
            {selectedStudent && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAE5] pb-3.5">
                  <div className="flex items-center gap-3">
                    <img src={selectedStudent.photoDataUrl} alt={selectedStudent.name} className="h-11 w-11 rounded-full" />
                    <div>
                      <h3 className="text-[16px] font-bold text-[#1A120F]">{selectedStudent.name}</h3>
                      <p className="text-[12px] text-[#6B6460]">
                        Roll {selectedStudent.rollNo} · {selectedStudent.admissionNo} · {selectedExam.shortName}
                      </p>
                    </div>
                  </div>
                  <Button onClick={handleSaveStudentWise}>
                    <Save className="h-4 w-4" /> Save All Subjects
                  </Button>
                </div>

                <div className="space-y-3">
                  {availableSubjects
                    .filter((sub) => selectedStudent.subjectIds.includes(sub.id))
                    .map((sub) => {
                    const comps = getExamComponentsForSubject(selectedExam, sub);
                    const ms = state.markSheets.find((m) => m.id === `${selectedExam.id}__${selectedCs.id}__${sub.id}`);
                    const subLocked = ms?.status === 'Locked' || ms?.status === 'Approved';
                    const vals = studentWiseDraft[sub.id] || {};
                    return (
                      <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECEEF5] bg-[#F8F7F5] p-3.5">
                        <div>
                          <p className="text-[13.5px] font-bold text-[#1A120F]">{sub.name}</p>
                          <p className="text-[11.5px] text-[#6B6460]">Code {sub.code} {subLocked ? '· Locked' : ''}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {comps.map((c) => (
                            <div key={c.id} className="text-center">
                              <label className="mb-1 block text-[10.5px] font-semibold text-[#6B6460]">
                                {c.label} ({c.maxMarks})
                              </label>
                              <input
                                type="text"
                                disabled={subLocked}
                                value={vals[c.key as keyof MarkComponentValues] ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value.trim().toUpperCase();
                                  const parsed = raw === '' ? null : raw === 'AB' || raw === 'EX' ? raw : Number(raw);
                                  if (typeof parsed === 'number' && (Number.isNaN(parsed) || parsed > c.maxMarks)) return;
                                  setStudentWiseDraft((prev) => ({
                                    ...prev,
                                    [sub.id]: { ...prev[sub.id], [c.key]: parsed },
                                  }));
                                }}
                                className="w-20 rounded-lg border border-[#DCE0EC] bg-white px-2 py-1.5 text-center font-bold outline-none focus:border-[#2E86E5] disabled:bg-[#EFF1F6]"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
