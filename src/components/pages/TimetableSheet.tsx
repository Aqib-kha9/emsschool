import React from 'react';
import { Edit3, Trash2, Clock, MapPin, User } from 'lucide-react';
import type { Examination, SchoolClassSection, SchoolProfile, Subject, TimetableSlot, TimetableTemplateId, UserAccount } from '../../types/ems';
import { formatDate, getSchoolCrestSvg } from '../../utils/helpers';

export const TIMETABLE_TEMPLATE_META: { id: TimetableTemplateId; name: string; desc: string; swatch: string }[] = [
  { id: 'bw-simple-sheet', name: 'Normal Simple (B&W)', desc: 'Ink-saver crisp black & white school handout date sheet', swatch: 'bg-[#FFFFFF] ring-1 ring-[#1A120F]' },
  { id: 'official-schedule', name: 'Official Exam Register', desc: 'Classic full-width bordered date sheet table with signatures', swatch: 'bg-[#1A120F]' },
  { id: 'modern-agenda', name: 'Modern 2-Column Agenda', desc: 'Clean minimalist side-by-side day blocks with sky timing pills', swatch: 'bg-[#DCEEFD]' },
  { id: 'modern-cards', name: 'Chronological Timeline', desc: 'Vertical sky-blue timeline spine with spacious card per paper', swatch: 'bg-[#6DB6F4]' },
  { id: 'compact-hall-pass', name: 'Notice Board Poster', desc: '3-column giant-date poster tiles readable from across the room', swatch: 'bg-[#2C3E50]' },
  { id: 'royal-circular', name: 'Official Circular Letter', desc: 'Formal memo letterhead with Ref No., salutation & rules box', swatch: 'bg-[#6D1A2B]' },
];

interface Props {
  school: SchoolProfile;
  sessionName: string;
  exam: Examination;
  classSection: SchoolClassSection;
  slots: TimetableSlot[];
  subjects: Subject[];
  users: UserAccount[];
  template?: TimetableTemplateId;
  canEdit?: boolean;
  onEditSlot?: (slot: TimetableSlot) => void;
  onDeleteSlot?: (slot: TimetableSlot) => void;
}

