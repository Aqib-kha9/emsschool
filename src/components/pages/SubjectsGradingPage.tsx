import React, { useState } from 'react';
import { BookOpen, Plus, Edit3, Trash2, Award, Save } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { ClassGroup, ClassLevel, StreamType, Subject, SubjectCategory } from '../../types/ems';
import { CLASS_GROUP_LEVELS, SUBJECT_CATEGORY_META, getGradeBadgeStyle } from '../../utils/helpers';
import { Badge, Button, Card, ConfirmModal, Field, Modal, PageHeader, TabPills, inputCls, selectCls } from '../ui/Common';

export const SubjectsGradingPage: React.FC = () => {
  const { state, currentRole, saveSubject, deleteSubject, updateGradingConfig } = useEMS();
  const [tab, setTab] = useState<'subjects' | 'grading'>('subjects');
  const [groupFilter, setGroupFilter] = useState<'ALL' | ClassGroup>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleteSub, setDeleteSub] = useState<Subject | null>(null);

  const [form, setForm] = useState({
    code: '',
    name: '',
    classGroup: 'XI-XII' as ClassGroup,
    stream: 'All' as StreamType | 'All',
    category: 'CAT2_SCIENCE' as SubjectCategory,
    isAdditional: false,
    isSkill: false,
    hasTheory: true,
    hasPractical: true,
    hasProject: false,
    hasInternalAssessment: false,
    theoryMax: 70,
    practicalMax: 30,
    projectMax: 0,
    internalMax: 0,
  });

  const [gradingDraft, setGradingDraft] = useState(state.gradingConfig);
  const canEdit = currentRole === 'super_admin' || currentRole === 'exam_incharge';

  const openAdd = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      classGroup: 'XI-XII',
      stream: 'Science',
      category: 'CAT2_SCIENCE',
      isAdditional: false,
      isSkill: false,
      hasTheory: true,
      hasPractical: true,
      hasProject: false,
      hasInternalAssessment: false,
      theoryMax: 70,
      practicalMax: 30,
      projectMax: 0,
      internalMax: 0,
    });
    setModalOpen(true);
  };

  const openEdit = (sub: Subject) => {
    setEditing(sub);
    setForm({
      code: sub.code,
      name: sub.name,
      classGroup: sub.applicableGroups[0] || 'IX-X',
      stream: sub.stream,
      category: sub.category,
      isAdditional: sub.isAdditional,
      isSkill: sub.isSkill,
      hasTheory: sub.hasTheory,
      hasPractical: sub.hasPractical,
      hasProject: sub.hasProject,
      hasInternalAssessment: sub.hasInternalAssessment,
      theoryMax: sub.theoryMax,
      practicalMax: sub.practicalMax,
      projectMax: sub.projectMax,
      internalMax: sub.internalMax,
    });
    setModalOpen(true);
  };

  const handleCategoryChange = (cat: SubjectCategory) => {
    const meta = SUBJECT_CATEGORY_META[cat];
    setForm((f) => ({
      ...f,
      category: cat,
      theoryMax: meta.theory,
      practicalMax: meta.practical,
      projectMax: 0,
      internalMax: 0,
      hasPractical: meta.practical > 0,
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(form.theoryMax) + Number(form.practicalMax) + Number(form.projectMax) + Number(form.internalMax);
    const levels: ClassLevel[] = CLASS_GROUP_LEVELS[form.classGroup];
    saveSubject({
      id: editing?.id,
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      applicableGroups: [form.classGroup],
      applicableClasses: levels,
      stream: form.stream,
      category: form.category,
      isAdditional: form.isAdditional,
      isSkill: form.isSkill,
      hasTheory: form.hasTheory,
      hasPractical: form.hasPractical,
      hasProject: form.hasProject,
      hasInternalAssessment: form.hasInternalAssessment,
      theoryMax: Number(form.theoryMax),
      practicalMax: Number(form.practicalMax),
      projectMax: Number(form.projectMax),
      internalMax: Number(form.internalMax),
      totalMax: total || 100,
      theoryPassMin: Math.ceil((Number(form.theoryMax) * 33) / 100),
      practicalPassMin: Math.ceil((Number(form.practicalMax) * 33) / 100),
      totalPassMin: 33,
    });
    setModalOpen(false);
  };

  const filteredSubjects = state.subjects.filter((s) => groupFilter === 'ALL' || s.applicableGroups.includes(groupFilter));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subjects & Grading Configuration"
        subtitle="Configure subject categories (80/20, 70/30, 60/40, 50/50 Skill), components & class-group grading scales"
        actions={
          tab === 'subjects' && canEdit ? (
            <Button onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Subject
            </Button>
          ) : tab === 'grading' && currentRole === 'super_admin' ? (
            <Button onClick={() => updateGradingConfig(gradingDraft)}>
              <Save className="h-4 w-4" /> Save Grading Rules
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabPills
          active={tab}
          onChange={(id) => setTab(id as 'subjects' | 'grading')}
          tabs={[
            { id: 'subjects', label: 'Subject Master', count: state.subjects.length, icon: <BookOpen className="h-3.5 w-3.5" /> },
            { id: 'grading', label: 'Grading Scales & Pass Rules', icon: <Award className="h-3.5 w-3.5" /> },
          ]}
        />
        {tab === 'subjects' && (
          <div className="inline-flex rounded-xl border border-[#E6E4DF] bg-[#F4F3F0] p-0.5 text-[12px] font-semibold">
            {(['ALL', 'VI-VIII', 'IX-X', 'XI-XII'] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGroupFilter(g)}
                className={`rounded-lg px-3 py-1 transition ${groupFilter === g ? 'bg-white text-[#1A120F] shadow-xs' : 'text-[#66617B]'}`}
              >
                {g === 'ALL' ? 'All Groups' : g}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'subjects' ? (
        <>
          {/* Category legend cards per SOW Sec 6.4 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { title: 'Category 1', sub: 'Language / Humanities / Commerce', split: '80 Th / 20 Pr', cls: 'bg-[#EBF5FE] text-[#1A120F]' },
              { title: 'Category 2', sub: 'Science Stream Subjects', split: '70 Th / 30 Pr', cls: 'bg-[#E8F8F4] text-[#15846F]' },
              { title: 'Category 3', sub: 'Skill Subjects (XI–XII)', split: '60 Th / 40 Pr', cls: 'bg-[#FEF5E6] text-[#B37212]' },
              { title: 'Class X 6th Skill', sub: 'Additional Skill Subject', split: '50 Th / 50 Pr', cls: 'bg-[#FDEFE6] text-[#B6561D]' },
            ].map((c) => (
              <Card key={c.title} className="flex items-center justify-between p-4">
                <div>
                  <p className="text-[13px] font-bold text-[#1A120F]">{c.title}</p>
                  <p className="text-[11px] text-[#736C68]">{c.sub}</p>
                </div>
                <Badge className={c.cls}>{c.split}</Badge>
              </Card>
            ))}
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead>
                  <tr className="border-b border-[#ECEAE5] bg-[#F8F7F5] text-[11.5px] font-semibold text-[#736C68]">
                    <th className="px-5 py-3">Code</th>
                    <th className="px-4 py-3">Subject Name</th>
                    <th className="px-4 py-3">Classes / Stream</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Theory</th>
                    <th className="px-4 py-3">Practical / IA</th>
                    <th className="px-4 py-3">Total Max</th>
                    <th className="px-4 py-3">Flags</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE8] text-[13px]">
                  {filteredSubjects.map((sub) => {
                    const meta = SUBJECT_CATEGORY_META[sub.category];
                    return (
                      <tr key={sub.id} className="transition hover:bg-[#F4F9FE]">
                        <td className="px-5 py-3 font-mono text-[12px] font-bold text-[#1A120F]">{sub.code}</td>
                        <td className="px-4 py-3 font-semibold text-[#1A120F]">{sub.name}</td>
                        <td className="px-4 py-3 text-[12px] text-[#5E5973]">
                          {sub.applicableGroups.join(', ')} · <span className="font-semibold">{sub.stream}</span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={meta.color}>{meta.shortLabel}</Badge>
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#1A120F]">{sub.theoryMax}</td>
                        <td className="px-4 py-3 font-semibold text-[#1A120F]">{sub.practicalMax + sub.projectMax + sub.internalMax}</td>
                        <td className="px-4 py-3 font-bold text-[#1A120F]">{sub.totalMax}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {sub.isSkill && <Badge className="bg-[#FEF5E6] text-[#B37212]">Skill</Badge>}
                            {sub.isAdditional && <Badge className="bg-[#FDECEF] text-[#C22D4E]">Additional</Badge>}
                            {!sub.isSkill && !sub.isAdditional && <Badge className="bg-[#EFECE8] text-[#66617B]">Core</Badge>}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {canEdit && (
                            <div className="inline-flex gap-1">
                              <button onClick={() => openEdit(sub)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]">
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button onClick={() => setDeleteSub(sub)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#FDECEF] hover:text-[#C22D4E]">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <div className="space-y-4">
          {/* Pass criteria toggle */}
          <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h3 className="text-[15px] font-bold text-[#1A120F]">Global Pass Criteria Rules</h3>
              <p className="text-xs text-[#6B6460]">Enforced live across Calculation Engine, Approvals & Report Cards</p>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2 text-[13px] font-semibold text-[#1A120F]">
                <input
                  type="checkbox"
                  checked={gradingDraft.separatePassForTheoryPractical}
                  onChange={(e) => setGradingDraft((g) => ({ ...g, separatePassForTheoryPractical: e.target.checked }))}
                  disabled={currentRole !== 'super_admin'}
                  className="h-4 w-4 accent-[#2E86E5]"
                />
                Separate Pass for Theory & Practical
              </label>
              <div className="flex items-center gap-2 text-[13px] font-semibold">
                <span className="text-[#5E5973]">Min Pass %:</span>
                <input
                  type="number"
                  min={20}
                  max={50}
                  value={gradingDraft.minPassPercentage}
                  disabled={currentRole !== 'super_admin'}
                  onChange={(e) => setGradingDraft((g) => ({ ...g, minPassPercentage: Number(e.target.value) }))}
                  className="w-20 rounded-lg border border-[#E2DFDA] px-2.5 py-1.5 text-center font-bold"
                />
              </div>
            </div>
          </Card>

          {/* Configurable Term Weightage & Best-of-Two Rules (SOW Sec 1, 6.2, 6.4, 27 & Old SOW 3.6) */}
          <Card className="p-5">
            <div className="mb-3">
              <h3 className="text-[15px] font-bold text-[#1A120F]">Term Weightages &amp; Calculation Rules</h3>
              <p className="text-xs text-[#6B6460]">Live rules used by the Calculation Engine for consolidated reports (no redevelopment required when policy changes)</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Term I Weightage (%)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={currentRole !== 'super_admin'}
                  value={gradingDraft.assessmentRules?.term1WeightPct ?? 40}
                  onChange={(e) => {
                    const t1 = Math.max(0, Math.min(100, Number(e.target.value)));
                    setGradingDraft((g) => ({
                      ...g,
                      assessmentRules: {
                        ...(g.assessmentRules || { term1WeightPct: 40, term2WeightPct: 60, useBestOfTwoTests: true, classXIIUsePreBoardForTerm2: true }),
                        term1WeightPct: t1,
                        term2WeightPct: 100 - t1,
                      },
                    }));
                  }}
                  className={inputCls}
                />
              </Field>
              <Field label="Term II Weightage (%)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={currentRole !== 'super_admin'}
                  value={gradingDraft.assessmentRules?.term2WeightPct ?? 60}
                  onChange={(e) => {
                    const t2 = Math.max(0, Math.min(100, Number(e.target.value)));
                    setGradingDraft((g) => ({
                      ...g,
                      assessmentRules: {
                        ...(g.assessmentRules || { term1WeightPct: 40, term2WeightPct: 60, useBestOfTwoTests: true, classXIIUsePreBoardForTerm2: true }),
                        term2WeightPct: t2,
                        term1WeightPct: 100 - t2,
                      },
                    }));
                  }}
                  className={inputCls}
                />
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-[12.5px] font-semibold text-[#1A120F]">
                <input
                  type="checkbox"
                  disabled={currentRole !== 'super_admin'}
                  checked={gradingDraft.assessmentRules?.useBestOfTwoTests ?? true}
                  onChange={(e) =>
                    setGradingDraft((g) => ({
                      ...g,
                      assessmentRules: {
                        ...(g.assessmentRules || { term1WeightPct: 40, term2WeightPct: 60, useBestOfTwoTests: true, classXIIUsePreBoardForTerm2: true }),
                        useBestOfTwoTests: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-[#1A120F]"
                />
                Best-of-Two PWT / UT Selection
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-[12.5px] font-semibold text-[#1A120F]">
                <input
                  type="checkbox"
                  disabled={currentRole !== 'super_admin'}
                  checked={gradingDraft.assessmentRules?.classXIIUsePreBoardForTerm2 ?? true}
                  onChange={(e) =>
                    setGradingDraft((g) => ({
                      ...g,
                      assessmentRules: {
                        ...(g.assessmentRules || { term1WeightPct: 40, term2WeightPct: 60, useBestOfTwoTests: true, classXIIUsePreBoardForTerm2: true }),
                        classXIIUsePreBoardForTerm2: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-[#1A120F]"
                />
                Class XII: Use Pre-Board for Term II
              </label>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-3 text-[15px] font-bold text-[#1A120F]">Scholastic Grading (Classes VI–VIII)</h3>
              <div className="space-y-2">
                {gradingDraft.scholasticVIVIII.map((b, i) => (
                  <div key={b.grade} className="grid grid-cols-[64px_1fr_1fr_110px] items-center gap-2 rounded-xl bg-[#F8F7F5] px-3 py-2 text-[12.5px]">
                    <Badge className={`justify-center border ${getGradeBadgeStyle(b.grade)}`}>{b.grade}</Badge>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-[#736C68]">Min</span>
                      <input
                        type="number"
                        value={b.min}
                        disabled={currentRole !== 'super_admin'}
                        onChange={(e) => {
                          const next = [...gradingDraft.scholasticVIVIII];
                          next[i] = { ...b, min: Number(e.target.value) };
                          setGradingDraft({ ...gradingDraft, scholasticVIVIII: next });
                        }}
                        className="w-16 rounded-lg border border-[#E2DFDA] bg-white px-2 py-1 text-center font-semibold"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-[#736C68]">Max</span>
                      <input
                        type="number"
                        value={b.max}
                        disabled={currentRole !== 'super_admin'}
                        onChange={(e) => {
                          const next = [...gradingDraft.scholasticVIVIII];
                          next[i] = { ...b, max: Number(e.target.value) };
                          setGradingDraft({ ...gradingDraft, scholasticVIVIII: next });
                        }}
                        className="w-16 rounded-lg border border-[#E2DFDA] bg-white px-2 py-1 text-center font-semibold"
                      />
                    </div>
                    <span className="truncate text-right text-[11.5px] font-medium text-[#6B6460]">{b.label}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="mb-3 text-[15px] font-bold text-[#1A120F]">Internal Assessment Grading (Classes XI–XII)</h3>
              <div className="space-y-2">
                {gradingDraft.internalXIXII.map((b, i) => (
                  <div key={b.grade} className="grid grid-cols-[56px_1fr_1fr_1fr] items-center gap-2 rounded-xl bg-[#F8F7F5] px-3 py-2 text-[12px]">
                    <Badge className={`justify-center border ${getGradeBadgeStyle(b.grade)}`}>{b.grade}</Badge>
                    <input
                      type="number"
                      value={b.min}
                      disabled={currentRole !== 'super_admin'}
                      onChange={(e) => {
                        const next = [...gradingDraft.internalXIXII];
                        next[i] = { ...b, min: Number(e.target.value) };
                        setGradingDraft({ ...gradingDraft, internalXIXII: next });
                      }}
                      className="w-16 rounded-lg border border-[#E2DFDA] bg-white px-2 py-1 text-center font-semibold"
                    />
                    <input
                      type="number"
                      value={b.max}
                      disabled={currentRole !== 'super_admin'}
                      onChange={(e) => {
                        const next = [...gradingDraft.internalXIXII];
                        next[i] = { ...b, max: Number(e.target.value) };
                        setGradingDraft({ ...gradingDraft, internalXIXII: next });
                      }}
                      className="w-16 rounded-lg border border-[#E2DFDA] bg-white px-2 py-1 text-center font-semibold"
                    />
                    <input
                      value={b.label}
                      disabled={currentRole !== 'super_admin'}
                      onChange={(e) => {
                        const next = [...gradingDraft.internalXIXII];
                        next[i] = { ...b, label: e.target.value };
                        setGradingDraft({ ...gradingDraft, internalXIXII: next });
                      }}
                      className="min-w-0 rounded-lg border border-[#E2DFDA] bg-white px-2 py-1 text-[11.5px] font-medium"
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="mb-3 text-[15px] font-bold text-[#1A120F]">Discipline Grading (All Classes)</h3>
              <div className="space-y-2.5">
                {gradingDraft.discipline.map((d, i) => (
                  <div key={d.grade} className="flex items-start gap-3 rounded-xl bg-[#F8F7F5] p-3">
                    <Badge className={`border ${getGradeBadgeStyle(d.grade)}`}>{d.grade}</Badge>
                    <div className="flex-1 space-y-1.5">
                      <input
                        value={d.label}
                        disabled={currentRole !== 'super_admin'}
                        onChange={(e) => {
                          const next = [...gradingDraft.discipline];
                          next[i] = { ...d, label: e.target.value };
                          setGradingDraft({ ...gradingDraft, discipline: next });
                        }}
                        className="w-full rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1 text-[12.5px] font-bold"
                      />
                      <input
                        value={d.description}
                        disabled={currentRole !== 'super_admin'}
                        onChange={(e) => {
                          const next = [...gradingDraft.discipline];
                          next[i] = { ...d, description: e.target.value };
                          setGradingDraft({ ...gradingDraft, discipline: next });
                        }}
                        className="w-full rounded-lg border border-[#E2DFDA] bg-white px-2.5 py-1 text-[11.5px] text-[#6B6460]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="mb-3 text-[15px] font-bold text-[#1A120F]">Co-Scholastic Grading (Classes IX–X, A–E)</h3>
              <div className="space-y-2">
                {gradingDraft.coScholasticIXX.map((c, i) => (
                  <div key={c.grade} className="flex items-center gap-3 rounded-xl bg-[#F8F7F5] px-3 py-2">
                    <Badge className={`border ${getGradeBadgeStyle(c.grade)}`}>{c.grade}</Badge>
                    <input
                      value={c.label}
                      disabled={currentRole !== 'super_admin'}
                      onChange={(e) => {
                        const next = [...gradingDraft.coScholasticIXX];
                        next[i] = { ...c, label: e.target.value };
                        setGradingDraft({ ...gradingDraft, coScholasticIXX: next });
                      }}
                      className="w-36 rounded-lg border border-[#E2DFDA] bg-white px-2 py-1 text-[12px] font-bold"
                    />
                    <input
                      value={c.description}
                      disabled={currentRole !== 'super_admin'}
                      onChange={(e) => {
                        const next = [...gradingDraft.coScholasticIXX];
                        next[i] = { ...c, description: e.target.value };
                        setGradingDraft({ ...gradingDraft, coScholasticIXX: next });
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-[#E2DFDA] bg-white px-2 py-1 text-[11.5px] text-[#6B6460]"
                    />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Subject Configuration' : 'Add Subject'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="sub-form">Save Subject</Button>
          </>
        }
      >
        <form id="sub-form" onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Subject Code" required>
            <input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="e.g., 042" required className={inputCls} />
          </Field>
          <Field label="Subject Name" required>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Physics" required className={inputCls} />
          </Field>
          <Field label="Class Group" required>
            <select value={form.classGroup} onChange={(e) => setForm((f) => ({ ...f, classGroup: e.target.value as ClassGroup }))} className={selectCls}>
              <option value="VI-VIII">Classes VI–VIII</option>
              <option value="IX-X">Classes IX–X</option>
              <option value="XI-XII">Classes XI–XII</option>
            </select>
          </Field>
          <Field label="Stream">
            <select value={form.stream} onChange={(e) => setForm((f) => ({ ...f, stream: e.target.value as StreamType | 'All' }))} className={selectCls}>
              <option value="All">All Streams</option>
              <option value="General">General</option>
              <option value="Science">Science</option>
              <option value="Commerce">Commerce</option>
              <option value="Humanities">Humanities</option>
            </select>
          </Field>
          <Field label="Subject Category (Sets Max Split)" className="sm:col-span-2">
            <select value={form.category} onChange={(e) => handleCategoryChange(e.target.value as SubjectCategory)} className={selectCls}>
              {Object.entries(SUBJECT_CATEGORY_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Theory Max Marks">
            <input type="number" min={0} max={100} value={form.theoryMax} onChange={(e) => setForm((f) => ({ ...f, theoryMax: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <Field label="Practical Max Marks">
            <input type="number" min={0} max={100} value={form.practicalMax} onChange={(e) => setForm((f) => ({ ...f, practicalMax: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <Field label="Project Max Marks">
            <input type="number" min={0} max={100} value={form.projectMax} onChange={(e) => setForm((f) => ({ ...f, projectMax: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <Field label="Internal Assessment Max">
            <input type="number" min={0} max={100} value={form.internalMax} onChange={(e) => setForm((f) => ({ ...f, internalMax: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <div className="flex flex-wrap gap-5 sm:col-span-2">
            <label className="flex items-center gap-2 text-[13px] font-semibold">
              <input type="checkbox" checked={form.isSkill} onChange={(e) => setForm((f) => ({ ...f, isSkill: e.target.checked }))} className="h-4 w-4 accent-[#2E86E5]" />
              Skill Subject
            </label>
            <label className="flex items-center gap-2 text-[13px] font-semibold">
              <input type="checkbox" checked={form.isAdditional} onChange={(e) => setForm((f) => ({ ...f, isAdditional: e.target.checked }))} className="h-4 w-4 accent-[#2E86E5]" />
              Additional / 6th Subject
            </label>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteSub)}
        onClose={() => setDeleteSub(null)}
        onConfirm={() => deleteSub && deleteSubject(deleteSub.id)}
        title={`Delete ${deleteSub?.name}?`}
        description="Removing a subject removes it from future examination setups."
        confirmText="Delete Subject"
        danger
      />
    </div>
  );
};
