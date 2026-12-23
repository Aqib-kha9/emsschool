import React, { useState } from 'react';
import { CalendarRange, Plus, Edit3, Trash2, CheckCircle2, Layers, Users, UserCheck } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { AcademicSession, ClassLevel, SchoolClassSection, StreamType } from '../../types/ems';
import { ALL_CLASS_LEVELS, getClassGroup } from '../../utils/helpers';
import { Badge, Button, Card, ConfirmModal, Field, Modal, PageHeader, TabPills, inputCls, selectCls } from '../ui/Common';

export const AcademicClassesPage: React.FC = () => {
  const { state, activeSession, currentRole, saveSession, setActiveSessionRecord, deleteSession, saveClassSection, deleteClassSection, setActiveRoute } = useEMS();
  const [tab, setTab] = useState<'classes' | 'sessions'>('classes');

  // Class Section Modal
  const [csModal, setCsModal] = useState(false);
  const [editingCs, setEditingCs] = useState<SchoolClassSection | null>(null);
  const [csForm, setCsForm] = useState({
    classLevel: 'VI' as ClassLevel,
    section: 'B',
    stream: 'General' as StreamType,
    classTeacherId: '',
    capacity: 40,
    roomNo: 'B-102',
  });

  // Session Modal
  const [sessModal, setSessModal] = useState(false);
  const [editingSess, setEditingSess] = useState<AcademicSession | null>(null);
  const [sessForm, setSessForm] = useState({
    name: '2027-28',
    startDate: '2027-04-01',
    endDate: '2028-03-31',
    status: 'Upcoming' as AcademicSession['status'],
    isActive: false,
  });

  const [deleteTarget, setDeleteTarget] = useState<{ type: 'cs' | 'sess'; id: string; label: string } | null>(null);

  const canEdit = currentRole === 'super_admin' || currentRole === 'exam_incharge';
  const sessionSections = state.classSections.filter((cs) => cs.sessionId === activeSession.id);
  const teachers = state.users.filter((u) => u.role === 'teacher' || u.role === 'exam_incharge');

  const openAddCs = () => {
    setEditingCs(null);
    setCsForm({
      classLevel: 'VI',
      section: 'B',
      stream: 'General',
      classTeacherId: teachers[0]?.id || '',
      capacity: 40,
      roomNo: 'B-109',
    });
    setCsModal(true);
  };

  const openEditCs = (cs: SchoolClassSection) => {
    setEditingCs(cs);
    setCsForm({
      classLevel: cs.classLevel,
      section: cs.section,
      stream: cs.stream,
      classTeacherId: cs.classTeacherId,
      capacity: cs.capacity,
      roomNo: cs.roomNo,
    });
    setCsModal(true);
  };

  const handleSaveCs = (e: React.FormEvent) => {
    e.preventDefault();
    saveClassSection({
      id: editingCs?.id,
      sessionId: activeSession.id,
      classLevel: csForm.classLevel,
      section: csForm.section.trim().toUpperCase() || 'A',
      classGroup: getClassGroup(csForm.classLevel),
      stream: csForm.classLevel === 'XI' || csForm.classLevel === 'XII' ? csForm.stream : 'General',
      classTeacherId: csForm.classTeacherId,
      capacity: Number(csForm.capacity) || 40,
      roomNo: csForm.roomNo.trim() || 'TBD',
    });
    setCsModal(false);
  };

  const openAddSess = () => {
    setEditingSess(null);
    setSessForm({ name: '2027-28', startDate: '2027-04-01', endDate: '2028-03-31', status: 'Upcoming', isActive: false });
    setSessModal(true);
  };

  const openEditSess = (s: AcademicSession) => {
    setEditingSess(s);
    setSessForm({ name: s.name, startDate: s.startDate, endDate: s.endDate, status: s.status, isActive: s.isActive });
    setSessModal(true);
  };

  const handleSaveSess = (e: React.FormEvent) => {
    e.preventDefault();
    saveSession({
      id: editingSess?.id,
      ...sessForm,
    });
    setSessModal(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Academic Sessions & Classes"
        subtitle="Manage Academic Sessions (historical archive preserved) and Classes VI to XII with sections & class teachers"
        badge={<Badge className="bg-[#EBF5FE] text-[#1A120F]">AY {activeSession.name}</Badge>}
        actions={
          canEdit &&
          (tab === 'classes' ? (
            <Button onClick={openAddCs}>
              <Plus className="h-4 w-4" /> Add Class / Section
            </Button>
          ) : (
            <Button onClick={openAddSess}>
              <Plus className="h-4 w-4" /> Create Session
            </Button>
          ))
        }
      />

      <TabPills
        active={tab}
        onChange={(id) => setTab(id as 'classes' | 'sessions')}
        tabs={[
          { id: 'classes', label: 'Classes & Sections (VI–XII)', count: sessionSections.length, icon: <Layers className="h-3.5 w-3.5" /> },
          { id: 'sessions', label: 'Academic Sessions', count: state.sessions.length, icon: <CalendarRange className="h-3.5 w-3.5" /> },
        ]}
      />

      {tab === 'classes' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sessionSections.map((cs) => {
            const teacher = state.users.find((u) => u.id === cs.classTeacherId);
            const strength = state.students.filter((s) => s.classSectionId === cs.id).length;
            const fillPct = Math.min(100, Math.round((strength / (cs.capacity || 40)) * 100));
            return (
              <Card key={cs.id} hover className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6DB6F4] to-[#1A120F] text-[15px] font-bold text-white shadow-sm">
                      {cs.classLevel}
                    </div>
                    <div>
                      <h3 className="text-[15.5px] font-bold text-[#1A120F]">
                        Class {cs.classLevel} – Section {cs.section}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <Badge className="bg-[#EBF5FE] text-[#1A120F]">{cs.classGroup}</Badge>
                        {cs.stream !== 'General' && <Badge className="bg-[#E8F8F4] text-[#15846F]">{cs.stream}</Badge>}
                      </div>
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <button onClick={() => openEditCs(cs)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget({ type: 'cs', id: cs.id, label: `Class ${cs.classLevel}-${cs.section}` })}
                        className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#FDECEF] hover:text-[#C22D4E]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-2.5 border-t border-[#ECEAE5] pt-3.5 text-[12.5px]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#6B6460]">
                      <UserCheck className="h-3.5 w-3.5 text-[#2BB49A]" /> Class Teacher
                    </span>
                    <span className="font-semibold text-[#1A120F]">{teacher?.name || 'Unassigned'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#6B6460]">
                      <Users className="h-3.5 w-3.5 text-[#2E86E5]" /> Strength / Capacity
                    </span>
                    <span className="font-semibold text-[#1A120F]">
                      {strength} / {cs.capacity} students (Rm {cs.roomNo})
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1EEF8]">
                    <div className="h-full rounded-full bg-[#2E86E5]" style={{ width: `${Math.max(6, fillPct)}%` }} />
                  </div>
                  <Button variant="secondary" size="sm" className="mt-2 w-full" onClick={() => setActiveRoute('students')}>
                    View {strength} Student(s)
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {state.sessions.map((s) => {
            const stuCount = state.students.filter((st) => st.sessionId === s.id).length;
            const exCount = state.examinations.filter((e) => e.sessionId === s.id).length;
            return (
              <Card key={s.id} hover className={`p-5 ${s.isActive ? 'ring-2 ring-[#2E86E5]/30' : ''}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[18px] font-bold text-[#1A120F]">AY {s.name}</h3>
                      <Badge
                        className={
                          s.isActive
                            ? 'bg-[#E8F8F4] text-[#15846F]'
                            : s.status === 'Upcoming'
                              ? 'bg-[#FEF5E6] text-[#B37212]'
                              : 'bg-[#EFECE8] text-[#66617B]'
                        }
                      >
                        {s.isActive ? 'Active' : s.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#6B6460]">
                      {s.startDate} to {s.endDate}
                    </p>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <button onClick={() => openEditSess(s)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {!s.isActive && (
                        <button
                          onClick={() => setDeleteTarget({ type: 'sess', id: s.id, label: `AY ${s.name}` })}
                          className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#FDECEF] hover:text-[#C22D4E]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-xl bg-[#F8F7F5] p-2.5">
                    <p className="text-[17px] font-bold text-[#1A120F]">{stuCount}</p>
                    <p className="text-[11px] text-[#6B6460]">Students</p>
                  </div>
                  <div className="rounded-xl bg-[#F8F7F5] p-2.5">
                    <p className="text-[17px] font-bold text-[#1A120F]">{exCount}</p>
                    <p className="text-[11px] text-[#6B6460]">Examinations</p>
                  </div>
                </div>
                {!s.isActive && currentRole === 'super_admin' && (
                  <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={() => setActiveSessionRecord(s.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Set as Active Session
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Class Section Modal */}
      <Modal
        open={csModal}
        onClose={() => setCsModal(false)}
        title={editingCs ? 'Edit Class & Section' : 'Add Class & Section'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCsModal(false)}>Cancel</Button>
            <Button type="submit" form="cs-form">Save Section</Button>
          </>
        }
      >
        <form id="cs-form" onSubmit={handleSaveCs} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Class Level" required>
            <select
              value={csForm.classLevel}
              onChange={(e) => setCsForm((f) => ({ ...f, classLevel: e.target.value as ClassLevel }))}
              className={selectCls}
            >
              {ALL_CLASS_LEVELS.map((cl) => (
                <option key={cl} value={cl}>Class {cl} ({getClassGroup(cl)})</option>
              ))}
            </select>
          </Field>
          <Field label="Section" required>
            <input
              value={csForm.section}
              onChange={(e) => setCsForm((f) => ({ ...f, section: e.target.value }))}
              placeholder="A, B, C..."
              maxLength={3}
              required
              className={inputCls}
            />
          </Field>
          {(csForm.classLevel === 'XI' || csForm.classLevel === 'XII') && (
            <Field label="Stream" required>
              <select
                value={csForm.stream}
                onChange={(e) => setCsForm((f) => ({ ...f, stream: e.target.value as StreamType }))}
                className={selectCls}
              >
                <option value="Science">Science</option>
                <option value="Commerce">Commerce</option>
                <option value="Humanities">Humanities</option>
              </select>
            </Field>
          )}
          <Field label="Class Teacher">
            <select
              value={csForm.classTeacherId}
              onChange={(e) => setCsForm((f) => ({ ...f, classTeacherId: e.target.value }))}
              className={selectCls}
            >
              <option value="">Select Teacher</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Student Capacity">
            <input
              type="number"
              min={10}
              max={80}
              value={csForm.capacity}
              onChange={(e) => setCsForm((f) => ({ ...f, capacity: Number(e.target.value) }))}
              className={inputCls}
            />
          </Field>
          <Field label="Room Number">
            <input value={csForm.roomNo} onChange={(e) => setCsForm((f) => ({ ...f, roomNo: e.target.value }))} className={inputCls} />
          </Field>
        </form>
      </Modal>

      {/* Session Modal */}
      <Modal
        open={sessModal}
        onClose={() => setSessModal(false)}
        title={editingSess ? 'Edit Academic Session' : 'Create Academic Session'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSessModal(false)}>Cancel</Button>
            <Button type="submit" form="sess-form">Save Session</Button>
          </>
        }
      >
        <form id="sess-form" onSubmit={handleSaveSess} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Session Name" required className="sm:col-span-2">
            <input value={sessForm.name} onChange={(e) => setSessForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., 2027-28" required className={inputCls} />
          </Field>
          <Field label="Start Date" required>
            <input type="date" value={sessForm.startDate} onChange={(e) => setSessForm((f) => ({ ...f, startDate: e.target.value }))} required className={inputCls} />
          </Field>
          <Field label="End Date" required>
            <input type="date" value={sessForm.endDate} onChange={(e) => setSessForm((f) => ({ ...f, endDate: e.target.value }))} required className={inputCls} />
          </Field>
          <Field label="Status">
            <select value={sessForm.status} onChange={(e) => setSessForm((f) => ({ ...f, status: e.target.value as AcademicSession['status'] }))} className={selectCls}>
              <option value="Active">Active</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Archived">Archived</option>
            </select>
          </Field>
          <label className="flex items-center gap-2.5 self-end pb-2 text-[13px] font-semibold text-[#1A120F]">
            <input type="checkbox" checked={sessForm.isActive} onChange={(e) => setSessForm((f) => ({ ...f, isActive: e.target.checked }))} className="h-4 w-4 accent-[#2E86E5]" />
            Set as Active Session
          </label>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'cs') deleteClassSection(deleteTarget.id);
          else deleteSession(deleteTarget.id);
        }}
        title={`Delete ${deleteTarget?.label}?`}
        description="This will remove the record from the active configuration. Historical results should be archived instead of deleted."
        confirmText="Delete"
        danger
      />
    </div>
  );
};