export const TimetableSheet: React.FC<Props> = ({
  school,
  sessionName,
  exam,
  classSection,
  slots,
  subjects,
  users,
  template,
  canEdit = false,
  onEditSlot,
  onDeleteSlot,
}) => {
  const tpl: TimetableTemplateId = template || school.timetableTemplate || 'official-schedule';
  const crest = school.logoDataUrl || getSchoolCrestSvg(school.logoPreset);

  /* =====================================================================
     LAYOUT 0: NORMAL SIMPLE B&W DATE SHEET (Ink-Saver Everyday School Print)
     ===================================================================== */
  if (tpl === 'bw-simple-sheet') {
    return (
      <div className="print-landscape w-full border border-[#000000] bg-white p-6 text-[#000000]">
        <div className="flex items-center justify-between border-b border-[#000000] pb-3">
          <img src={crest} alt="Logo" className="h-12 w-12 object-contain grayscale" />
          <div className="flex-1 text-center">
            <h2 className="text-[18px] font-bold uppercase">{school.name}</h2>
            <p className="text-[11px]">{school.address}, {school.cityStatePin} · Ph: {school.phone}</p>
            <p className="mt-1 text-[13px] font-bold underline underline-offset-2">
              {exam.name} — DATE SHEET (Class {classSection.classLevel}–{classSection.section}, Session {sessionName})
            </p>
          </div>
          <div className="w-12" />
        </div>

        <table className="mt-4 w-full border-collapse text-[12px]">
          <thead>
            <tr>
              <th className="border border-[#000000] px-2.5 py-2 text-center">S.No</th>
              <th className="border border-[#000000] px-3 py-2 text-left">Date</th>
              <th className="border border-[#000000] px-3 py-2 text-left">Day</th>
              <th className="border border-[#000000] px-3 py-2 text-left">Time</th>
              <th className="border border-[#000000] px-3 py-2 text-left">Subject (Code)</th>
              <th className="border border-[#000000] px-2.5 py-2 text-center">Max Marks</th>
              <th className="border border-[#000000] px-3 py-2 text-left">Room</th>
              {canEdit && <th className="no-print border border-[#000000] px-2.5 py-2 text-right">Edit</th>}
            </tr>
          </thead>
          <tbody>
            {slots.map((slot, i) => {
              const sub = subjects.find((s) => s.id === slot.subjectId);
              const day = new Date(slot.date).toLocaleDateString('en-IN', { weekday: 'long' });
              return (
                <tr key={slot.id}>
                  <td className="border border-[#000000] px-2.5 py-2 text-center">{i + 1}</td>
                  <td className="border border-[#000000] px-3 py-2 font-semibold">{formatDate(slot.date)}</td>
                  <td className="border border-[#000000] px-3 py-2">{day}</td>
                  <td className="border border-[#000000] px-3 py-2">{slot.startTime} – {slot.endTime}</td>
                  <td className="border border-[#000000] px-3 py-2 font-semibold">{sub?.name} ({sub?.code})</td>
                  <td className="border border-[#000000] px-2.5 py-2 text-center font-bold">{slot.maxMarks}</td>
                  <td className="border border-[#000000] px-3 py-2">{slot.roomNo}</td>
                  {canEdit && (
                    <td className="no-print border border-[#000000] px-2.5 py-2 text-right">
                      <button onClick={() => onEditSlot?.(slot)} className="mr-1.5 underline">Edit</button>
                      <button onClick={() => onDeleteSlot?.(slot)} className="underline">Del</button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-6 text-[11px]">
          <p><strong>Note:</strong> Reach exam hall 20 mins early. School uniform &amp; ID card mandatory.</p>
          <div className="flex gap-10 pt-4 text-center">
            <div><div className="mb-1 w-28 border-b border-[#000000]" />Exam In-charge</div>
            <div><div className="mb-1 w-28 border-b border-[#000000]" />Principal</div>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 0B: MODERN 2-COLUMN AGENDA (Clean Editorial Day Blocks!)
     ===================================================================== */
  if (tpl === 'modern-agenda') {
    return (
      <div className="print-landscape w-full overflow-hidden rounded-[22px] border border-[#E6E4DF] border-t-[5px] border-t-[#6DB6F4] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEAE5] pb-4">
          <div className="flex items-center gap-3.5">
            <img src={crest} alt="Crest" className="h-11 w-11 object-contain" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E86E5]">{school.name}</p>
              <h2 className="text-[22px] font-bold tracking-tight text-[#1A120F]">{exam.name}</h2>
            </div>
          </div>
          <div className="flex gap-2">
            <span className="rounded-full bg-[#F5F4F2] px-3.5 py-1.5 text-[12px] font-semibold text-[#1A120F]">
              Class {classSection.classLevel}–{classSection.section}
            </span>
            <span className="rounded-full bg-[#EBF5FE] px-3.5 py-1.5 text-[12px] font-semibold text-[#1C64B8]">
              Session {sessionName}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {slots.map((slot) => {
            const sub = subjects.find((s) => s.id === slot.subjectId);
            const inv = users.find((u) => u.id === slot.invigilatorId);
            const d = new Date(slot.date);
            return (
              <div key={slot.id} className="print-keep flex items-center gap-4 rounded-2xl bg-[#F8F7F5] p-4">
                <div className="w-24 shrink-0 border-r border-[#E2DFDA] pr-3 text-right">
                  <p className="text-[10.5px] font-bold uppercase text-[#2E86E5]">
                    {d.toLocaleDateString('en-IN', { weekday: 'short' })}
                  </p>
                  <p className="text-[22px] font-bold leading-none text-[#1A120F]">{String(d.getDate()).padStart(2, '0')}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#6B6460]">{d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-[15px] font-bold text-[#1A120F]">{sub?.name}</h3>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1A120F] ring-1 ring-[#E6E4DF]">
                      {slot.maxMarks} M
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-semibold text-[#1C64B8]">{slot.startTime} – {slot.endTime} · {slot.roomNo}</p>
                  <p className="mt-0.5 truncate text-[11px] text-[#6B6460]">Invig: {inv?.name || 'TBA'} · {slot.instructions}</p>
                </div>
                {canEdit && (
                  <div className="no-print flex flex-col gap-1">
                    <button onClick={() => onEditSlot?.(slot)} className="rounded p-1 text-[#6B6460] hover:bg-white"><Edit3 className="h-3.5 w-3.5" /></button>
                    <button onClick={() => onDeleteSlot?.(slot)} className="rounded p-1 text-[#C4314B] hover:bg-white"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#ECEAE5] pt-3 text-[11px] text-[#6B6460]">
          <span>Issued by Controller of Examinations ({school.examInchargeName})</span>
          <span className="font-semibold text-[#1A120F]">Principal: {school.principalName}</span>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 1: CHRONOLOGICAL TIMELINE (Vertical Left Date Spine + Paper Cards)
     ===================================================================== */
  if (tpl === 'modern-cards') {
    return (
      <div className="print-landscape w-full overflow-hidden rounded-[22px] border border-[#E6E4DF] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#1A120F] px-7 py-5 text-white">
          <div className="flex items-center gap-3.5">
            <img src={crest} alt="Crest" className="h-12 w-12 rounded-xl bg-white p-1" />
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#6DB6F4]">
                Examination Timeline · Session {sessionName}
              </p>
              <h2 className="text-[20px] font-bold">{exam.name}</h2>
              <p className="text-[12px] text-white/70">{school.name} · Class {classSection.classLevel}–{classSection.section}</p>
            </div>
          </div>
          <span className="rounded-full bg-[#6DB6F4] px-4 py-1.5 text-[12px] font-bold text-[#0E2438]">
            {slots.length} Papers Scheduled
          </span>
        </div>

        <div className="p-6">
          <div className="relative space-y-3 border-l-2 border-[#6DB6F4] pl-6">
            {slots.map((slot) => {
              const sub = subjects.find((s) => s.id === slot.subjectId);
              const inv = users.find((u) => u.id === slot.invigilatorId);
              const d = new Date(slot.date);
              return (
                <div key={slot.id} className="print-keep relative flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E4DF] bg-[#FAF9F7] px-5 py-3.5">
                  <span className="absolute -left-[33px] h-3.5 w-3.5 rounded-full border-2 border-white bg-[#1A120F] ring-2 ring-[#6DB6F4]" />
                  <div className="flex items-center gap-4">
                    <div className="w-24 rounded-xl bg-white px-3 py-2 text-center ring-1 ring-[#E6E4DF]">
                      <p className="text-[10px] font-bold uppercase text-[#2E86E5]">
                        {d.toLocaleDateString('en-IN', { weekday: 'short' })}
                      </p>
                      <p className="text-[16px] font-extrabold text-[#1A120F]">
                        {d.getDate()} {d.toLocaleDateString('en-IN', { month: 'short' })}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-[15.5px] font-bold text-[#1A120F]">{sub?.name}</h3>
                      <p className="text-[11.5px] text-[#6B6460]">{slot.instructions}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5FE] px-3 py-1 text-[#1C64B8]">
                      <Clock className="h-3 w-3" /> {slot.startTime}–{slot.endTime}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[#1A120F] ring-1 ring-[#E6E4DF]">
                      <MapPin className="h-3 w-3" /> {slot.roomNo}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[#4A433E] ring-1 ring-[#E6E4DF]">
                      <User className="h-3 w-3" /> {inv?.name?.replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s*/, '') || 'TBA'}
                    </span>
                    <span className="rounded-full bg-[#1A120F] px-3 py-1 text-white">{slot.maxMarks} M</span>
                    {canEdit && (
                      <div className="no-print ml-1 flex gap-1">
                        <button onClick={() => onEditSlot?.(slot)} className="rounded-lg p-1 text-[#6B6460] hover:bg-white"><Edit3 className="h-3.5 w-3.5" /></button>
                        <button onClick={() => onDeleteSlot?.(slot)} className="rounded-lg p-1 text-[#C4314B] hover:bg-white"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 2: NOTICE BOARD POSTER (Bold 3-Column Giant-Date Tile Grid!)
     ===================================================================== */
  if (tpl === 'compact-hall-pass') {
    return (
      <div className="print-landscape w-full overflow-hidden rounded-2xl border-[4px] border-[#1A120F] bg-white p-5">
        <div className="mb-5 flex items-center justify-between border-b-[3px] border-[#1A120F] pb-4">
          <div className="flex items-center gap-4">
            <img src={crest} alt="Crest" className="h-14 w-14 object-contain" />
            <div>
              <h2 className="text-[26px] font-black uppercase leading-none tracking-tight text-[#1A120F]">
                EXAM DATE SHEET
              </h2>
              <p className="mt-1 text-[13px] font-bold text-[#4A433E]">{school.name} · {exam.name}</p>
            </div>
          </div>
          <div className="rounded-xl bg-[#1A120F] px-5 py-2.5 text-center text-white">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#6DB6F4]">Class / Section</p>
            <p className="text-[24px] font-black leading-none">{classSection.classLevel}–{classSection.section}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => {
            const sub = subjects.find((s) => s.id === slot.subjectId);
            const d = new Date(slot.date);
            return (
              <div key={slot.id} className="print-keep relative flex flex-col justify-between overflow-hidden rounded-xl border-2 border-[#1A120F] bg-white">
                <div className="flex items-center justify-between bg-[#1A120F] px-4 py-2 text-white">
                  <span className="text-[20px] font-black leading-none">
                    {String(d.getDate()).padStart(2, '0')} {d.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}
                  </span>
                  <span className="text-[11px] font-bold uppercase text-[#6DB6F4]">
                    {d.toLocaleDateString('en-IN', { weekday: 'long' })}
                  </span>
                </div>
                <div className="p-4">
                  <p className="text-[16px] font-extrabold leading-snug text-[#1A120F]">{sub?.name}</p>
                  <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#6B6460]">Code {sub?.code} · Max {slot.maxMarks} Marks</p>
                  <div className="mt-3 flex items-center justify-between border-t border-dashed border-[#CCC8C0] pt-2 text-[11.5px] font-bold">
                    <span>{slot.startTime}–{slot.endTime}</span>
                    <span>{slot.roomNo}</span>
                  </div>
                </div>
                {canEdit && (
                  <div className="no-print absolute right-2 top-11 flex gap-1">
                    <button onClick={() => onEditSlot?.(slot)} className="rounded bg-[#F5F4F2] p-1 text-[#1A120F]"><Edit3 className="h-3 w-3" /></button>
                    <button onClick={() => onDeleteSlot?.(slot)} className="rounded bg-[#FDF0F2] p-1 text-[#C4314B]"><Trash2 className="h-3 w-3" /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-5 border-t-2 border-[#1A120F] pt-3 text-center text-[11px] font-bold uppercase tracking-wider text-[#1A120F]">
          Report 20 mins before start · Uniform &amp; ID Card mandatory · Issued by Controller of Examinations ({school.examInchargeName})
        </p>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 3: OFFICIAL CIRCULAR LETTER (Letterhead + Memo Salutation + Rules Box)
     ===================================================================== */
  if (tpl === 'royal-circular') {
    return (
      <div className="print-landscape w-full overflow-hidden rounded-xl border-2 border-[#6D1A2B] bg-[#FFFDF9] p-7">
        {/* Formal Letterhead */}
        <div className="flex items-start justify-between gap-4 border-b-[3px] border-double border-[#6D1A2B] pb-4">
          <div className="flex items-center gap-3.5">
            <img src={crest} alt="Crest" className="h-16 w-16 object-contain" />
            <div>
              <h2 className="font-serif text-[22px] font-bold uppercase text-[#6D1A2B]">{school.name}</h2>
              <p className="text-[11px] text-[#5C534E]">{school.address}, {school.cityStatePin}</p>
              <p className="text-[11px] font-medium text-[#5C534E]">Ph: {school.phone} · Email: {school.email} · Aff.: {school.affiliationNo}</p>
            </div>
          </div>
          <div className="text-right font-serif text-[11.5px] text-[#6D1A2B]">
            <p className="font-bold">OFFICE OF THE CONTROLLER</p>
            <p>Ref: {school.schoolCode}/EX/{sessionName}</p>
            <p>Date: {formatDate(new Date().toISOString().slice(0, 10))}</p>
          </div>
        </div>

        {/* Memo Body */}
        <div className="my-4 text-[12.5px] leading-relaxed text-[#2F2A26]">
          <p className="font-serif text-[15px] font-bold uppercase underline decoration-[#C99A3B] underline-offset-4 text-[#6D1A2B]">
            Subject: Examination Date Sheet — {exam.name} (Class {classSection.classLevel}–{classSection.section})
          </p>
          <p className="mt-2.5">
            Dear Students &amp; Parents, please note the finalized schedule for <strong>{exam.name}</strong> for Academic Session <strong>{sessionName}</strong>. Candidates are advised to adhere strictly to reporting timings and hall instructions listed below.
          </p>
        </div>

        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="border-y-2 border-[#6D1A2B] bg-[#FBF5E8] text-[#6D1A2B]">
              <th className="px-3 py-2 text-left">S.No</th>
              <th className="px-3 py-2 text-left">Date</th>
              <th className="px-3 py-2 text-left">Subject (Code)</th>
              <th className="px-3 py-2 text-left">Timing</th>
              <th className="px-3 py-2 text-center">Max</th>
              <th className="px-3 py-2 text-left">Hall / Invigilator</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EADEC4]">
            {slots.map((slot, i) => {
              const sub = subjects.find((s) => s.id === slot.subjectId);
              const inv = users.find((u) => u.id === slot.invigilatorId);
              return (
                <tr key={slot.id}>
                  <td className="px-3 py-2 font-mono">{i + 1}</td>
                  <td className="px-3 py-2 font-semibold">{formatDate(slot.date)}</td>
                  <td className="px-3 py-2 font-serif font-semibold">{sub?.name} ({sub?.code})</td>
                  <td className="px-3 py-2">{slot.startTime} – {slot.endTime}</td>
                  <td className="px-3 py-2 text-center font-bold">{slot.maxMarks}</td>
                  <td className="px-3 py-2">{slot.roomNo} · {inv?.name || 'TBA'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Formal Note + Stamp Sign-Off */}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-lg rounded-lg border border-[#E5D1A4] bg-[#FBF5E8] px-4 py-3 text-[11px] text-[#5C4930]">
            <p className="font-bold uppercase text-[#6D1A2B]">Important Code of Conduct</p>
            <p className="mt-1">• No re-test will be conducted for unexcused absence.</p>
            <p>• Bring transparent pouch, geometry box &amp; valid ID card.</p>
          </div>
          <div className="text-right font-serif text-[12px]">
            <p className="font-semibold text-[#6D1A2B]">By Order of the Principal,</p>
            <div className="my-5 ml-auto w-40 border-b border-[#6D1A2B]" />
            <p className="font-bold text-[#1A120F]">{school.principalName}</p>
            <p className="text-[10.5px] text-[#6B6460]">Principal · {school.name}</p>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 4: OFFICIAL EXAM REGISTER (Full-Width Bordered Table)
     ===================================================================== */
  return (
    <div className="print-landscape w-full overflow-hidden rounded-2xl border border-[#D7D4CE] bg-white">
      <div className="flex items-center justify-between gap-4 bg-[#1A120F] px-6 py-4 text-white">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white p-1">
          <img src={crest} alt="School Crest" className="h-full w-full object-contain" />
        </div>
        <div className="flex-1 text-center">
          <h2 className="text-[19px] font-bold uppercase tracking-wide">{school.name}</h2>
          <p className="text-[11px] text-white/75">{school.address}, {school.cityStatePin} · Aff.: {school.affiliationNo} · Ph: {school.phone}</p>
          <p className="mt-0.5 text-[13px] font-semibold">EXAMINATION DATE SHEET — {exam.name}</p>
        </div>
        <div className="text-right text-[11.5px]">
          <p className="text-white/70">Session {sessionName}</p>
          <p className="font-bold">Class {classSection.classLevel}–{classSection.section}</p>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <table className="w-full border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="bg-[#F4F3F0] text-[#1A120F]">
              <th className="border border-[#DDDAD4] px-3 py-2.5 font-semibold">Date &amp; Day</th>
              <th className="border border-[#DDDAD4] px-3 py-2.5 font-semibold">Timing</th>
              <th className="border border-[#DDDAD4] px-3 py-2.5 font-semibold">Subject &amp; Code</th>
              <th className="border border-[#DDDAD4] px-2.5 py-2.5 text-center font-semibold">Max</th>
              <th className="border border-[#DDDAD4] px-3 py-2.5 font-semibold">Room &amp; Invigilator</th>
              <th className="border border-[#DDDAD4] px-3 py-2.5 font-semibold">Instructions</th>
              {canEdit && <th className="no-print border border-[#DDDAD4] px-3 py-2.5 text-right font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => {
              const sub = subjects.find((s) => s.id === slot.subjectId);
              const inv = users.find((u) => u.id === slot.invigilatorId);
              const day = new Date(slot.date).toLocaleDateString('en-IN', { weekday: 'short' });
              return (
                <tr key={slot.id} className="even:bg-[#FAF9F7]">
                  <td className="border border-[#DDDAD4] px-3 py-2.5">
                    <p className="font-semibold text-[#1A120F]">{formatDate(slot.date)}</p>
                    <p className="text-[11px] text-[#6B6460]">{day}</p>
                  </td>
                  <td className="border border-[#DDDAD4] px-3 py-2.5">
                    <p className="font-semibold text-[#2E86E5]">{slot.startTime} – {slot.endTime}</p>
                    <p className="text-[11px] text-[#6B6460]">{slot.durationMin} mins</p>
                  </td>
                  <td className="border border-[#DDDAD4] px-3 py-2.5">
                    <p className="font-semibold text-[#1A120F]">{sub?.name}</p>
                    <p className="font-mono text-[10.5px] text-[#6B6460]">Code {sub?.code}</p>
                  </td>
                  <td className="border border-[#DDDAD4] px-2.5 py-2.5 text-center font-bold">{slot.maxMarks}</td>
                  <td className="border border-[#DDDAD4] px-3 py-2.5">
                    <p className="font-medium">{slot.roomNo}</p>
                    <p className="text-[11px] text-[#6B6460]">{inv?.name || 'TBA'}</p>
                  </td>
                  <td className="border border-[#DDDAD4] px-3 py-2.5 text-[11.5px] text-[#57504C]">{slot.instructions}</td>
                  {canEdit && (
                    <td className="no-print border border-[#DDDAD4] px-3 py-2.5 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => onEditSlot?.(slot)} className="rounded-lg p-1.5 text-[#6B6460] hover:bg-[#EBF5FE]"><Edit3 className="h-3.5 w-3.5" /></button>
                        <button onClick={() => onDeleteSlot?.(slot)} className="rounded-lg p-1.5 text-[#C4314B] hover:bg-[#FDF0F2]"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-6 border-t border-[#ECEAE5] bg-[#FAF9F7] px-6 py-4 text-[11px]">
        <div className="max-w-lg text-[#57504C]">
          <p className="font-bold uppercase text-[#1A120F]">General Instructions</p>
          <p>1. Report 20 minutes early in uniform with ID card. 2. No smartwatches or electronic devices permitted.</p>
        </div>
        <div className="flex gap-10 pt-3 text-center">
          <div><div className="mb-1 w-32 border-b border-[#6B6460]" /><p className="font-bold">Exam In-charge</p></div>
          <div><div className="mb-1 w-32 border-b border-[#6B6460]" /><p className="font-bold">Principal</p></div>
        </div>
      </div>
    </div>
  );
};
