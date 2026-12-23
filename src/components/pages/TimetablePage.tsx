import React, { useMemo, useState } from 'react';
import {
  Plus,
  CalendarDays,
  Clock,
  Printer,
  FileText,
  FileSpreadsheet,
  Edit3,
  Trash2,
  Globe,
  EyeOff,
  Copy,
} from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { TimetableSlot } from '../../types/ems';
import { exportRowsToCSV, exportRowsToExcel, exportTableToPDF } from '../../utils/exportUtils';
import { formatDate } from '../../utils/helpers';
import { Badge, Button, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, inputCls, selectCls } from '../ui/Common';
import { TIMETABLE_TEMPLATE_META, TimetableSheet } from './TimetableSheet';
import type { TimetableTemplateId } from '../../types/ems';

export const TimetablePage: React.FC = () => {
  const { state, activeSession, currentRole, saveTimetableSlot, deleteTimetableSlot, toggleTimetablePublish, copyTimetableToSection, updateSchoolProfile, notify } = useEMS();
  const canEdit = currentRole === 'super_admin' || currentRole === 'exam_incharge';

  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === activeSession.id),
    [state.examinations, activeSession.id]
  );
  const [examId, setExamId] = useState(
    sessionExams.find((e) => e.id === 'ex_s_pb1')?.id || sessionExams[0]?.id || ''
  );
  const selectedExam = sessionExams.find((e) => e.id === examId) || sessionExams[0];

  const availableSections = useMemo(() => {
    if (!selectedExam) return [];
    return state.classSections.filter((cs) => cs.sessionId === activeSession.id && selectedExam.classSectionIds.includes(cs.id));
  }, [state.classSections, activeSession.id, selectedExam]);

  const [csId, setCsId] = useState(availableSections[0]?.id || '');
  const selectedCs = availableSections.find((c) => c.id === csId) || availableSections[0];

  const slots = useMemo(
    () =>
      state.timetable
        .filter((t) => t.sessionId === activeSession.id && t.examId === selectedExam?.id && (!selectedCs || t.classSectionId === selectedCs.id))
        .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
    [state.timetable, activeSession.id, selectedExam, selectedCs]
  );

  const isPublished = slots.length > 0 && slots.every((s) => s.published);

  const [modalOpen, setModalOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyTargetCsId, setCopyTargetCsId] = useState('');
  const [editing, setEditing] = useState<TimetableSlot | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TimetableSlot | null>(null);
  const [form, setForm] = useState({
    subjectId: '',
    date: '2026-12-28',
    startTime: '09:00',
    endTime: '12:00',
    durationMin: 180,
    roomNo: 'Hall A',
    invigilatorId: '',
    maxMarks: 80,
    instructions: 'Carry school ID card and required stationery.',
    published: true,
  });

  const applicableSubjects = useMemo(
    () =>
      selectedCs
        ? state.subjects.filter((s) => s.applicableClasses.includes(selectedCs.classLevel) && (s.stream === 'All' || s.stream === selectedCs.stream))
        : state.subjects,
    [state.subjects, selectedCs]
  );
  const staff = state.users.filter((u) => u.role === 'teacher' || u.role === 'exam_incharge');

  const openAdd = () => {
    setEditing(null);
    setForm({
      subjectId: applicableSubjects[0]?.id || '',
      date: selectedExam?.startDate || '2027-01-15',
      startTime: '09:00',
      endTime: '12:00',
      durationMin: 180,
      roomNo: selectedCs?.roomNo || 'Hall A',
      invigilatorId: staff[0]?.id || '',
      maxMarks: selectedExam?.maxMarksDefault || 80,
      instructions: '15 min reading time before writing begins.',
      published: isPublished,
    });
    setModalOpen(true);
  };

  const openEdit = (slot: TimetableSlot) => {
    setEditing(slot);
    setForm({
      subjectId: slot.subjectId,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationMin: slot.durationMin,
      roomNo: slot.roomNo,
      invigilatorId: slot.invigilatorId,
      maxMarks: slot.maxMarks,
      instructions: slot.instructions,
      published: slot.published,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedCs) return;
    saveTimetableSlot({
      id: editing?.id,
      sessionId: activeSession.id,
      examId: selectedExam.id,
      classSectionId: selectedCs.id,
      ...form,
      durationMin: Number(form.durationMin),
      maxMarks: Number(form.maxMarks),
    });
    setModalOpen(false);
  };

  const buildExportRows = () =>
    slots.map((s) => {
      const sub = state.subjects.find((x) => x.id === s.subjectId);
      const inv = state.users.find((u) => u.id === s.invigilatorId);
      return {
        Date: formatDate(s.date),
        Day: new Date(s.date).toLocaleDateString('en-IN', { weekday: 'short' }),
        Time: `${s.startTime} - ${s.endTime}`,
        Duration: `${s.durationMin} mins`,
        SubjectCode: sub?.code || '',
        Subject: sub?.name || '',
        MaxMarks: s.maxMarks,
        Room: s.roomNo,
        Invigilator: inv?.name || 'TBA',
        Instructions: s.instructions,
      };
    });

  const handlePDF = () => {
    if (!selectedExam || !selectedCs) return;
    exportTableToPDF(
      `Examination Timetable — ${selectedExam.name}`,
      `Class ${selectedCs.classLevel}–${selectedCs.section} (${selectedCs.stream}) | Session ${activeSession.name} | Status: ${isPublished ? 'Published' : 'Draft'}`,
      state.schoolProfile,
      ['Date', 'Day', 'Time', 'Code', 'Subject', 'Max', 'Room', 'Invigilator'],
      buildExportRows().map((r) => [r.Date, r.Day, r.Time, r.SubjectCode, r.Subject, r.MaxMarks, r.Room, r.Invigilator]),
      `Timetable_${selectedExam.shortName}_${selectedCs.classLevel}${selectedCs.section}.pdf`,
      true
    );
    notify('Examination timetable downloaded as PDF.');
  };

  return (
    <div className="space-y-5">
      <div className="no-print">
        <PageHeader
          title="Examination Timetable"
          subtitle="Create, publish, print & download class-wise and subject-wise examination schedules (Date, Time, Room & Invigilator)"
          badge={
            slots.length > 0 ? (
              <Badge className={isPublished ? 'bg-[#EBF5FE] text-[#1C64B8]' : 'bg-[#FEF6E8] text-[#A8620B]'}>
                {isPublished ? 'Published' : 'Draft'}
              </Badge>
            ) : undefined
          }
          actions={
            <>
              <Button variant="secondary" size="sm" disabled={slots.length === 0} onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" /> Print
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={slots.length === 0}
                onClick={() => {
                  exportRowsToCSV(`Timetable_${selectedExam?.shortName}_${selectedCs?.classLevel}${selectedCs?.section}.csv`, buildExportRows());
                  notify('Timetable exported to CSV.');
                }}
              >
                CSV
              </Button>
              <Button
                variant="mint"
                size="sm"
                disabled={slots.length === 0}
                onClick={() => {
                  exportRowsToExcel(`Timetable_${selectedExam?.shortName}_${selectedCs?.classLevel}${selectedCs?.section}.xlsx`, 'Timetable', buildExportRows());
                  notify('Timetable exported to Excel.');
                }}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </Button>
              <Button variant="secondary" size="sm" disabled={slots.length === 0} onClick={handlePDF}>
                <FileText className="h-3.5 w-3.5" /> PDF
              </Button>
              {canEdit && (
                <Button size="sm" onClick={openAdd}>
                  <Plus className="h-3.5 w-3.5" /> Add Slot
                </Button>
              )}
            </>
          }
        />
      </div>

      {/* Selectors */}
      <Card className="no-print flex flex-wrap items-end justify-between gap-4 p-4">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#47413D]">Examination</label>
            <select value={selectedExam?.id || ''} onChange={(e) => setExamId(e.target.value)} className={selectCls}>
              {sessionExams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.classGroup})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#47413D]">Class &amp; Section</label>
            <select value={selectedCs?.id || ''} onChange={(e) => setCsId(e.target.value)} className={selectCls}>
              {availableSections.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  Class {cs.classLevel}–{cs.section} {cs.stream !== 'General' ? `(${cs.stream})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#47413D]">Print Template Style</label>
            <select
              value={state.schoolProfile.timetableTemplate || 'official-schedule'}
              onChange={(e) => updateSchoolProfile({ timetableTemplate: e.target.value as TimetableTemplateId })}
              className={selectCls}
            >
              {TIMETABLE_TEMPLATE_META.map((tm) => (
                <option key={tm.id} value={tm.id}>{tm.name}</option>
              ))}
            </select>
          </div>
        </div>

        {canEdit && selectedExam && selectedCs && slots.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setCopyTargetCsId(availableSections.find((c) => c.id !== selectedCs.id)?.id || '');
                setCopyOpen(true);
              }}
              disabled={availableSections.length < 2}
            >
              <Copy className="h-3.5 w-3.5" /> Copy to Section
            </Button>
            <Button
              variant={isPublished ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => toggleTimetablePublish(selectedExam.id, selectedCs.id, !isPublished)}
            >
              {isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
              {isPublished ? 'Unpublish Schedule' : 'Publish Schedule'}
            </Button>
          </div>
        )}
      </Card>

      {/* Printable A4 Landscape Timetable Sheet */}
      {slots.length === 0 || !selectedExam || !selectedCs ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No Timetable Slots Scheduled"
          description="Select Pre-Board I (Class X-A or XII-A) or Annual (Class VIII-A) to view seeded schedules, or click Add Slot to build a new timetable."
          action={canEdit ? <Button size="sm" onClick={openAdd}><Plus className="h-4 w-4" /> Add First Slot</Button> : undefined}
        />
      ) : (
        <TimetableSheet
          school={state.schoolProfile}
          sessionName={activeSession.name}
          exam={selectedExam}
          classSection={selectedCs}
          slots={slots}
          subjects={state.subjects}
          users={state.users}
          canEdit={canEdit}
          onEditSlot={openEdit}
          onDeleteSlot={(slot) => setDeleteTarget(slot)}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="tt-form">Save Schedule</Button>
          </>
        }
      >
        <form id="tt-form" onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Subject" required className="sm:col-span-2">
            <select value={form.subjectId} onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value }))} required className={selectCls}>
              {applicableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Exam Date" required>
            <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} required className={inputCls} />
          </Field>
          <Field label="Duration (minutes)">
            <input type="number" min={30} max={240} value={form.durationMin} onChange={(e) => setForm((f) => ({ ...f, durationMin: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <Field label="Start Time" required>
            <input type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} required className={inputCls} />
          </Field>
          <Field label="End Time" required>
            <input type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} required className={inputCls} />
          </Field>
          <Field label="Exam Room / Hall">
            <input value={form.roomNo} onChange={(e) => setForm((f) => ({ ...f, roomNo: e.target.value }))} className={inputCls} />
          </Field>
          <Field label="Invigilator">
            <select value={form.invigilatorId} onChange={(e) => setForm((f) => ({ ...f, invigilatorId: e.target.value }))} className={selectCls}>
              {staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Max Marks">
            <input type="number" min={10} max={100} value={form.maxMarks} onChange={(e) => setForm((f) => ({ ...f, maxMarks: Number(e.target.value) }))} className={inputCls} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-[13px] font-semibold">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} className="h-4 w-4 accent-[#1A120F]" />
            Publish immediately
          </label>
          <Field label="Instructions" className="sm:col-span-2">
            <input value={form.instructions} onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))} className={inputCls} />
          </Field>
        </form>
      </Modal>

      <Modal
        open={copyOpen}
        onClose={() => setCopyOpen(false)}
        title="Copy Timetable to Another Section"
        subtitle={`Clone all ${slots.length} slot(s) from Class ${selectedCs?.classLevel}-${selectedCs?.section} as a draft`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCopyOpen(false)}>Cancel</Button>
            <Button
              disabled={!copyTargetCsId || !selectedExam || !selectedCs}
              onClick={() => {
                if (selectedExam && selectedCs && copyTargetCsId) {
                  copyTimetableToSection(selectedExam.id, selectedCs.id, copyTargetCsId);
                  setCopyOpen(false);
                }
              }}
            >
              <Copy className="h-4 w-4" /> Copy Schedule
            </Button>
          </>
        }
      >
        <Field label="Target Section">
          <select value={copyTargetCsId} onChange={(e) => setCopyTargetCsId(e.target.value)} className={selectCls}>
            {availableSections
              .filter((c) => c.id !== selectedCs?.id)
              .map((cs) => (
                <option key={cs.id} value={cs.id}>
                  Class {cs.classLevel}–{cs.section} ({cs.stream})
                </option>
              ))}
          </select>
        </Field>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteTimetableSlot(deleteTarget.id)}
        title="Delete Timetable Entry?"
        description="This removes this scheduled exam slot from the class timetable."
        confirmText="Delete"
        danger
      />
    </div>
  );
};
