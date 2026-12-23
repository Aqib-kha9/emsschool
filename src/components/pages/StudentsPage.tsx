import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Plus,
  Search,
  Upload,
  Download,
  GraduationCap,
  Edit3,
  Trash2,
  History,
  FileBadge2,
  CheckCircle2,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { Student, StudentStatus } from '../../types/ems';
import { buildConsolidatedStudentReport } from '../../utils/calculations';
import { exportRowsToExcel } from '../../utils/exportUtils';
import { formatDate, generateAvatarSvgDataUrl } from '../../utils/helpers';
import { Badge, Button, Card, ConfirmModal, Field, Modal, PageHeader, inputCls, selectCls } from '../ui/Common';

export const StudentsPage: React.FC = () => {
  const {
    state,
    activeSession,
    currentRole,
    saveStudent,
    deleteStudent,
    bulkImportStudents,
    promoteStudents,
    setActiveRoute,
    setReportCardFocus,
    notify,
  } = useEMS();

  const [search, setSearch] = useState('');
  const [csFilter, setCsFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add/Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState({
    name: '',
    admissionNo: '',
    rollNo: '',
    gender: 'Male' as Student['gender'],
    dob: '2012-05-14',
    classSectionId: '',
    fatherName: '',
    motherName: '',
    guardianPhone: '',
    guardianEmail: '',
    address: '',
    photoDataUrl: '',
    status: 'Active' as StudentStatus,
    subjectIds: [] as string[],
  });

  // History modal
  const [historyStu, setHistoryStu] = useState<Student | null>(null);
  // Profile drawer modal
  const [profileStu, setProfileStu] = useState<Student | null>(null);
  // Promote modal
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [targetSessId, setTargetSessId] = useState(state.sessions[0]?.id || '');
  const [targetCsId, setTargetCsId] = useState('');
  // Bulk Import modal
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<Omit<Student, 'id' | 'history'>[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const canEdit = currentRole === 'super_admin' || currentRole === 'exam_incharge';
  const sessionSections = useMemo(
    () => state.classSections.filter((c) => c.sessionId === activeSession.id),
    [state.classSections, activeSession.id]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.students.filter((s) => {
      if (s.sessionId !== activeSession.id) return false;
      if (csFilter !== 'ALL' && s.classSectionId !== csFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q)
      );
    });
  }, [state.students, activeSession.id, csFilter, statusFilter, search]);

  const openAdd = () => {
    const defaultCs = sessionSections[0];
    const autoSubjects = defaultCs
      ? state.subjects.filter((sub) => sub.applicableClasses.includes(defaultCs.classLevel) && (sub.stream === 'All' || sub.stream === defaultCs.stream)).map((sub) => sub.id)
      : [];
    setEditing(null);
    setForm({
      name: '',
      admissionNo: `ADM-26-${Math.floor(3000 + Math.random() * 900)}`,
      rollNo: `${defaultCs?.classLevel === 'X' ? '10' : '08'}${defaultCs?.section || 'A'}${Math.floor(10 + Math.random() * 80)}`,
      gender: 'Male',
      dob: '2012-06-15',
      classSectionId: defaultCs?.id || '',
      fatherName: '',
      motherName: '',
      guardianPhone: '+91 98',
      guardianEmail: '',
      address: '',
      photoDataUrl: '',
      status: 'Active',
      subjectIds: autoSubjects,
    });
    setFormOpen(true);
  };

  const openEdit = (stu: Student) => {
    setEditing(stu);
    setForm({
      name: stu.name,
      admissionNo: stu.admissionNo,
      rollNo: stu.rollNo,
      gender: stu.gender,
      dob: stu.dob,
      classSectionId: stu.classSectionId,
      fatherName: stu.fatherName,
      motherName: stu.motherName,
      guardianPhone: stu.guardianPhone,
      guardianEmail: stu.guardianEmail,
      address: stu.address,
      photoDataUrl: stu.photoDataUrl || '',
      status: stu.status,
      subjectIds: stu.subjectIds,
    });
    setFormOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photoDataUrl: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cs = state.classSections.find((c) => c.id === form.classSectionId);
    if (!cs) return;
    const color = editing?.avatarColor || '#2E86E5';
    saveStudent({
      id: editing?.id,
      sessionId: activeSession.id,
      admissionNo: form.admissionNo.trim(),
      rollNo: form.rollNo.trim(),
      name: form.name.trim(),
      gender: form.gender,
      dob: form.dob,
      classSectionId: cs.id,
      classLevel: cs.classLevel,
      section: cs.section,
      stream: cs.stream,
      fatherName: form.fatherName.trim(),
      motherName: form.motherName.trim(),
      guardianPhone: form.guardianPhone.trim(),
      guardianEmail: form.guardianEmail.trim(),
      address: form.address.trim(),
      photoDataUrl: form.photoDataUrl || generateAvatarSvgDataUrl(form.name.trim(), color),
      avatarColor: color,
      subjectIds: form.subjectIds.length
        ? form.subjectIds
        : state.subjects.filter((s) => s.applicableClasses.includes(cs.classLevel)).map((s) => s.id),
      status: form.status,
      history: editing?.history,
    });
    setFormOpen(false);
  };

  const handleDownloadTemplate = () => {
    const sample = [
      {
        Name: 'Raghav Khanna',
        AdmissionNo: 'ADM-26-4101',
        RollNo: '10A51',
        Gender: 'Male',
        DOB: '2011-04-12',
        Class: 'X',
        Section: 'A',
        FatherName: 'Mr. Sanjay Khanna',
        MotherName: 'Mrs. Rita Khanna',
        Phone: '+91 98111 22334',
        Email: 'raghav.k@gmail.com',
        Address: 'Sector 12, Dwarka, New Delhi',
      },
      {
        Name: 'Suhani Verma',
        AdmissionNo: 'ADM-26-4102',
        RollNo: '10A52',
        Gender: 'Female',
        DOB: '2011-09-21',
        Class: 'X',
        Section: 'A',
        FatherName: 'Mr. Deepak Verma',
        MotherName: 'Mrs. Anita Verma',
        Phone: '+91 98111 44556',
        Email: 'suhani.v@gmail.com',
        Address: 'Sector 9, Rohini, New Delhi',
      },
    ];
    exportRowsToExcel('EMS_Student_Import_Template.xlsx', 'Students', sample);
    notify('Excel import template downloaded!');
  };

  const handleExportStudents = () => {
    const rows = filteredStudents.map((s) => ({
      'Admission No': s.admissionNo,
      'Roll No': s.rollNo,
      'Student Name': s.name,
      Gender: s.gender,
      DOB: s.dob,
      Class: s.classLevel,
      Section: s.section,
      Stream: s.stream,
      "Father's Name": s.fatherName,
      "Mother's Name": s.motherName,
      Phone: s.guardianPhone,
      Status: s.status,
    }));
    exportRowsToExcel(`Students_${activeSession.name}.xlsx`, 'Students', rows);
    notify(`Exported ${rows.length} student records to Excel.`);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, string>>(ws);
        const parsed: Omit<Student, 'id' | 'history'>[] = [];
        const errs: string[] = [];
        json.forEach((row, idx) => {
          const name = String(row.Name || row['Student Name'] || '').trim();
          const adm = String(row.AdmissionNo || row['Admission No'] || '').trim();
          const cls = String(row.Class || 'X').trim().toUpperCase();
          const sec = String(row.Section || 'A').trim().toUpperCase();
          if (!name || !adm) {
            errs.push(`Row ${idx + 2}: Missing Name or AdmissionNo`);
            return;
          }
          const cs = sessionSections.find((c) => c.classLevel === cls && c.section === sec) || sessionSections[0];
          const color = ['#2E86E5', '#2BB49A', '#E07E3E', '#5072E8'][idx % 4];
          parsed.push({
            sessionId: activeSession.id,
            admissionNo: adm,
            rollNo: String(row.RollNo || row['Roll No'] || `${cls}${sec}${idx + 20}`),
            name,
            gender: String(row.Gender || 'Male').toLowerCase().startsWith('f') ? 'Female' : 'Male',
            dob: String(row.DOB || '2012-01-01'),
            classSectionId: cs.id,
            classLevel: cs.classLevel,
            section: cs.section,
            stream: cs.stream,
            fatherName: String(row.FatherName || row["Father's Name"] || '—'),
            motherName: String(row.MotherName || row["Mother's Name"] || '—'),
            guardianPhone: String(row.Phone || '—'),
            guardianEmail: String(row.Email || ''),
            address: String(row.Address || 'New Delhi'),
            photoDataUrl: generateAvatarSvgDataUrl(name, color),
            avatarColor: color,
            subjectIds: state.subjects.filter((s) => s.applicableClasses.includes(cs.classLevel)).map((s) => s.id),
            status: 'Active',
          });
        });
        setImportRows(parsed);
        setImportErrors(errs);
      } catch {
        setImportErrors(['Unable to read file. Please upload a valid .xlsx or .csv file matching the template.']);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleAll = () =>
    setSelectedIds((prev) => (prev.length === filteredStudents.length ? [] : filteredStudents.map((s) => s.id)));

  const currentFormCs = state.classSections.find((c) => c.id === form.classSectionId);
  const availableSubjectsForForm = currentFormCs
    ? state.subjects.filter((s) => s.applicableClasses.includes(currentFormCs.classLevel))
    : state.subjects;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student Management"
        subtitle={`Centralized records, search, bulk Excel import & session promotion for AY ${activeSession.name}`}
        badge={<Badge className="bg-[#EBF5FE] text-[#1A120F]">{filteredStudents.length} students</Badge>}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={handleExportStudents}>
              <Download className="h-3.5 w-3.5" /> Export Excel
            </Button>
            {canEdit && (
              <>
                <Button variant="secondary" size="sm" onClick={() => { setImportRows([]); setImportErrors([]); setImportOpen(true); }}>
                  <Upload className="h-3.5 w-3.5" /> Bulk Import
                </Button>
                <Button
                  variant="mint"
                  size="sm"
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    setTargetSessId(state.sessions.find((s) => s.id !== activeSession.id)?.id || activeSession.id);
                    setTargetCsId(sessionSections[0]?.id || '');
                    setPromoteOpen(true);
                  }}
                >
                  <GraduationCap className="h-3.5 w-3.5" /> Promote ({selectedIds.length})
                </Button>
                <Button size="sm" onClick={openAdd}>
                  <Plus className="h-3.5 w-3.5" /> Add Student
                </Button>
              </>
            )}
          </>
        }
      />

      {/* Search & Filters */}
      <Card className="grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
        <div className="relative md:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8F8AA4]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Student Name, Roll Number, Admission No, or Father's Name..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <div className="md:col-span-3">
          <select value={csFilter} onChange={(e) => setCsFilter(e.target.value)} className={selectCls}>
            <option value="ALL">All Classes & Sections</option>
            {sessionSections.map((cs) => (
              <option key={cs.id} value={cs.id}>
                Class {cs.classLevel}–{cs.section} {cs.stream !== 'General' ? `(${cs.stream})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectCls}>
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Promoted">Promoted</option>
            <option value="Transferred">Transferred</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-[#ECEAE5] bg-[#F8F7F5] text-[11.5px] font-semibold text-[#736C68]">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={filteredStudents.length > 0 && selectedIds.length === filteredStudents.length}
                    onChange={toggleAll}
                    className="h-4 w-4 accent-[#2E86E5]"
                  />
                </th>
                <th className="px-3 py-3">Student</th>
                <th className="px-3 py-3">Adm No / Roll</th>
                <th className="px-3 py-3">Class / Stream</th>
                <th className="px-3 py-3">Parents / Contact</th>
                <th className="px-3 py-3">Subjects</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE8] text-[13px]">
              {filteredStudents.map((stu) => (
                <tr key={stu.id} className="transition hover:bg-[#F4F9FE]">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(stu.id)}
                      onChange={() => toggleSelect(stu.id)}
                      className="h-4 w-4 accent-[#2E86E5]"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <img src={stu.photoDataUrl} alt={stu.name} className="h-9 w-9 rounded-full object-cover ring-2 ring-[#EBF5FE]" />
                      <div>
                        <p className="font-semibold text-[#1A120F]">{stu.name}</p>
                        <p className="text-[11px] text-[#837E99]">{stu.gender} · DOB {formatDate(stu.dob)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-mono text-[12px] font-bold text-[#1A120F]">{stu.admissionNo}</p>
                    <p className="text-[11px] font-semibold text-[#6E6985]">Roll: {stu.rollNo}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span className="font-semibold text-[#1A120F]">Class {stu.classLevel}–{stu.section}</span>
                    {stu.stream !== 'General' && <Badge className="ml-1.5 bg-[#E8F8F4] text-[#15846F]">{stu.stream}</Badge>}
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-[12px] font-medium text-[#1A120F]">{stu.fatherName}</p>
                    <p className="text-[11px] text-[#736C68]">{stu.guardianPhone}</p>
                  </td>
                  <td className="px-3 py-3">
                    <Badge className="bg-[#F4F2F9] text-[#5B5672]">{stu.subjectIds.length} subjects</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge
                      className={
                        stu.status === 'Active'
                          ? 'bg-[#E8F8F4] text-[#15846F]'
                          : stu.status === 'Promoted'
                            ? 'bg-[#EBF5FE] text-[#1A120F]'
                            : 'bg-[#FEF5E6] text-[#B37212]'
                      }
                    >
                      {stu.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setProfileStu(stu)}
                        className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]"
                        title="View Full Profile & Marks"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          setReportCardFocus({ studentId: stu.id, classSectionId: stu.classSectionId });
                          setActiveRoute('report-cards');
                        }}
                        className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]"
                        title="Generate Report Card"
                      >
                        <FileBadge2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setHistoryStu(stu)}
                        className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]"
                        title="Record History"
                      >
                        <History className="h-4 w-4" />
                      </button>
                      {canEdit && (
                        <>
                          <button onClick={() => openEdit(stu)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]">
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button onClick={() => setDeleteTarget(stu)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#FDECEF] hover:text-[#C22D4E]">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Student · ${editing.admissionNo}` : 'Add New Student'}
        subtitle="All fields mandated by SOW Section 5.4 are included and reflected on report cards"
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit" form="stu-form">Save Student Record</Button>
          </>
        }
      >
        <form id="stu-form" onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#F8F7F5] p-4">
            <img
              src={form.photoDataUrl || generateAvatarSvgDataUrl(form.name || 'New Student', '#2E86E5')}
              alt="Preview"
              className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#E5DEFE]"
            />
            <div>
              <p className="text-[13px] font-bold text-[#1A120F]">Student Photograph</p>
              <p className="text-[11.5px] text-[#6B6460]">Appears on student profile & generated PDF report cards</p>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="mt-2 text-xs text-[#5E5973]" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Student Full Name" required className="sm:col-span-2">
              <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Gender" required>
              <select value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as Student['gender'] }))} className={selectCls}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Admission Number" required>
              <input value={form.admissionNo} onChange={(e) => setForm((f) => ({ ...f, admissionNo: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Roll Number" required>
              <input value={form.rollNo} onChange={(e) => setForm((f) => ({ ...f, rollNo: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Date of Birth" required>
              <input type="date" value={form.dob} onChange={(e) => setForm((f) => ({ ...f, dob: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Class & Section" required>
              <select
                value={form.classSectionId}
                onChange={(e) => {
                  const cs = state.classSections.find((c) => c.id === e.target.value);
                  const autoSubs = cs
                    ? state.subjects.filter((s) => s.applicableClasses.includes(cs.classLevel) && (s.stream === 'All' || s.stream === cs.stream)).map((s) => s.id)
                    : [];
                  setForm((f) => ({ ...f, classSectionId: e.target.value, subjectIds: autoSubs }));
                }}
                className={selectCls}
              >
                {sessionSections.map((cs) => (
                  <option key={cs.id} value={cs.id}>
                    Class {cs.classLevel}–{cs.section} ({cs.stream})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Father's Name" required>
              <input value={form.fatherName} onChange={(e) => setForm((f) => ({ ...f, fatherName: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Mother's Name" required>
              <input value={form.motherName} onChange={(e) => setForm((f) => ({ ...f, motherName: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Guardian Phone" required>
              <input value={form.guardianPhone} onChange={(e) => setForm((f) => ({ ...f, guardianPhone: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Guardian Email">
              <input type="email" value={form.guardianEmail} onChange={(e) => setForm((f) => ({ ...f, guardianEmail: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Student Status">
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as StudentStatus }))} className={selectCls}>
                <option value="Active">Active</option>
                <option value="Promoted">Promoted</option>
                <option value="Transferred">Transferred</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
            <Field label="Residential Address" className="sm:col-span-3">
              <input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className={inputCls} />
            </Field>
          </div>

          <div>
            <p className="mb-2 text-[12px] font-semibold text-[#47435B]">Allocated Subjects ({form.subjectIds.length} selected)</p>
            <div className="flex flex-wrap gap-2">
              {availableSubjectsForForm.map((sub) => {
                const checked = form.subjectIds.includes(sub.id);
                return (
                  <button
                    type="button"
                    key={sub.id}
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        subjectIds: checked ? f.subjectIds.filter((id) => id !== sub.id) : [...f.subjectIds, sub.id],
                      }))
                    }
                    className={`rounded-xl border px-3 py-1.5 text-[12px] font-semibold transition ${
                      checked ? 'border-[#2E86E5] bg-[#EBF5FE] text-[#1A120F]' : 'border-[#E2DFDA] bg-white text-[#66617B]'
                    }`}
                  >
                    {sub.code} · {sub.name}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Bulk Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Student Import (Excel / CSV)"
        subtitle="Download the approved Excel template, fill student rows, preview validation, and confirm import"
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(false)}>Close</Button>
            <Button
              disabled={importRows.length === 0}
              onClick={() => {
                bulkImportStudents(importRows);
                setImportOpen(false);
              }}
            >
              <CheckCircle2 className="h-4 w-4" /> Import {importRows.length} Student(s)
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#9CD0FA] bg-[#F4F9FE] p-5">
            <div>
              <p className="text-[14px] font-bold text-[#1A120F]">Step 1: Download Approved Template</p>
              <p className="text-xs text-[#6B6460]">Contains Name, AdmissionNo, RollNo, Gender, DOB, Class, Section, Parents & Contact columns.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleDownloadTemplate}>
              <Download className="h-3.5 w-3.5" /> Download .xlsx Template
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E4DF] bg-white p-5">
            <div>
              <p className="text-[14px] font-bold text-[#1A120F]">Step 2: Upload Filled Excel / CSV File</p>
              <p className="text-xs text-[#6B6460]">All rows are parsed & validated right inside your browser (no backend required).</p>
            </div>
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImportFile} className="hidden" />
            <Button size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Choose File
            </Button>
          </div>

          {importErrors.length > 0 && (
            <div className="rounded-xl border border-[#F8C9D4] bg-[#FDECEF] p-3 text-xs text-[#C22D4E]">
              <p className="mb-1 flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4" /> Validation Warnings ({importErrors.length})
              </p>
              <ul className="list-disc pl-5">{importErrors.map((er, i) => <li key={i}>{er}</li>)}</ul>
            </div>
          )}

          {importRows.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[#E6E4DF]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F7F5] font-semibold text-[#6B6460]">
                  <tr>
                    <th className="px-3 py-2">Adm No</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Class-Sec</th>
                    <th className="px-3 py-2">Roll</th>
                    <th className="px-3 py-2">Father</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE5]">
                  {importRows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-mono font-bold text-[#1A120F]">{r.admissionNo}</td>
                      <td className="px-3 py-2 font-semibold">{r.name}</td>
                      <td className="px-3 py-2">{r.classLevel}-{r.section}</td>
                      <td className="px-3 py-2">{r.rollNo}</td>
                      <td className="px-3 py-2">{r.fatherName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

      {/* Promotion Modal */}
      <Modal
        open={promoteOpen}
        onClose={() => setPromoteOpen(false)}
        title="Student Promotion & Session Transfer"
        subtitle={`Promote ${selectedIds.length} selected student(s) while preserving full previous session records`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPromoteOpen(false)}>Cancel</Button>
            <Button
              variant="mint"
              disabled={!targetCsId}
              onClick={() => {
                promoteStudents(selectedIds, targetSessId, targetCsId);
                setSelectedIds([]);
                setPromoteOpen(false);
              }}
            >
              Confirm Promotion
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Target Academic Session" required>
            <select value={targetSessId} onChange={(e) => setTargetSessId(e.target.value)} className={selectCls}>
              {state.sessions.map((s) => (
                <option key={s.id} value={s.id}>AY {s.name} ({s.status})</option>
              ))}
            </select>
          </Field>
          <Field label="Target Class & Section" required>
            <select value={targetCsId} onChange={(e) => setTargetCsId(e.target.value)} className={selectCls}>
              {state.classSections.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  Class {cs.classLevel}–{cs.section} ({cs.stream})
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Modal>

      {/* Student History Modal */}
      <Modal
        open={Boolean(historyStu)}
        onClose={() => setHistoryStu(null)}
        title={historyStu ? `Academic Record History · ${historyStu.name}` : ''}
        subtitle={historyStu ? `${historyStu.admissionNo} · Class ${historyStu.classLevel}-${historyStu.section}` : ''}
        size="md"
      >
        {historyStu && (
          <div className="space-y-3 border-l-2 border-[#E5DEFE] pl-4">
            {historyStu.history.map((h) => (
              <div key={h.id} className="relative rounded-xl bg-[#F8F7F5] p-3.5">
                <span className="absolute -left-[22px] top-4 h-3 w-3 rounded-full bg-[#2E86E5] ring-4 ring-white" />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-bold text-[#1A120F]">{h.event}</p>
                  <Badge className="bg-[#EBF5FE] text-[#1A120F]">{h.sessionName}</Badge>
                </div>
                <p className="mt-0.5 text-[12px] text-[#66617B]">{h.details}</p>
                <p className="mt-1 text-[11px] text-[#928DA7]">{formatDate(h.date)}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Full Student Profile Modal */}
      <Modal
        open={Boolean(profileStu)}
        onClose={() => setProfileStu(null)}
        title={profileStu ? profileStu.name : ''}
        subtitle={profileStu ? `${profileStu.admissionNo} · Class ${profileStu.classLevel}-${profileStu.section} · Roll ${profileStu.rollNo}` : ''}
        size="xl"
        footer={
          profileStu && (
            <>
              <Button variant="secondary" onClick={() => setProfileStu(null)}>Close</Button>
              <Button
                onClick={() => {
                  setReportCardFocus({ studentId: profileStu.id, classSectionId: profileStu.classSectionId });
                  setProfileStu(null);
                  setActiveRoute('report-cards');
                }}
              >
                <FileBadge2 className="h-4 w-4" /> Open Report Card PDF
              </Button>
            </>
          )
        }
      >
        {profileStu && (() => {
          const cs = state.classSections.find((c) => c.id === profileStu.classSectionId);
          const sessionExams = state.examinations.filter((e) => e.sessionId === activeSession.id);
          const rep = cs ? buildConsolidatedStudentReport(profileStu, cs, state.subjects, sessionExams, state.markEntries, state.gradingConfig) : null;
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#F8F7F5] p-4">
                <img src={profileStu.photoDataUrl} alt={profileStu.name} className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#CBE4FC]" />
                <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-1 text-[12.5px] sm:grid-cols-3">
                  <div><span className="text-[#6B6460]">Gender:</span> <strong>{profileStu.gender}</strong></div>
                  <div><span className="text-[#6B6460]">DOB:</span> <strong>{formatDate(profileStu.dob)}</strong></div>
                  <div><span className="text-[#6B6460]">Stream:</span> <strong>{profileStu.stream}</strong></div>
                  <div><span className="text-[#6B6460]">Father:</span> <strong>{profileStu.fatherName}</strong></div>
                  <div><span className="text-[#6B6460]">Mother:</span> <strong>{profileStu.motherName}</strong></div>
                  <div><span className="text-[#6B6460]">Phone:</span> <strong>{profileStu.guardianPhone}</strong></div>
                  <div className="col-span-2 sm:col-span-3"><span className="text-[#6B6460]">Address:</span> <strong>{profileStu.address}</strong></div>
                </div>
              </div>
              {rep && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[13px] font-bold text-[#1A120F]">Consolidated Subject Performance ({rep.percentage}% · Grade {rep.overallGrade})</p>
                    <Badge className={rep.passedAll ? 'bg-[#EBF5FE] text-[#1C64B8]' : 'bg-[#FDF0F2] text-[#C4314B]'}>{rep.resultStatus}</Badge>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-[#ECEAE5]">
                    <table className="w-full text-left text-[12.5px]">
                      <thead className="bg-[#F8F7F5] text-[#6B6460]">
                        <tr>
                          <th className="px-3 py-2">Subject</th>
                          <th className="px-3 py-2 text-center">Theory</th>
                          <th className="px-3 py-2 text-center">Pract/PA</th>
                          <th className="px-3 py-2 text-center">Final</th>
                          <th className="px-3 py-2 text-center">Grade</th>
                          <th className="px-3 py-2 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEAE5]">
                        {rep.subjects.map((sub) => (
                          <tr key={sub.subject.id}>
                            <td className="px-3 py-2 font-semibold">{sub.subject.name}</td>
                            <td className="px-3 py-2 text-center">{sub.theoryObt}/{sub.theoryMax}</td>
                            <td className="px-3 py-2 text-center">{sub.practicalObt}/{sub.practicalMax}</td>
                            <td className="px-3 py-2 text-center font-bold">{sub.finalObtained}</td>
                            <td className="px-3 py-2 text-center font-bold">{sub.grade}</td>
                            <td className="px-3 py-2 text-right font-semibold">{sub.statusText}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteStudent(deleteTarget.id)}
        title={`Remove ${deleteTarget?.name}?`}
        description="This deletes the student profile and draft marks for the current session."
        confirmText="Delete Student"
        danger
      />
    </div>
  );
};
