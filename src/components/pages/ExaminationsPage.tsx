import React, { useMemo, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  FileText,
  ArrowRight,
  Lock,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import { DEFAULT_PATTERN_100, DEFAULT_PATTERN_40, DEFAULT_PATTERN_80 } from '../../data/seedData';
import type {
  ClassGroup,
  ClassLevel,
  ExamCategory,
  ExamLifecycleStatus,
  Examination,
  PatternComponent,
} from '../../types/ems';
import {
  CLASS_GROUP_LEVELS,
  EXAM_CATEGORY_LABELS,
  formatDate,
  getWorkflowBadgeStyle,
  isPreBoardCategory,
  uid,
} from '../../utils/helpers';
import { Badge, Button, Card, ConfirmModal, Field, Modal, TabPills, inputCls, selectCls } from '../ui/Common';

const LIFECYCLE_STEPS: ExamLifecycleStatus[] = ['Draft', 'Scheduled', 'Marks Entry Open', 'Under Review', 'Approved', 'Locked'];

export const ExaminationsPage: React.FC = () => {
  const { state, activeSession, currentRole, saveExamination, deleteExamination, updateExaminationStatus, setActiveRoute, setMarksFocus, notify } = useEMS();
  const [groupTab, setGroupTab] = useState<'ALL' | ClassGroup>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [patternModal, setPatternModal] = useState<Examination | null>(null);
  const [editing, setEditing] = useState<Examination | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Examination | null>(null);

  const [form, setForm] = useState({
    name: '',
    shortName: '',
    category: 'HALF_YEARLY' as ExamCategory,
    term: 'Term I' as Examination['term'],
    classGroup: 'VI-VIII' as ClassGroup,
    applicableClassLevels: ['VI', 'VII', 'VIII'] as ClassLevel[],
    startDate: '2027-01-18',
    endDate: '2027-01-29',
    maxMarksDefault: 100,
    weightageInTermPct: 40,
    status: 'Scheduled' as ExamLifecycleStatus,
    patternTemplate: '100-mark Term Examination' as Examination['patternTemplate'],
    description: '',
  });
  const [patternDraft, setPatternDraft] = useState<PatternComponent[]>([]);

  const canEdit = currentRole === 'super_admin' || currentRole === 'exam_incharge';
  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === activeSession.id && (groupTab === 'ALL' || e.classGroup === groupTab)),
    [state.examinations, activeSession.id, groupTab]
  );

  const preBoardAllowedInForm =
    form.applicableClassLevels.length > 0 && form.applicableClassLevels.every((cl) => cl === 'X' || cl === 'XII');

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      shortName: '',
      category: 'UT_2',
      term: 'Term I',
      classGroup: 'IX-X',
      applicableClassLevels: ['IX', 'X'],
      startDate: '2027-01-12',
      endDate: '2027-01-18',
      maxMarksDefault: 40,
      weightageInTermPct: 20,
      status: 'Scheduled',
      patternTemplate: '40-mark Periodic Test',
      description: '',
    });
    setModalOpen(true);
  };

  const openEdit = (ex: Examination) => {
    setEditing(ex);
    setForm({
      name: ex.name,
      shortName: ex.shortName,
      category: ex.category,
      term: ex.term,
      classGroup: ex.classGroup,
      applicableClassLevels: ex.applicableClassLevels,
      startDate: ex.startDate,
      endDate: ex.endDate,
      maxMarksDefault: ex.maxMarksDefault,
      weightageInTermPct: ex.weightageInTermPct,
      status: ex.status,
      patternTemplate: ex.patternTemplate,
      description: ex.description,
    });
    setModalOpen(true);
  };

  const toggleClassLevel = (cl: ClassLevel) => {
    const exists = form.applicableClassLevels.includes(cl);
    const next = exists ? form.applicableClassLevels.filter((x) => x !== cl) : [...form.applicableClassLevels, cl];
    const allowPB = next.length > 0 && next.every((x) => x === 'X' || x === 'XII');
    setForm((f) => ({
      ...f,
      applicableClassLevels: next,
      category: !allowPB && isPreBoardCategory(f.category) ? 'HALF_YEARLY' : f.category,
      term: !allowPB && f.term === 'Pre-Board' ? 'Term I' : f.term,
    }));
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.applicableClassLevels.length === 0) {
      notify('Select at least one applicable class.', 'error');
      return;
    }
    if (isPreBoardCategory(form.category) && !preBoardAllowedInForm) {
      notify('Pre-Board exams are strictly permitted only for Class X and XII (SOW Section 7).', 'error');
      return;
    }
    const matchingCsIds = state.classSections
      .filter((c) => c.sessionId === activeSession.id && form.applicableClassLevels.includes(c.classLevel))
      .map((c) => c.id);
    const matchingSubIds = state.subjects
      .filter((s) => s.applicableClasses.some((cl) => form.applicableClassLevels.includes(cl)))
      .map((s) => s.id);
    const pattern =
      form.patternTemplate === '40-mark Periodic Test'
        ? DEFAULT_PATTERN_40
        : form.patternTemplate === '80-mark Board Structure'
          ? DEFAULT_PATTERN_80
          : DEFAULT_PATTERN_100;

    saveExamination({
      id: editing?.id,
      sessionId: activeSession.id,
      name: form.name.trim(),
      shortName: form.shortName.trim() || form.name.trim().slice(0, 14),
      category: form.category,
      term: form.term,
      classGroup: form.classGroup,
      applicableClassLevels: form.applicableClassLevels,
      classSectionIds: matchingCsIds,
      subjectIds: matchingSubIds,
      startDate: form.startDate,
      endDate: form.endDate,
      maxMarksDefault: Number(form.maxMarksDefault),
      theoryMaxDefault: Number(form.maxMarksDefault) === 40 ? 40 : 80,
      practicalMaxDefault: Number(form.maxMarksDefault) === 40 ? 0 : 20,
      internalMaxDefault: Number(form.maxMarksDefault) === 40 ? 0 : 20,
      weightageInTermPct: Number(form.weightageInTermPct),
      components: editing?.components || [{ id: 'c1', key: 'theory', label: 'Written Exam', maxMarks: Number(form.maxMarksDefault), weightageMarks: Number(form.weightageInTermPct) }],
      pattern: editing?.pattern || pattern,
      patternTemplate: form.patternTemplate,
      status: form.status,
      description: form.description.trim(),
    });
    setModalOpen(false);
  };

  const openPattern = (ex: Examination) => {
    setPatternModal(ex);
    setPatternDraft(ex.pattern.map((p) => ({ ...p })));
  };

  const patternTotalMarks = patternDraft.reduce((s, p) => s + Number(p.maxMarks || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[20px] font-bold text-[#1A120F]">Examinations</h2>
          <p className="text-[13px] text-[#6B6460]">
            Manage Term I, Term II, Annual &amp; Pre-Board schedules with separate rules for Classes VI–VIII, IX–X &amp; XI–XII.
          </p>
        </div>
        {canEdit && (
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Create Exam
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabPills
          active={groupTab}
          onChange={(id) => setGroupTab(id as 'ALL' | ClassGroup)}
          tabs={[
            { id: 'ALL', label: 'All Exams', count: state.examinations.filter((e) => e.sessionId === activeSession.id).length },
            { id: 'VI-VIII', label: 'Classes VI–VIII' },
            { id: 'IX-X', label: 'Classes IX–X' },
            { id: 'XI-XII', label: 'Classes XI–XII' },
          ]}
        />
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FEF6E8] px-3 py-1.5 text-[12px] font-medium text-[#9B5A0A]">
          <ShieldAlert className="h-3.5 w-3.5" /> Pre-Board enabled only for Class X &amp; XII
        </span>
      </div>

      {/* Clean, Crisp Examination Table (no noisy multi-row pill walls!) */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#ECEAE5] bg-[#F8F7F5] text-[12px] font-semibold text-[#6B6460]">
                <th className="px-5 py-3">Examination</th>
                <th className="px-3 py-3">Classes</th>
                <th className="px-3 py-3">Schedule</th>
                <th className="px-3 py-3">Max / Wt</th>
                <th className="px-3 py-3">Progress</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE5]">
              {sessionExams.map((ex) => {
                const curIdx = LIFECYCLE_STEPS.indexOf(ex.status);
                const nextStatus = curIdx < LIFECYCLE_STEPS.length - 1 ? LIFECYCLE_STEPS[curIdx + 1] : null;
                const sheetCount = state.markSheets.filter((m) => m.examId === ex.id).length;
                const approvedCount = state.markSheets.filter((m) => m.examId === ex.id && (m.status === 'Approved' || m.status === 'Locked')).length;
                return (
                  <tr key={ex.id} className="transition hover:bg-[#F8F7F5]">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#1A120F]">{ex.name}</p>
                      <p className="text-[11.5px] text-[#6B6460]">{ex.term} · {ex.patternTemplate}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="font-semibold text-[#1A120F]">{ex.applicableClassLevels.join(', ')}</span>
                      <span className="ml-1.5 text-[11.5px] text-[#838AA2]">({ex.classGroup})</span>
                    </td>
                    <td className="px-3 py-3.5 text-[12.5px] text-[#4A5068]">
                      {formatDate(ex.startDate)} – {formatDate(ex.endDate)}
                    </td>
                    <td className="px-3 py-3.5 text-[12.5px]">
                      <span className="font-semibold text-[#1A120F]">{ex.maxMarksDefault}</span>
                      <span className="text-[#838AA2]"> / {ex.weightageInTermPct}%</span>
                    </td>
                    <td className="px-3 py-3.5 text-[12.5px] font-medium text-[#4A5068]">
                      {sheetCount ? `${approvedCount}/${sheetCount} approved` : 'Not started'}
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge className={getWorkflowBadgeStyle(ex.status)}>
                        {ex.status === 'Locked' && <Lock className="h-3 w-3" />}
                        {ex.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="ghost" size="sm" onClick={() => openPattern(ex)} title="Assessment Pattern">
                          <FileText className="h-3.5 w-3.5" /> Pattern
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setMarksFocus({ examId: ex.id, classSectionId: ex.classSectionIds[0] });
                            setActiveRoute('marks');
                          }}
                        >
                          Marks
                        </Button>
                        {canEdit && nextStatus && (
                          <Button size="sm" onClick={() => updateExaminationStatus(ex.id, nextStatus)}>
                            <ArrowRight className="h-3.5 w-3.5" /> {nextStatus === 'Marks Entry Open' ? 'Open Marks' : nextStatus}
                          </Button>
                        )}
                        {canEdit && ex.status !== 'Locked' && (
                          <>
                            <button onClick={() => openEdit(ex)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#2E86E5]">
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button onClick={() => setDeleteTarget(ex)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#FDF0F2] hover:text-[#C4314B]">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Examination' : 'Create Examination'}
        subtitle="Pre-Board I & II are unlocked strictly when only Class X or Class XII is selected"
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="exam-form">Save Examination</Button>
          </>
        }
      >
        <form id="exam-form" onSubmit={handleSaveExam} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Examination Name" required>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Pre-Board II (Class X)" required className={inputCls} />
          </Field>
          <Field label="Short Name" required>
            <input value={form.shortName} onChange={(e) => setForm((f) => ({ ...f, shortName: e.target.value }))} placeholder="e.g., PB-II" required className={inputCls} />
          </Field>
          <Field label="Class Group" required>
            <select
              value={form.classGroup}
              onChange={(e) => {
                const grp = e.target.value as ClassGroup;
                setForm((f) => ({
                  ...f,
                  classGroup: grp,
                  applicableClassLevels: CLASS_GROUP_LEVELS[grp],
                  category: isPreBoardCategory(f.category) ? 'HALF_YEARLY' : f.category,
                }));
              }}
              className={selectCls}
            >
              <option value="VI-VIII">Classes VI–VIII</option>
              <option value="IX-X">Classes IX–X</option>
              <option value="XI-XII">Classes XI–XII</option>
            </select>
          </Field>
          <Field label="Applicable Classes" required>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {CLASS_GROUP_LEVELS[form.classGroup].map((cl) => {
                const active = form.applicableClassLevels.includes(cl);
                return (
                  <button
                    type="button"
                    key={cl}
                    onClick={() => toggleClassLevel(cl)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      active ? 'border-[#2E86E5] bg-[#EBF5FE] text-[#2E86E5]' : 'border-[#DCE0EC] bg-white text-[#6B6460]'
                    }`}
                  >
                    Class {cl}
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label="Exam Category" required hint={!preBoardAllowedInForm ? 'Select only Class X or XII to enable Pre-Board.' : 'Pre-Board unlocked.'}>
            <select
              value={form.category}
              onChange={(e) => {
                const cat = e.target.value as ExamCategory;
                setForm((f) => ({ ...f, category: cat, term: isPreBoardCategory(cat) ? 'Pre-Board' : f.term }));
              }}
              className={selectCls}
            >
              {Object.entries(EXAM_CATEGORY_LABELS).map(([k, label]) => {
                const pb = isPreBoardCategory(k as ExamCategory);
                return (
                  <option key={k} value={k} disabled={pb && !preBoardAllowedInForm}>
                    {label} {pb && !preBoardAllowedInForm ? '(X & XII Only)' : ''}
                  </option>
                );
              })}
            </select>
          </Field>
          <Field label="Term">
            <select value={form.term} onChange={(e) => setForm((f) => ({ ...f, term: e.target.value as Examination['term'] }))} className={selectCls}>
              <option value="Term I">Term I</option>
              <option value="Term II">Term II</option>
              <option value="Annual">Annual</option>
              <option value="Pre-Board" disabled={!preBoardAllowedInForm}>Pre-Board</option>
            </select>
          </Field>
          <Field label="Start Date" required>
            <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} required className={inputCls} />
          </Field>
          <Field label="End Date" required>
            <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} required className={inputCls} />
          </Field>
          <Field label="Max Marks">
            <input type="number" min={10} max={100} value={form.maxMarksDefault} onChange={(e) => setForm((f) => ({ ...f, maxMarksDefault: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <Field label="Weightage (%)">
            <input type="number" min={5} max={100} value={form.weightageInTermPct} onChange={(e) => setForm((f) => ({ ...f, weightageInTermPct: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <Field label="Lifecycle Status">
            <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ExamLifecycleStatus }))} className={selectCls}>
              {LIFECYCLE_STEPS.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </Field>
          <Field label="Pattern Template">
            <select value={form.patternTemplate} onChange={(e) => setForm((f) => ({ ...f, patternTemplate: e.target.value as Examination['patternTemplate'] }))} className={selectCls}>
              <option value="40-mark Periodic Test">40-mark Periodic Test</option>
              <option value="100-mark Term Examination">100-mark Term Examination</option>
              <option value="80-mark Board Structure">80-mark Board Structure</option>
              <option value="70-mark Science Structure">70-mark Science Structure</option>
              <option value="60-mark Skill Structure">60-mark Skill Structure</option>
              <option value="50-mark Skill Structure">50-mark Skill Structure</option>
            </select>
          </Field>
          <Field label="Description / Assessment Notes" className="sm:col-span-2">
            <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Notes on syllabus, rules or special instructions..." className={inputCls} />
          </Field>
        </form>
      </Modal>

      {/* Assessment Pattern Modal */}
      <Modal
        open={Boolean(patternModal)}
        onClose={() => setPatternModal(null)}
        title={patternModal ? `Assessment Pattern — ${patternModal.shortName}` : ''}
        subtitle="Configure CBQ, Assertion–Reasoning, Short & Long Answer mark distribution (SOW Section 8)"
        size="xl"
        footer={
          <>
            <span className="mr-auto text-xs font-semibold text-[#4A5068]">
              Total: <strong>{patternTotalMarks} / {patternModal?.maxMarksDefault}</strong> marks
            </span>
            <Button variant="secondary" onClick={() => setPatternModal(null)}>Close</Button>
            {canEdit && (
              <Button onClick={() => { if (patternModal) saveExamination({ ...patternModal, pattern: patternDraft }); setPatternModal(null); }}>
                <CheckCircle2 className="h-4 w-4" /> Save Pattern
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPatternDraft(DEFAULT_PATTERN_40.map((p) => ({ ...p, id: uid('p') })))}>40-Mark PT</Button>
            <Button variant="secondary" size="sm" onClick={() => setPatternDraft(DEFAULT_PATTERN_100.map((p) => ({ ...p, id: uid('p') })))}>100-Mark Term</Button>
            <Button variant="secondary" size="sm" onClick={() => setPatternDraft(DEFAULT_PATTERN_80.map((p) => ({ ...p, id: uid('p') })))}>80-Mark Board</Button>
            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setPatternDraft((prev) => [
                    ...prev,
                    { id: uid('p'), type: 'Short Answer', questionCount: 2, marksPerQuestion: 3, maxMarks: 6, weightagePct: 10 },
                  ])
                }
              >
                + Add Component
              </Button>
            )}
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#E6E4DF]">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F8F7F5] text-[#6B6460]">
                <tr>
                  <th className="px-4 py-2.5">Component Type</th>
                  <th className="px-3 py-2.5 text-center">Questions</th>
                  <th className="px-3 py-2.5 text-center">Marks / Q</th>
                  <th className="px-3 py-2.5 text-center">Max Marks</th>
                  <th className="px-3 py-2.5 text-center">Weight %</th>
                  {canEdit && <th className="px-3 py-2.5"></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE5]">
                {patternDraft.map((p, idx) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-medium">
                      <select
                        value={p.type}
                        disabled={!canEdit}
                        onChange={(e) => {
                          const next = [...patternDraft];
                          next[idx] = { ...p, type: e.target.value as PatternComponent['type'] };
                          setPatternDraft(next);
                        }}
                        className={selectCls}
                      >
                        <option>Competency-Based (CBQ)</option>
                        <option>Assertion–Reasoning</option>
                        <option>Short Answer</option>
                        <option>Long Answer</option>
                        <option>Practical / Viva</option>
                        <option>Project / Activity</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input type="number" min={1} value={p.questionCount} disabled={!canEdit} onChange={(e) => {
                        const q = Number(e.target.value);
                        const next = [...patternDraft];
                        next[idx] = { ...p, questionCount: q, maxMarks: q * p.marksPerQuestion };
                        setPatternDraft(next);
                      }} className="w-16 rounded-lg border border-[#DCE0EC] py-1 text-center font-semibold" />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input type="number" min={1} value={p.marksPerQuestion} disabled={!canEdit} onChange={(e) => {
                        const m = Number(e.target.value);
                        const next = [...patternDraft];
                        next[idx] = { ...p, marksPerQuestion: m, maxMarks: p.questionCount * m };
                        setPatternDraft(next);
                      }} className="w-16 rounded-lg border border-[#DCE0EC] py-1 text-center font-semibold" />
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold">{p.maxMarks}</td>
                    <td className="px-3 py-2.5 text-center">
                      <input type="number" min={0} max={100} value={p.weightagePct} disabled={!canEdit} onChange={(e) => {
                        const next = [...patternDraft];
                        next[idx] = { ...p, weightagePct: Number(e.target.value) };
                        setPatternDraft(next);
                      }} className="w-16 rounded-lg border border-[#DCE0EC] py-1 text-center font-semibold" />
                    </td>
                    {canEdit && (
                      <td className="px-3 py-2.5 text-right">
                        <button onClick={() => setPatternDraft((prev) => prev.filter((x) => x.id !== p.id))} className="text-xs font-semibold text-[#C4314B] hover:underline">
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteExamination(deleteTarget.id)}
        title={`Delete ${deleteTarget?.shortName}?`}
        description="This removes the examination and its draft mark sheets."
        confirmText="Delete"
        danger
      />
    </div>
  );
};
