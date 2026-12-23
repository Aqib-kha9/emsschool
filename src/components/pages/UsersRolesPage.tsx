import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Shield, CheckCircle2, UserCheck, Lock } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { UserAccount, UserRole } from '../../types/ems';
import { generateAvatarSvgDataUrl, getRoleLabel } from '../../utils/helpers';
import { Badge, Button, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, inputCls, selectCls } from '../ui/Common';

const PERM_MATRIX = [
  { cap: 'School Profile & System Settings', admin: true, incharge: false, teacher: false },
  { cap: 'Create Users & Assign Roles', admin: true, incharge: false, teacher: false },
  { cap: 'Academic Sessions & Grading Rules', admin: true, incharge: false, teacher: false },
  { cap: 'Student Records, Promotion & Excel Import', admin: true, incharge: true, teacher: false },
  { cap: 'Create Exams & Assessment Patterns', admin: true, incharge: true, teacher: false },
  { cap: 'Enter Marks (Assigned Classes/Subjects)', admin: true, incharge: true, teacher: true },
  { cap: 'Co-Scholastic Grades & Remarks', admin: true, incharge: true, teacher: true },
  { cap: 'Review, Approve & Lock Results', admin: true, incharge: true, teacher: false },
  { cap: 'Unlock Locked Results (with Audit Log)', admin: true, incharge: false, teacher: false },
  { cap: 'Individual & Bulk Report Card PDFs', admin: true, incharge: true, teacher: false },
];

