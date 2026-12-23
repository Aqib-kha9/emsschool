import React, { useState } from 'react';
import { Save, Upload, Building2, Download, Database, RotateCcw, Users } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { SchoolProfile } from '../../types/ems';
import { getSchoolCrestSvg } from '../../utils/helpers';
import { Badge, Button, Card, Field, PageHeader, inputCls } from '../ui/Common';

export const SchoolProfilePage: React.FC = () => {
  const { state, currentRole, updateSchoolProfile, restoreFullBackup, resetDemoData, setActiveRoute, notify } = useEMS();
  const [form, setForm] = useState<SchoolProfile>({ ...state.schoolProfile });
  const canEdit = currentRole === 'super_admin';

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EduPulse_EMS_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Full system backup downloaded (.json).');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.schoolProfile && Array.isArray(parsed.students)) {
          restoreFullBackup(parsed);
        } else {
          notify('Invalid backup JSON file.', 'error');
        }
      } catch {
        notify('Could not parse backup file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, logoDataUrl: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const crestSrc = form.logoDataUrl || getSchoolCrestSvg(form.logoPreset);

  return (
    <div className="space-y-5">
      <PageHeader
        title="School Profile & Report Card Branding"
        subtitle="Any changes saved here immediately appear across the sidebar, PDF exports & all generated report cards"
        badge={canEdit ? <Badge className="bg-[#E8F8F4] text-[#15846F]">Editable (Super Admin)</Badge> : <Badge className="bg-[#FEF5E6] text-[#B37212]">Read-Only View</Badge>}
        actions={
          canEdit && (
            <Button onClick={() => updateSchoolProfile(form)}>
              <Save className="h-4 w-4" /> Save Profile Changes
            </Button>
          )
        }
      />

      {/* Live Report Card Header Preview */}
      <Card className="overflow-hidden border-[#CBE4FC]">
        <div className="bg-[#F2F8FE] px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#1A120F]">
          Live Report Card Header Preview
        </div>
        <div className="flex flex-wrap items-center gap-5 p-5">
          <img src={crestSrc} alt="School Logo" className="h-20 w-20 rounded-2xl bg-[#F2F8FE] p-1.5 ring-1 ring-[#CBE4FC] object-contain" />
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-[20px] font-extrabold uppercase tracking-wide text-[#1A120F]">{form.name}</h2>
            <p className="text-[12px] font-semibold text-[#5E5973]">{form.boardLine}</p>
            <p className="text-[11.5px] text-[#736C68]">
              {form.address}, {form.cityStatePin} · Ph: {form.phone} · {form.email}
            </p>
            <p className="mt-1 text-[11.5px] font-semibold text-[#1A120F]">
              Affiliation: {form.affiliationNo} · School Code: {form.schoolCode} · Principal: {form.principalName}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="space-y-4 p-5 xl:col-span-2">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-[#1A120F]">
            <Building2 className="h-4.5 w-4.5 text-[#2E86E5]" /> Official Institution Details
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="School Name" required className="sm:col-span-2">
              <input value={form.name} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Board / Affiliation Line" className="sm:col-span-2">
              <input value={form.boardLine} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, boardLine: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Street Address">
              <input value={form.address} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="City, State & PIN">
              <input value={form.cityStatePin} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, cityStatePin: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Contact Number">
              <input value={form.phone} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Official Email">
              <input value={form.email} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Affiliation / Registration No.">
              <input value={form.affiliationNo} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, affiliationNo: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="School Code">
              <input value={form.schoolCode} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, schoolCode: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Principal Name">
              <input value={form.principalName} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, principalName: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Examination In-charge Name">
              <input value={form.examInchargeName} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, examInchargeName: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Report Card Title" className="sm:col-span-2">
              <input value={form.reportCardTitle} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, reportCardTitle: e.target.value }))} className={inputCls} />
            </Field>
            <Field label="Report Card Footer Note" className="sm:col-span-2">
              <input value={form.reportCardFooterNote} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, reportCardFooterNote: e.target.value }))} className={inputCls} />
            </Field>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <h3 className="text-[15px] font-bold text-[#1A120F]">School Logo &amp; Crest</h3>
            <div className="grid grid-cols-4 gap-2">
              {(['crest-violet', 'crest-navy', 'crest-emerald', 'crest-maroon'] as const).map((preset) => (
                <button
                  key={preset}
                  disabled={!canEdit}
                  onClick={() => setForm((f) => ({ ...f, logoPreset: preset, logoDataUrl: '' }))}
                  className={`rounded-xl border p-1.5 transition ${form.logoPreset === preset && !form.logoDataUrl ? 'border-[#2E86E5] bg-[#EBF5FE]' : 'border-[#E6E4DF]'}`}
                >
                  <img src={getSchoolCrestSvg(preset)} alt={preset} className="mx-auto h-11 w-11" />
                </button>
              ))}
            </div>
            {canEdit && (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#9CD0FA] bg-[#F4F9FE] px-4 py-3 text-xs font-semibold text-[#1A120F] transition hover:bg-[#EBF5FE]">
                <Upload className="h-4 w-4" /> Upload Custom Logo
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            )}
          </Card>

          <Card className="space-y-3 p-5">
            <h3 className="text-[15px] font-bold text-[#1A120F]">Report Card Display Fields</h3>
            {[
              { key: 'showStudentPhoto' as const, label: 'Show Student Photograph' },
              { key: 'showDob' as const, label: 'Show Date of Birth' },
              { key: 'showMotherName' as const, label: "Show Mother's Name" },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between rounded-xl bg-[#F8F7F5] px-3 py-2.5 text-[13px] font-medium">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={form[item.key]}
                  onChange={(e) => setForm((f) => ({ ...f, [item.key]: e.target.checked }))}
                  className="h-4 w-4 accent-[#2E86E5]"
                />
              </label>
            ))}
          </Card>

          <Card className="space-y-3 p-5">
            <h3 className="flex items-center gap-2 text-[15px] font-bold text-[#1A120F]">
              <Database className="h-4.5 w-4.5 text-[#2E86E5]" /> Backup &amp; Data Management
            </h3>
            <p className="text-[12px] text-[#6B6460]">
              {state.students.length} students · {state.examinations.length} exams · {state.markEntries.length} marks · {state.timetable.length} timetable slots
            </p>
            <div className="flex flex-col gap-2">
              <Button variant="secondary" size="sm" onClick={handleExportBackup} className="w-full justify-start">
                <Download className="h-3.5 w-3.5" /> Export Full Backup (.json)
              </Button>
              {canEdit && (
                <label className="flex w-full cursor-pointer items-center gap-2 rounded-full border border-[#E4E2DD] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#1A120F] transition hover:bg-[#F7F6F3]">
                  <Upload className="h-3.5 w-3.5" /> Restore Backup (.json)
                  <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
                </label>
              )}
              <Button variant="secondary" size="sm" onClick={() => setActiveRoute('users')} className="w-full justify-start">
                <Users className="h-3.5 w-3.5" /> Manage Staff &amp; Roles
              </Button>
              <Button variant="ghost" size="sm" onClick={resetDemoData} className="w-full justify-start text-[#C4314B] hover:bg-[#FDF0F2]">
                <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
