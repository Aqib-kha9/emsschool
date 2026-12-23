import React, { useEffect, useMemo, useState } from 'react';
import { Save, Sparkles, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { CoScholasticEntry } from '../../types/ems';
import { exportRowsToExcel } from '../../utils/exportUtils';
import { Badge, Button, Card, PageHeader, selectCls } from '../ui/Common';

const GRADES_AE = ['A', 'B', 'C', 'D', 'E'];
const GRADES_IA = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2', 'E'];
const GRADES_DISC = ['A', 'B', 'C'];

export const CoScholasticPage: React.FC = () => {
  const { state, activeSession, canAccessClassSection, saveCoScholasticEntries, deleteCoScholasticEntry, notify } = useEMS();
  const availableSections = useMemo(
    () => state.classSections.filter((c) => c.sessionId === activeSession.id && canAccessClassSection(c.id)),
    [state.classSections, activeSession.id, canAccessClassSection]
  );

  const [csId, setCsId] = useState(availableSections[0]?.id || '');
  const [term, setTerm] = useState<'Term I' | 'Term II'>('Term I');
  const selectedCs = availableSections.find((c) => c.id === csId) || availableSections[0];
  const isSenior = selectedCs?.classGroup === 'XI-XII';

  const students = useMemo(
    () => (selectedCs ? state.students.filter((s) => s.classSectionId === selectedCs.id) : []),
    [state.students, selectedCs]
  );

  const [rows, setRows] = useState<Record<string, CoScholasticEntry>>({});

  useEffect(() => {
    if (!selectedCs) return;
    const next: Record<string, CoScholasticEntry> = {};
    students.forEach((stu) => {
      const id = `${activeSession.id}__${term}__${stu.id}`;
      const existing = state.coScholastic.find((c) => c.id === id);
      next[stu.id] = existing
        ? { ...existing }
        : {
            id,
            sessionId: activeSession.id,
            term,
            classSectionId: selectedCs.id,
            studentId: stu.id,
            artEducation: 'A',
            healthPE: isSenior ? 'A1' : 'A',
            workExperienceSEWA: isSenior ? 'A2' : 'A',
            generalStudies: isSenior ? 'A2' : '—',
            gamesFitness: 'A',
            discipline: 'A',
            participationNote: '',
            teacherRemark: 'Consistent effort and active participation in school activities.',
            updatedBy: 'Teacher',
            updatedAt: new Date().toISOString(),
          };
    });
    setRows(next);
  }, [selectedCs, students, term, activeSession.id, state.coScholastic, isSenior]);

  const updateField = (stuId: string, field: keyof CoScholasticEntry, value: string) => {
    setRows((prev) => ({
      ...prev,
      [stuId]: { ...prev[stuId], [field]: value, updatedAt: new Date().toISOString() },
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Co-Scholastic & Internal Assessment"
        subtitle="Record Art Education, Health & PE, Work Experience / SEWA, General Studies (XI–XII), Discipline & Remarks"
        badge={selectedCs ? <Badge className="bg-[#E8F8F4] text-[#15846F]">{isSenior ? 'XI–XII Scale (A1–E)' : 'IX–X / VI–VIII Scale (A–E)'}</Badge> : undefined}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const exportRows = students.map((st) => {
                  const r = rows[st.id];
                  return {
                    RollNo: st.rollNo,
                    Name: st.name,
                    GeneralStudies: r?.generalStudies || '—',
                    ArtEducation: r?.artEducation || '—',
                    HealthPE: r?.healthPE || '—',
                    WorkExp_SEWA: r?.workExperienceSEWA || '—',
                    GamesFitness: r?.gamesFitness || '—',
                    Discipline: r?.discipline || '—',
                    Observations: r?.participationNote || '',
                    Remarks: r?.teacherRemark || '',
                  };
                });
                exportRowsToExcel(`CoScholastic_${selectedCs?.classLevel}${selectedCs?.section}_${term}.xlsx`, 'CoScholastic', exportRows);
                notify('Co-scholastic grades exported to Excel.');
              }}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
            </Button>
            <Button size="sm" onClick={() => saveCoScholasticEntries(Object.values(rows))}>
              <Save className="h-4 w-4" /> Save All Grades
            </Button>
          </div>
        }
      />

      <Card className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#736C68]">Class &amp; Section</label>
          <select value={selectedCs?.id || ''} onChange={(e) => setCsId(e.target.value)} className={selectCls}>
            {availableSections.map((cs) => (
              <option key={cs.id} value={cs.id}>
                Class {cs.classLevel}–{cs.section} ({cs.classGroup})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#736C68]">Term</label>
          <select value={term} onChange={(e) => setTerm(e.target.value as 'Term I' | 'Term II')} className={selectCls}>
            <option value="Term I">Term I</option>
            <option value="Term II">Term II</option>
          </select>
        </div>
        <div className="flex items-end">
          <div className="flex w-full items-center gap-2 rounded-xl bg-[#F4F9FE] px-3 py-2 text-[12px] text-[#1A120F]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              {isSenior
                ? 'Discipline: A–C · GS, HPE & SEWA: A1–E'
                : 'Art, HPE, Work Exp & Games: A–E · Discipline: A–C'}
            </span>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-[#ECEAE5] bg-[#F8F7F5] text-[11.5px] font-semibold text-[#736C68]">
                <th className="px-4 py-3">Roll / Student</th>
                {isSenior ? (
                  <>
                    <th className="px-2 py-3 text-center">General Studies</th>
                    <th className="px-2 py-3 text-center">Health &amp; PE</th>
                    <th className="px-2 py-3 text-center">SEWA</th>
                  </>
                ) : (
                  <>
                    <th className="px-2 py-3 text-center">Art Education</th>
                    <th className="px-2 py-3 text-center">Health &amp; PE</th>
                    <th className="px-2 py-3 text-center">Work Exp</th>
                    <th className="px-2 py-3 text-center">Games &amp; Fitness</th>
                  </>
                )}
                <th className="px-2 py-3 text-center">Discipline (A–C)</th>
                <th className="px-3 py-3">Participation &amp; Observations</th>
                <th className="px-4 py-3">Teacher Remarks (Report Card)</th>
                <th className="px-3 py-3 text-right">Reset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE8] text-[13px]">
              {students.map((stu) => {
                const entry = rows[stu.id];
                if (!entry) return null;
                const gradeOpts = isSenior ? GRADES_IA : GRADES_AE;
                return (
                  <tr key={stu.id} className="transition hover:bg-[#F4F9FE]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#1A120F]">{stu.name}</p>
                      <p className="text-[11px] font-mono text-[#2E86E5]">Roll {stu.rollNo}</p>
                    </td>
                    {isSenior ? (
                      <>
                        <td className="px-2 py-3 text-center">
                          <select value={entry.generalStudies} onChange={(e) => updateField(stu.id, 'generalStudies', e.target.value)} className="rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 font-bold">
                            {GRADES_IA.map((g) => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-3 text-center">
                          <select value={entry.healthPE} onChange={(e) => updateField(stu.id, 'healthPE', e.target.value)} className="rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 font-bold">
                            {GRADES_IA.map((g) => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-3 text-center">
                          <select value={entry.workExperienceSEWA} onChange={(e) => updateField(stu.id, 'workExperienceSEWA', e.target.value)} className="rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 font-bold">
                            {GRADES_IA.map((g) => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-2 py-3 text-center">
                          <select value={entry.artEducation} onChange={(e) => updateField(stu.id, 'artEducation', e.target.value)} className="rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 font-bold">
                            {gradeOpts.map((g) => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-3 text-center">
                          <select value={entry.healthPE} onChange={(e) => updateField(stu.id, 'healthPE', e.target.value)} className="rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 font-bold">
                            {gradeOpts.map((g) => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-3 text-center">
                          <select value={entry.workExperienceSEWA} onChange={(e) => updateField(stu.id, 'workExperienceSEWA', e.target.value)} className="rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 font-bold">
                            {gradeOpts.map((g) => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-3 text-center">
                          <select value={entry.gamesFitness} onChange={(e) => updateField(stu.id, 'gamesFitness', e.target.value)} className="rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 font-bold">
                            {gradeOpts.map((g) => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </td>
                      </>
                    )}
                    <td className="px-2 py-3 text-center">
                      <select value={entry.discipline} onChange={(e) => updateField(stu.id, 'discipline', e.target.value)} className="rounded-lg border border-[#CBE4FC] bg-[#F2F8FE] px-2.5 py-1.5 font-bold text-[#1A120F]">
                        {GRADES_DISC.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        value={entry.participationNote}
                        onChange={(e) => updateField(stu.id, 'participationNote', e.target.value)}
                        placeholder="Observed participation / activity..."
                        className="w-full min-w-[160px] rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1.5 text-[12px] outline-none focus:border-[#2E86E5]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        value={entry.teacherRemark}
                        onChange={(e) => updateField(stu.id, 'teacherRemark', e.target.value)}
                        className="w-full rounded-lg border border-[#E2DFDA] bg-[#FFFFFF] px-3 py-1.5 text-[12px] outline-none focus:border-[#2E86E5] focus:bg-white"
                      />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        onClick={() => deleteCoScholasticEntry(entry.id)}
                        title="Reset row"
                        className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#FDF0F2] hover:text-[#C4314B]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