export const UsersRolesPage: React.FC = () => {
  const { state, currentUser, currentRole, saveUser, deleteUser, switchUser } = useEMS();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '+91 98',
    role: 'teacher' as UserRole,
    designation: 'TGT Teacher',
    assignedClassSectionIds: [] as string[],
    assignedSubjectIds: [] as string[],
    active: true,
  });

  if (currentRole !== 'super_admin') {
    return (
      <div className="space-y-5">
        <PageHeader title="Users & Roles Management" subtitle="Restricted to Super Administrator" />
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="Super Administrator Access Required"
          description="Only the Super Administrator can create user accounts, assign roles, and map teachers to classes & subjects. Switch to Dr. Meera Verma (Super Admin) from the bottom-left profile card to manage users."
        />
      </div>
    );
  }

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      phone: '+91 98111 ',
      role: 'teacher',
      designation: 'TGT Subject Teacher',
      assignedClassSectionIds: state.classSections.slice(0, 2).map((c) => c.id),
      assignedSubjectIds: state.subjects.slice(0, 2).map((s) => s.id),
      active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (u: UserAccount) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      designation: u.designation,
      assignedClassSectionIds: u.assignedClassSectionIds,
      assignedSubjectIds: u.assignedSubjectIds,
      active: u.active,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveUser({
      id: editing?.id,
      ...form,
      avatarColor: editing?.avatarColor || ['#2E86E5', '#2BB49A', '#E07E3E', '#5072E8'][Math.floor(Math.random() * 4)],
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users & Role-Based Access Control"
        subtitle="Manage Super Admin, Examination In-charge & Subject Teachers with granular class/subject mapping"
        badge={<Badge className="bg-[#EBF5FE] text-[#1A120F]">{state.users.length} accounts</Badge>}
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add User Account
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.users.map((u) => {
          const isMe = u.id === currentUser.id;
          return (
            <Card key={u.id} hover className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <img src={generateAvatarSvgDataUrl(u.name, u.avatarColor)} alt={u.name} className="h-11 w-11 rounded-2xl" />
                  <div>
                    <p className="text-[14.5px] font-bold text-[#1A120F]">{u.name}</p>
                    <p className="text-[11.5px] text-[#6B6460]">
                      {u.designation} {!u.active && <span className="ml-1 font-semibold text-[#C4314B]">· Inactive</span>}
                    </p>
                  </div>
                </div>
                <Badge
                  className={
                    u.role === 'super_admin'
                      ? 'bg-[#EBF5FE] text-[#1A120F]'
                      : u.role === 'exam_incharge'
                        ? 'bg-[#E8F8F4] text-[#15846F]'
                        : 'bg-[#FEF5E6] text-[#B37212]'
                  }
                >
                  {getRoleLabel(u.role)}
                </Badge>
              </div>
              <div className="mt-3.5 space-y-1 text-[12px] text-[#5E5973]">
                <p>{u.email}</p>
                <p>{u.phone}</p>
                <p className="pt-1 text-[11.5px] font-semibold text-[#1A120F]">
                  Assigned: {u.role === 'teacher' ? `${u.assignedClassSectionIds.length} sections · ${u.assignedSubjectIds.length} subjects` : 'All Classes & Subjects'}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#ECEAE5] pt-3">
                <Button variant={isMe ? 'ghost' : 'secondary'} size="sm" disabled={isMe} onClick={() => switchUser(u.id)}>
                  <UserCheck className="h-3.5 w-3.5" /> {isMe ? 'Active View' : 'Test As User'}
                </Button>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(u)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE] hover:text-[#1A120F]">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {!isMe && (
                    <button onClick={() => setDeleteTarget(u)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#FDECEF] hover:text-[#C22D4E]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* RBAC Matrix */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#ECEAE5] bg-[#F8F7F5] px-5 py-3.5">
          <Shield className="h-4.5 w-4.5 text-[#2E86E5]" />
          <h3 className="text-[14.5px] font-bold text-[#1A120F]">Role Permission Matrix (SOW Section 3)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#ECEAE5] text-[#736C68]">
                <th className="px-5 py-3">Capability / Module</th>
                <th className="px-4 py-3 text-center">Super Admin</th>
                <th className="px-4 py-3 text-center">Exam In-charge</th>
                <th className="px-4 py-3 text-center">Subject Teacher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE8]">
              {PERM_MATRIX.map((p) => (
                <tr key={p.cap}>
                  <td className="px-5 py-2.5 font-medium text-[#1A120F]">{p.cap}</td>
                  {[p.admin, p.incharge, p.teacher].map((allowed, i) => (
                    <td key={i} className="px-4 py-2.5 text-center">
                      {allowed ? (
                        <CheckCircle2 className="mx-auto h-4 w-4 text-[#2BB49A]" />
                      ) : (
                        <span className="text-[#C5C0D6]">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit User · ${editing.name}` : 'Create User Account'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="usr-form">Save Account</Button>
          </>
        }
      >
        <form id="usr-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full Name" required>
              <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Email Address" required>
              <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required className={inputCls} />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Role" required>
              <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as UserRole }))} className={selectCls}>
                <option value="super_admin">Super Administrator</option>
                <option value="exam_incharge">Examination In-charge</option>
                <option value="teacher">Subject Teacher</option>
              </select>
            </Field>
            <Field label="Designation">
              <input value={form.designation} onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))} className={inputCls} />
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-[13px] font-semibold text-[#1A120F]">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                className="h-4 w-4 accent-[#1A120F]"
              />
              Account Active
            </label>
          </div>
          {form.role === 'teacher' && (
            <>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#47435B]">Assigned Classes / Sections</p>
                <div className="flex flex-wrap gap-1.5">
                  {state.classSections.filter((c) => c.sessionId === state.activeSessionId).map((cs) => {
                    const active = form.assignedClassSectionIds.includes(cs.id);
                    return (
                      <button
                        type="button"
                        key={cs.id}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            assignedClassSectionIds: active
                              ? f.assignedClassSectionIds.filter((x) => x !== cs.id)
                              : [...f.assignedClassSectionIds, cs.id],
                          }))
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${active ? 'border-[#2E86E5] bg-[#EBF5FE] text-[#1A120F]' : 'border-[#E2DFDA] bg-white text-[#66617B]'}`}
                      >
                        {cs.classLevel}-{cs.section}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#47435B]">Assigned Subjects</p>
                <div className="flex flex-wrap gap-1.5">
                  {state.subjects.map((sub) => {
                    const active = form.assignedSubjectIds.includes(sub.id);
                    return (
                      <button
                        type="button"
                        key={sub.id}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            assignedSubjectIds: active
                              ? f.assignedSubjectIds.filter((x) => x !== sub.id)
                              : [...f.assignedSubjectIds, sub.id],
                          }))
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${active ? 'border-[#2BB49A] bg-[#E8F8F4] text-[#15846F]' : 'border-[#E2DFDA] bg-white text-[#66617B]'}`}
                      >
                        {sub.code} · {sub.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteUser(deleteTarget.id)}
        title={`Remove ${deleteTarget?.name}?`}
        description="This revokes system access for this user account."
        confirmText="Remove"
        danger
      />
    </div>
  );
};
