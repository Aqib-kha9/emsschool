import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import type { CoScholasticEntry, ReportCardTemplateId, SchoolProfile } from '../../types/ems';
import type { StudentConsolidatedReport, StudentExamReport } from '../../utils/calculations';
import { formatDate, getSchoolCrestSvg } from '../../utils/helpers';

export const REPORT_CARD_TEMPLATE_META: { id: ReportCardTemplateId; name: string; desc: string; swatch: string }[] = [
  { id: 'bw-ink-saver', name: 'Normal Office (B&W)', desc: 'Ink-saver pure white everyday school print layout for bulk batches', swatch: 'bg-[#FFFFFF] ring-1 ring-[#1A120F]' },
  { id: 'classic-cbse', name: 'Classic CBSE Grid', desc: 'Full formal bordered board register with term-wise breakdown columns', swatch: 'bg-[#2D3142]' },
  { id: 'modern-nordic-split', name: 'Modern Minimal Clean', desc: 'Airy white canvas, thin sky bar & giant percentage header display', swatch: 'bg-[#DCEEFD]' },
  { id: 'modern-minimal', name: 'Modern Bento Bars', desc: 'Asymmetric dark hero, 4-stat bento strip & sky-blue progress bars', swatch: 'bg-[#6DB6F4]' },
  { id: 'emerald-academic', name: 'Scholar 2-Column Magazine', desc: 'Left profile sidebar with donut gauge + right structured scorecard', swatch: 'bg-[#0F5132]' },
  { id: 'royal-gold', name: 'Royal Diploma Transcript', desc: 'Centered crest, watermark, clean ruled lines & circular gold seal', swatch: 'bg-[#6D1A2B]' },
];

interface Props {
  school: SchoolProfile;
  sessionName: string;
  examTitle: string;
  report: StudentExamReport | StudentConsolidatedReport;
  isConsolidated: boolean;
  coScholastic?: CoScholasticEntry;
  templateOverride?: ReportCardTemplateId;
}

const getSubRows = (report: StudentExamReport | StudentConsolidatedReport, isConsolidated: boolean) => {
  if (!isConsolidated) {
    return (report as StudentExamReport).subjects.map((sub) => {
      const extra = (sub.practicalObt ?? 0) + (sub.internalObt ?? 0) + (sub.maObt ?? 0) + (sub.portfolioObt ?? 0) + (sub.seObt ?? 0);
      const extraMax = sub.practicalMax + sub.internalMax;
      return {
        id: sub.subject.id,
        code: sub.subject.code,
        name: sub.subject.name,
        isSkill: sub.subject.isSkill,
        theory: sub.theoryMax > 0 ? `${sub.theoryObt ?? '—'}/${sub.theoryMax}` : '—',
        pract: extraMax > 0 ? `${extra}/${extraMax}` : '—',
        obtained: sub.obtained,
        max: sub.maxMarks,
        pct: sub.percentage,
        grade: sub.grade,
        passed: sub.passed,
        status: sub.statusText,
      };
    });
  }
  return (report as StudentConsolidatedReport).subjects.map((sub) => ({
    id: sub.subject.id,
    code: sub.subject.code,
    name: sub.subject.name,
    isSkill: sub.subject.isSkill,
    theory: `${sub.theoryObt}/${sub.theoryMax}`,
    pract: `${sub.practicalObt}/${sub.practicalMax}`,
    obtained: sub.finalObtained,
    max: sub.finalMax,
    pct: sub.percentage,
    grade: sub.grade,
    passed: sub.passed,
    status: sub.statusText,
  }));
};

const getCoItems = (cg: string, co?: CoScholasticEntry) => {
  if (!co) return [];
  return cg === 'XI-XII'
    ? [
        { label: 'General Studies', val: co.generalStudies },
        { label: 'Health & PE', val: co.healthPE },
        { label: 'SEWA', val: co.workExperienceSEWA },
        { label: 'Discipline', val: co.discipline },
      ]
    : [
        { label: 'Art Education', val: co.artEducation },
        { label: 'Health & PE', val: co.healthPE },
        { label: 'Games / Work Exp', val: co.workExperienceSEWA },
        { label: 'Discipline', val: co.discipline },
      ];
};

export const ReportCardSheet: React.FC<Props> = ({
  school,
  sessionName,
  examTitle,
  report,
  isConsolidated,
  coScholastic,
  templateOverride,
}) => {
  const s = report.student;
  const cg = report.classSection.classGroup;
  const crest = school.logoDataUrl || getSchoolCrestSvg(school.logoPreset);
  const tpl: ReportCardTemplateId = templateOverride || school.reportCardTemplate || 'modern-minimal';
  const rows = getSubRows(report, isConsolidated);
  const coItems = getCoItems(cg, coScholastic);

  /* =====================================================================
     LAYOUT 0: NORMAL OFFICE B&W / INK-SAVER (Everyday Bulk School Print!)
     ===================================================================== */
  if (tpl === 'bw-ink-saver') {
    return (
      <div className="report-card-page mx-auto w-full max-w-[840px] border border-[#000000] bg-white p-5 text-[#000000]">
        {/* Simple Normal Centered School Header (ZERO ink-heavy color fills) */}
        <div className="flex items-center justify-between gap-4 border-b border-[#000000] pb-3">
          <img src={crest} alt="Logo" className="h-14 w-14 shrink-0 object-contain grayscale" />
          <div className="flex-1 text-center">
            <h1 className="text-[19px] font-bold uppercase tracking-wide">{school.name}</h1>
            <p className="text-[10.5px]">{school.address}, {school.cityStatePin} · Ph: {school.phone}</p>
            <p className="text-[10px]">Affiliation No.: {school.affiliationNo} | School Code: {school.schoolCode}</p>
            <p className="mt-1 text-[12px] font-bold underline underline-offset-2">{examTitle} ({sessionName})</p>
          </div>
          {school.showStudentPhoto ? (
            <img src={s.photoDataUrl} alt={s.name} className="h-[74px] w-[64px] shrink-0 border border-[#000000] object-cover grayscale" />
          ) : (
            <div className="w-14 shrink-0" />
          )}
        </div>

        {/* Simple Biodata */}
        <div className="my-3 grid grid-cols-2 gap-x-8 gap-y-1 text-[11.5px]">
          <p><strong>Student Name:</strong> {s.name}</p>
          <p><strong>Class &amp; Section:</strong> {s.classLevel} – {s.section} {s.stream !== 'General' ? `(${s.stream})` : ''}</p>
          <p><strong>Admission No.:</strong> {s.admissionNo}</p>
          <p><strong>Roll No.:</strong> {s.rollNo}</p>
          <p><strong>Father&apos;s Name:</strong> {s.fatherName}</p>
          {school.showDob && <p><strong>Date of Birth:</strong> {formatDate(s.dob)}</p>}
          {school.showMotherName && <p><strong>Mother&apos;s Name:</strong> {s.motherName}</p>}
          <p><strong>Contact:</strong> {s.guardianPhone}</p>
        </div>

        {/* Crisp B&W Table */}
        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr>
              <th className="border border-[#000000] px-2 py-1.5 text-left">S.No</th>
              <th className="border border-[#000000] px-2.5 py-1.5 text-left">Subject</th>
              <th className="border border-[#000000] px-2 py-1.5 text-center">Theory</th>
              <th className="border border-[#000000] px-2 py-1.5 text-center">Pract / IA</th>
              <th className="border border-[#000000] px-2 py-1.5 text-center">Total</th>
              <th className="border border-[#000000] px-2 py-1.5 text-center">Max</th>
              <th className="border border-[#000000] px-2 py-1.5 text-center">Grade</th>
              <th className="border border-[#000000] px-2 py-1.5 text-center">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td className="border border-[#000000] px-2 py-1.5 text-center">{i + 1}</td>
                <td className="border border-[#000000] px-2.5 py-1.5 font-medium">{r.name} ({r.code})</td>
                <td className="border border-[#000000] px-2 py-1.5 text-center">{r.theory}</td>
                <td className="border border-[#000000] px-2 py-1.5 text-center">{r.pract}</td>
                <td className="border border-[#000000] px-2 py-1.5 text-center font-bold">{r.obtained}</td>
                <td className="border border-[#000000] px-2 py-1.5 text-center">{r.max}</td>
                <td className="border border-[#000000] px-2 py-1.5 text-center font-bold">{r.grade}</td>
                <td className="border border-[#000000] px-2 py-1.5 text-center">{r.status}</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td colSpan={4} className="border border-[#000000] px-2.5 py-1.5 text-right">GRAND TOTAL</td>
              <td className="border border-[#000000] px-2 py-1.5 text-center">{report.totalObtained}</td>
              <td className="border border-[#000000] px-2 py-1.5 text-center">{report.totalMax}</td>
              <td className="border border-[#000000] px-2 py-1.5 text-center">{report.overallGrade}</td>
              <td className="border border-[#000000] px-2 py-1.5 text-center">{report.percentage}%</td>
            </tr>
          </tbody>
        </table>

        {coItems.length > 0 && (
          <div className="mt-3 flex flex-wrap justify-between border border-[#000000] px-3 py-1.5 text-[11px]">
            {coItems.map((c) => <span key={c.label}><strong>{c.label}:</strong> {c.val}</span>)}
          </div>
        )}

        <div className="mt-3 border border-[#000000] px-3 py-2 text-[11px]">
          <strong>Result Status:</strong> {report.resultStatus} &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Remarks:</strong> {coScholastic?.teacherRemark || 'Satisfactory performance.'}
        </div>

        <div className="mt-10 grid grid-cols-3 gap-6 text-center text-[11px]">
          <div><div className="mx-auto mb-1 w-32 border-b border-[#000000]" />Class Teacher</div>
          <div><div className="mx-auto mb-1 w-32 border-b border-[#000000]" />Exam In-charge</div>
          <div><div className="mx-auto mb-1 w-32 border-b border-[#000000]" />Principal</div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 0B: MODERN MINIMAL CLEAN (Thin Sky Rule + Giant % Stat Header!)
     ===================================================================== */
  if (tpl === 'modern-nordic-split') {
    return (
      <div className="report-card-page mx-auto w-full max-w-[840px] overflow-hidden rounded-2xl border border-[#E6E4DF] border-t-[5px] border-t-[#6DB6F4] bg-white p-7 text-[#1A120F]">
        {/* Airy White Masthead + Giant Percentage Right */}
        <div className="flex items-start justify-between gap-6 border-b border-[#ECEAE5] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <img src={crest} alt="Logo" className="h-9 w-9 object-contain" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E86E5]">{school.name}</span>
            </div>
            <h1 className="pt-2 text-[30px] font-bold leading-none tracking-tight text-[#1A120F]">{s.name}</h1>
            <p className="text-[12px] text-[#6B6460]">
              {examTitle} · Session {sessionName} · Class {s.classLevel}–{s.section}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[42px] font-light leading-none tracking-tight text-[#1A120F]">
                {report.percentage}<span className="text-[20px] font-semibold text-[#6DB6F4]">%</span>
              </p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#6B6460]">
                Grade {report.overallGrade} · <span className={report.resultStatus === 'PASS' ? 'text-[#15846F]' : 'text-[#C4314B]'}>{report.resultStatus}</span>
              </p>
            </div>
            {school.showStudentPhoto && (
              <img src={s.photoDataUrl} alt={s.name} className="h-20 w-18 rounded-xl object-cover ring-1 ring-[#E6E4DF]" />
            )}
          </div>
        </div>

        {/* Minimal Pill Biodata Row */}
        <div className="my-4 flex flex-wrap gap-2 text-[11px] font-medium text-[#4A433E]">
          <span className="rounded-full bg-[#F5F4F2] px-3 py-1">Adm No: <strong className="font-mono text-[#1A120F]">{s.admissionNo}</strong></span>
          <span className="rounded-full bg-[#F5F4F2] px-3 py-1">Roll: <strong className="font-mono text-[#1A120F]">{s.rollNo}</strong></span>
          <span className="rounded-full bg-[#F5F4F2] px-3 py-1">Father: <strong className="text-[#1A120F]">{s.fatherName}</strong></span>
          {school.showDob && <span className="rounded-full bg-[#F5F4F2] px-3 py-1">DOB: <strong className="text-[#1A120F]">{formatDate(s.dob)}</strong></span>}
          <span className="rounded-full bg-[#F5F4F2] px-3 py-1">Total: <strong className="text-[#1A120F]">{report.totalObtained}/{report.totalMax}</strong></span>
        </div>

        {/* Ultra-Clean Zebra Scorecard */}
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="border-b border-[#1A120F] text-[10.5px] font-bold uppercase tracking-wider text-[#6B6460]">
              <th className="py-2.5 pl-3 text-left">Subject</th>
              <th className="py-2.5 text-center">Theory</th>
              <th className="py-2.5 text-center">Pract / IA</th>
              <th className="py-2.5 text-center">Obtained</th>
              <th className="py-2.5 text-center">Grade</th>
              <th className="py-2.5 pr-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className={i % 2 === 1 ? 'bg-[#F8F7F5]' : ''}>
                <td className="py-2.5 pl-3 font-semibold text-[#1A120F]">{r.name}</td>
                <td className="py-2.5 text-center text-[#57504C]">{r.theory}</td>
                <td className="py-2.5 text-center text-[#57504C]">{r.pract}</td>
                <td className="py-2.5 text-center font-bold text-[#1A120F]">{r.obtained}<span className="text-[11px] font-normal text-[#8E8782]">/{r.max}</span></td>
                <td className="py-2.5 text-center font-bold text-[#2E86E5]">{r.grade}</td>
                <td className="py-2.5 pr-3 text-right">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                    <span className={`h-2 w-2 rounded-full ${r.passed ? 'bg-[#15846F]' : 'bg-[#C4314B]'}`} />
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Co-Scholastic + Remarks Row */}
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#ECEAE5] pt-4 text-[11.5px]">
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6B6460]">Co-Scholastic Areas</p>
            <div className="grid grid-cols-2 gap-y-1 text-[#3E3834]">
              {coItems.map((c) => <span key={c.label}>{c.label}: <strong>{c.val}</strong></span>)}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6B6460]">Class Teacher Note</p>
            <p className="leading-snug text-[#4A433E]">{coScholastic?.teacherRemark || 'Maintains steady academic progress and good discipline.'}</p>
          </div>
        </div>

        {/* Clean Signature Line */}
        <div className="mt-9 flex items-end justify-between text-[11px]">
          <div><div className="mb-1 w-32 border-b border-[#C5C1BA]" /><span className="font-semibold">Class Teacher</span></div>
          <div><div className="mb-1 w-32 border-b border-[#C5C1BA]" /><span className="font-semibold">Exam In-charge</span></div>
          <div className="text-right"><div className="mb-1 ml-auto w-32 border-b border-[#C5C1BA]" /><span className="font-semibold">Principal ({school.principalName})</span></div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 1: MODERN BENTO BARS (Asymmetric Hero + KPI Strip + Progress Bars)
     ===================================================================== */
  if (tpl === 'modern-minimal') {
    return (
      <div className="report-card-page mx-auto w-full max-w-[840px] overflow-hidden rounded-[22px] border border-[#E6E4DF] bg-white shadow-sm">
        {/* Asymmetric Dark Espresso Hero Header */}
        <div className="flex items-center justify-between gap-5 bg-[#1A120F] px-7 py-6 text-white">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <img src={crest} alt="Crest" className="h-11 w-11 rounded-xl bg-white p-1 object-contain" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6DB6F4]">
                  {examTitle} · AY {sessionName}
                </p>
                <h1 className="text-[18px] font-bold leading-tight">{school.name}</h1>
              </div>
            </div>
            <div className="mt-4">
              <h2 className="text-[28px] font-bold leading-none tracking-tight">{s.name}</h2>
              <p className="mt-1.5 text-[12px] text-white/70">
                Class {s.classLevel}–{s.section} {s.stream !== 'General' ? `(${s.stream})` : ''} &nbsp;·&nbsp; Roll <span className="font-mono font-semibold text-white">{s.rollNo}</span> &nbsp;·&nbsp; {s.admissionNo}
              </p>
            </div>
          </div>
          {school.showStudentPhoto && (
            <img src={s.photoDataUrl} alt={s.name} className="h-[108px] w-[96px] shrink-0 rounded-2xl border-2 border-[#6DB6F4] object-cover" />
          )}
        </div>

        <div className="space-y-5 p-6">
          {/* 4-Card Bento KPI Strip */}
          <div className="grid grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#F5F4F2] p-3.5">
              <p className="text-[10.5px] font-semibold uppercase text-[#6B6460]">Grand Total</p>
              <p className="mt-1 text-[20px] font-bold text-[#1A120F]">{report.totalObtained}<span className="text-[12px] font-medium text-[#7D7570]">/{report.totalMax}</span></p>
            </div>
            <div className="rounded-2xl bg-[#EBF5FE] p-3.5">
              <p className="text-[10.5px] font-semibold uppercase text-[#1C64B8]">Percentage</p>
              <p className="mt-1 text-[20px] font-bold text-[#1C64B8]">{report.percentage}%</p>
            </div>
            <div className="rounded-2xl bg-[#F5F4F2] p-3.5">
              <p className="text-[10.5px] font-semibold uppercase text-[#6B6460]">Overall Grade</p>
              <p className="mt-1 text-[20px] font-bold text-[#1A120F]">{report.overallGrade}</p>
            </div>
            <div className={`rounded-2xl p-3.5 ${report.resultStatus === 'PASS' ? 'bg-[#EBF8F5]' : 'bg-[#FDF0F2]'}`}>
              <p className="text-[10.5px] font-semibold uppercase text-[#6B6460]">Result</p>
              <p className={`mt-1 text-[16px] font-extrabold ${report.resultStatus === 'PASS' ? 'text-[#15846F]' : 'text-[#C4314B]'}`}>
                {report.resultStatus}
              </p>
            </div>
          </div>

          {/* Borderless Progress-Bar Subject Breakdown */}
          <div>
            <div className="mb-2 flex items-center justify-between px-1 text-[10.5px] font-bold uppercase tracking-wider text-[#7D7570]">
              <span>Subject Performance</span>
              <span>Score · Grade</span>
            </div>
            <div className="divide-y divide-[#EFECE8] rounded-2xl border border-[#ECEAE5] px-4">
              {rows.map((r) => (
                <div key={r.id} className="grid grid-cols-[1.4fr_1.4fr_105px_64px] items-center gap-3 py-3 text-[12px]">
                  <div>
                    <p className="font-bold text-[#1A120F]">{r.name}</p>
                    <p className="text-[10.5px] text-[#7D7570]">Th {r.theory} · Pr/IA {r.pract}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#ECEAE5]">
                      <div
                        className={`h-full rounded-full ${r.passed ? 'bg-[#6DB6F4]' : 'bg-[#C4314B]'}`}
                        style={{ width: `${Math.max(4, Math.min(100, r.pct))}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right font-semibold text-[#1A120F]">
                    {r.obtained}/{r.max}
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${r.passed ? 'bg-[#1A120F] text-white' : 'bg-[#FDF0F2] text-[#C4314B]'}`}>
                      {r.grade}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2-Column Info + Co-Scholastic Pills */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F8F7F5] p-4 text-[11.5px]">
              <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-[#6B6460]">Student Details</p>
              <div className="space-y-1 text-[#3E3834]">
                <p><span className="text-[#7D7570]">Father:</span> <strong>{s.fatherName}</strong></p>
                {school.showMotherName && <p><span className="text-[#7D7570]">Mother:</span> <strong>{s.motherName}</strong></p>}
                {school.showDob && <p><span className="text-[#7D7570]">DOB:</span> <strong>{formatDate(s.dob)}</strong></p>}
                <p><span className="text-[#7D7570]">Contact:</span> <strong>{s.guardianPhone}</strong></p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F4F9FE] p-4 text-[11.5px]">
              <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-[#1C64B8]">Co-Scholastic &amp; Remarks</p>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {coItems.map((c) => (
                  <span key={c.label} className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1A120F] ring-1 ring-[#CFE5FB]">
                    {c.label}: <strong className="text-[#1C64B8]">{c.val}</strong>
                  </span>
                ))}
              </div>
              <p className="text-[11px] leading-snug text-[#4A433E]">
                {coScholastic?.teacherRemark || 'Consistent effort and active participation.'}
              </p>
            </div>
          </div>

          {/* Minimal Bottom Signatures */}
          <div className="flex items-end justify-between border-t border-[#EFECE8] pt-8 text-center text-[11px]">
            <div>
              <div className="mb-1 w-36 border-b border-[#1A120F]" />
              <p className="font-bold">Class Teacher</p>
            </div>
            <div>
              <div className="mb-1 w-36 border-b border-[#1A120F]" />
              <p className="font-bold">Exam In-charge</p>
              <p className="text-[10px] text-[#7D7570]">{school.examInchargeName}</p>
            </div>
            <div>
              <div className="mb-1 w-36 border-b border-[#1A120F]" />
              <p className="font-bold">Principal</p>
              <p className="text-[10px] text-[#7D7570]">{school.principalName}</p>
            </div>
          </div>
          <p className="text-center text-[9.5px] text-[#7D7570]">{school.affiliationNo} · {school.address}, {school.cityStatePin}</p>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 2: ROYAL DIPLOMA TRANSCRIPT (Centered Crest, Watermark, Ruled Lines, Gold Seal)
     ===================================================================== */
  if (tpl === 'royal-gold') {
    return (
      <div className="report-card-page mx-auto w-full max-w-[840px] rounded-xl border-[6px] border-[#6D1A2B] bg-[#FFFDF8] p-2 shadow-sm">
        <div className="relative overflow-hidden rounded-lg border-2 border-[#C99A3B] px-8 py-7 text-[#1A120F]">
          {/* Subtle Center Watermark Crest */}
          <img
            src={crest}
            alt=""
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 opacity-[0.045]"
          />

          <div className="relative z-10">
            {/* Centered Prestige Header */}
            <div className="text-center">
              <img src={crest} alt="Crest" className="mx-auto mb-2.5 h-20 w-20 object-contain" />
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#9E7621]">{school.boardLine}</p>
              <h1 className="mt-1 font-serif text-[25px] font-bold uppercase tracking-wide text-[#6D1A2B]">{school.name}</h1>
              <p className="text-[11px] text-[#5C534E]">{school.address}, {school.cityStatePin} · Affiliation: {school.affiliationNo}</p>
              <div className="mx-auto my-3 h-[1.5px] w-48 bg-gradient-to-r from-transparent via-[#C99A3B] to-transparent" />
              <p className="font-serif text-[15px] font-semibold italic text-[#6D1A2B]">
                Official Academic Transcript — {examTitle} ({sessionName})
              </p>
            </div>

            {/* Citation Row with Photo */}
            <div className="my-5 flex items-center justify-between gap-5 border-y border-[#E6D4B3] py-3.5 text-[12px]">
              <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-1.5">
                <p><span className="text-[#7D7168]">Candidate:</span> <strong className="font-serif text-[14px] text-[#1A120F]">{s.name}</strong></p>
                <p><span className="text-[#7D7168]">Class &amp; Section:</span> <strong>{s.classLevel} – {s.section}</strong></p>
                <p><span className="text-[#7D7168]">Admission No:</span> <strong className="font-mono">{s.admissionNo}</strong></p>
                <p><span className="text-[#7D7168]">Roll Number:</span> <strong className="font-mono">{s.rollNo}</strong></p>
                <p><span className="text-[#7D7168]">Father&apos;s Name:</span> <strong>{s.fatherName}</strong></p>
                {school.showDob && <p><span className="text-[#7D7168]">Date of Birth:</span> <strong>{formatDate(s.dob)}</strong></p>}
              </div>
              {school.showStudentPhoto && (
                <img src={s.photoDataUrl} alt={s.name} className="h-20 w-18 rounded border-2 border-[#C99A3B] object-cover" />
              )}
            </div>

            {/* Minimal Hairline Transcript Table (NO vertical boxes!) */}
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b-2 border-[#6D1A2B] text-[10.5px] uppercase tracking-wider text-[#6D1A2B]">
                  <th className="py-2 text-left">Course Code</th>
                  <th className="py-2 text-left">Subject Title</th>
                  <th className="py-2 text-center">Theory</th>
                  <th className="py-2 text-center">Pract / IA</th>
                  <th className="py-2 text-center">Score</th>
                  <th className="py-2 text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADEC4]">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 font-mono text-[11px] text-[#7D7168]">{r.code}</td>
                    <td className="py-2.5 font-serif text-[13px] font-semibold text-[#1A120F]">{r.name}</td>
                    <td className="py-2.5 text-center text-[#4A433E]">{r.theory}</td>
                    <td className="py-2.5 text-center text-[#4A433E]">{r.pract}</td>
                    <td className="py-2.5 text-center font-bold">{r.obtained} / {r.max}</td>
                    <td className="py-2.5 text-right font-serif text-[13px] font-bold text-[#6D1A2B]">{r.grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Bottom Summary + Ornate Circular Gold Seal */}
            <div className="mt-6 flex items-center justify-between gap-6 border-t-2 border-[#6D1A2B] pt-4">
              <div className="space-y-1 text-[12px]">
                <p>Aggregate Marks: <strong className="text-[14px]">{report.totalObtained} / {report.totalMax}</strong></p>
                <p>Final Standing: <strong className="font-serif text-[14px] text-[#6D1A2B]">{report.resultStatus}</strong></p>
                <p className="pt-1 text-[11px] italic text-[#5C534E]">
                  &ldquo;{coScholastic?.teacherRemark || 'Awarded for commendable academic diligence.'}&rdquo;
                </p>
              </div>
              <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-[3px] border-[#C99A3B] bg-[#FBF2DC] text-center shadow-inner">
                <span className="text-[9px] font-bold uppercase tracking-widest text-[#6D1A2B]">Grade {report.overallGrade}</span>
                <span className="font-serif text-[22px] font-extrabold leading-tight text-[#6D1A2B]">{report.percentage}%</span>
                <span className="text-[8.5px] font-semibold uppercase text-[#9E7621]">Official Seal</span>
              </div>
            </div>

            {/* Co-Scholastic Inline Line */}
            {coItems.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-between gap-2 border-y border-[#EADEC4] py-2 text-[11px]">
                {coItems.map((c) => (
                  <span key={c.label}><strong>{c.label}:</strong> {c.val}</span>
                ))}
              </div>
            )}

            {/* Signatures */}
            <div className="mt-10 grid grid-cols-3 gap-6 text-center text-[11.5px]">
              <div>
                <div className="mx-auto mb-1.5 w-36 border-b border-[#6D1A2B]" />
                <p className="font-serif font-bold text-[#6D1A2B]">Class Teacher</p>
              </div>
              <div>
                <div className="mx-auto mb-1.5 w-36 border-b border-[#6D1A2B]" />
                <p className="font-serif font-bold text-[#6D1A2B]">Controller of Exams</p>
                <p className="text-[10px] text-[#7D7168]">{school.examInchargeName}</p>
              </div>
              <div>
                <div className="mx-auto mb-1.5 w-36 border-b border-[#6D1A2B]" />
                <p className="font-serif font-bold text-[#6D1A2B]">Principal</p>
                <p className="text-[10px] text-[#7D7168]">{school.principalName}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 3: EMERALD SCHOLAR (2-Column Magazine with Donut Gauge Sidebar!)
     ===================================================================== */
  if (tpl === 'emerald-academic') {
    const r = 38;
    const circ = 2 * Math.PI * r;
    const offset = circ - (Math.min(100, report.percentage) / 100) * circ;
    return (
      <div className="report-card-page mx-auto w-full max-w-[840px] overflow-hidden rounded-2xl border border-[#C6E2D4] bg-white shadow-sm">
        <div className="grid grid-cols-12">
          {/* LEFT SIDEBAR COLUMN (Deep Emerald Profile & Donut Gauge) */}
          <div className="col-span-4 flex flex-col justify-between bg-[#0F5132] p-5 text-white">
            <div>
              <div className="flex items-center gap-2.5">
                <img src={crest} alt="Crest" className="h-10 w-10 rounded-lg bg-white p-0.5 object-contain" />
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#B3E2CA]">Session {sessionName}</p>
                  <p className="truncate text-[12px] font-bold">{school.affiliationNo}</p>
                </div>
              </div>

              {school.showStudentPhoto && (
                <img src={s.photoDataUrl} alt={s.name} className="mt-5 h-28 w-full rounded-xl border-2 border-[#B3E2CA]/60 object-cover" />
              )}
              <h2 className="mt-3 text-[18px] font-bold leading-tight">{s.name}</h2>
              <p className="text-[11.5px] text-[#B3E2CA]">Class {s.classLevel}–{s.section} · Roll {s.rollNo}</p>

              {/* Circular Percentage Donut Gauge */}
              <div className="my-5 flex flex-col items-center rounded-2xl bg-white/10 py-4">
                <div className="relative flex h-[96px] w-[96px] items-center justify-center">
                  <svg className="h-[96px] w-[96px] -rotate-90" viewBox="0 0 96 96">
                    <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" />
                    <circle
                      cx="48"
                      cy="48"
                      r={r}
                      fill="none"
                      stroke="#7AE5B5"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={offset}
                    />
                  </svg>
                  <div className="absolute text-center">
                    <p className="text-[17px] font-extrabold leading-none">{report.percentage}%</p>
                    <p className="mt-0.5 text-[9px] uppercase text-[#B3E2CA]">Grade {report.overallGrade}</p>
                  </div>
                </div>
                <span className="mt-2 rounded-full bg-[#7AE5B5] px-3 py-0.5 text-[10.5px] font-extrabold text-[#0A3622]">
                  {report.resultStatus}
                </span>
              </div>

              {/* Personal Info List */}
              <div className="space-y-1.5 text-[11px] text-white/85">
                <p><span className="text-[#B3E2CA]">Adm No:</span> <strong>{s.admissionNo}</strong></p>
                <p><span className="text-[#B3E2CA]">Father:</span> <strong>{s.fatherName}</strong></p>
                {school.showMotherName && <p><span className="text-[#B3E2CA]">Mother:</span> <strong>{s.motherName}</strong></p>}
                {school.showDob && <p><span className="text-[#B3E2CA]">DOB:</span> <strong>{formatDate(s.dob)}</strong></p>}
                <p><span className="text-[#B3E2CA]">Phone:</span> <strong>{s.guardianPhone}</strong></p>
              </div>
            </div>

            <div className="mt-5 border-t border-white/15 pt-3">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#B3E2CA]">Co-Scholastic</p>
              <div className="space-y-1 text-[11px]">
                {coItems.map((c) => (
                  <div key={c.label} className="flex justify-between">
                    <span className="text-white/80">{c.label}</span>
                    <strong className="text-[#7AE5B5]">{c.val}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT WIDE COLUMN (School Masthead + Scorecard + Remarks) */}
          <div className="col-span-8 flex flex-col justify-between p-6">
            <div>
              <div className="border-b-2 border-[#0F5132] pb-3">
                <h1 className="text-[20px] font-extrabold uppercase tracking-tight text-[#0F5132]">{school.name}</h1>
                <p className="text-[11px] text-[#57635D]">{school.address}, {school.cityStatePin} · {school.phone}</p>
                <p className="mt-1 inline-block rounded-md bg-[#EBF7F1] px-2.5 py-0.5 text-[11px] font-bold text-[#0F5132]">
                  {examTitle}
                </p>
              </div>

              <div className="mt-4 space-y-2">
                {rows.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#DCECE4] bg-[#F8FCFA] px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold text-[#1A120F]">
                        {r.name} <span className="font-mono text-[10px] font-normal text-[#6B7771]">({r.code})</span>
                      </p>
                      <p className="text-[10.5px] text-[#5D6B64]">Theory {r.theory} · Practical/IA {r.pract}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[13px] font-extrabold text-[#1A120F]">{r.obtained}/{r.max}</span>
                      <span className="w-9 rounded-md bg-[#0F5132] py-0.5 text-center text-[11px] font-bold text-white">{r.grade}</span>
                      {r.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-[#0F5132]" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-[#C4314B]" />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#EBF7F1] px-4 py-3 text-[12.5px]">
                <span className="font-semibold text-[#0F5132]">Aggregate Score Obtained</span>
                <span className="text-[16px] font-extrabold text-[#0F5132]">{report.totalObtained} / {report.totalMax}</span>
              </div>

              <div className="mt-4 rounded-xl border border-dashed border-[#A6D3BC] bg-[#FCFDFC] p-3.5 text-[11.5px]">
                <p className="font-bold text-[#0F5132]">Teacher Observations &amp; Remarks</p>
                <p className="mt-1 text-[#4A5550]">{coScholastic?.teacherRemark || 'Shows commendable focus and steady growth.'}</p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#DCECE4] pt-6 text-center text-[11px]">
              <div>
                <div className="mx-auto mb-1 w-24 border-b border-[#0F5132]" />
                <p className="font-bold text-[#0F5132]">Class Teacher</p>
              </div>
              <div>
                <div className="mx-auto mb-1 w-24 border-b border-[#0F5132]" />
                <p className="font-bold text-[#0F5132]">Exam In-charge</p>
              </div>
              <div>
                <div className="mx-auto mb-1 w-24 border-b border-[#0F5132]" />
                <p className="font-bold text-[#0F5132]">Principal</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     LAYOUT 4: CLASSIC CBSE OFFICIAL (Full Formal Bordered Register + Term Columns)
     ===================================================================== */
  return (
    <div className="report-card-page mx-auto w-full max-w-[840px] rounded-xl border-2 border-[#2D3142] bg-white p-1.5 shadow-sm">
      <div className="rounded-lg border border-[#CFD4E3] p-5 text-[#1A120F]">
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#2D3142] pb-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#E2E5F0] bg-[#FAFBFD] p-1">
            <img src={crest} alt="School Logo" className="h-full w-full object-contain" />
          </div>
          <div className="flex-1 text-center">
            <h1 className="text-[21px] font-extrabold uppercase tracking-wide text-[#2D3142]">{school.name}</h1>
            <p className="text-[11px] font-semibold text-[#4A5068]">{school.boardLine}</p>
            <p className="text-[10.5px] text-[#6B6460]">{school.address}, {school.cityStatePin} · Ph: {school.phone}</p>
            <p className="text-[10.5px] font-medium text-[#6B6460]">
              Affiliation No: <strong>{school.affiliationNo}</strong> | School Code: <strong>{school.schoolCode}</strong>
            </p>
          </div>
          {school.showStudentPhoto ? (
            <img src={s.photoDataUrl} alt={s.name} className="h-[88px] w-[76px] shrink-0 rounded-lg border-2 border-[#D4D8E5] object-cover" />
          ) : (
            <div className="w-16 shrink-0" />
          )}
        </div>

        <div className="my-3 rounded-md bg-[#2D3142] px-4 py-2 text-center text-white">
          <p className="text-[12.5px] font-bold uppercase tracking-[0.08em]">{school.reportCardTitle}</p>
          <p className="text-[11px] text-[#DDE1EE]">{examTitle} · Academic Session {sessionName}</p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-md border border-[#DCE0EC] bg-[#FAFBFD] px-4 py-3 text-[12px]">
          <div className="flex justify-between"><span>Student Name:</span><strong>{s.name}</strong></div>
          <div className="flex justify-between"><span>Class &amp; Section:</span><strong>{s.classLevel}–{s.section}</strong></div>
          <div className="flex justify-between"><span>Admission No.:</span><strong className="font-mono">{s.admissionNo}</strong></div>
          <div className="flex justify-between"><span>Roll Number:</span><strong className="font-mono">{s.rollNo}</strong></div>
          <div className="flex justify-between"><span>Father&apos;s Name:</span><strong>{s.fatherName}</strong></div>
          {school.showDob && <div className="flex justify-between"><span>Date of Birth:</span><strong>{formatDate(s.dob)}</strong></div>}
          {school.showMotherName && <div className="flex justify-between"><span>Mother&apos;s Name:</span><strong>{s.motherName}</strong></div>}
          <div className="flex justify-between"><span>Contact:</span><strong>{s.guardianPhone}</strong></div>
        </div>

        <div className="mb-3 overflow-hidden rounded-md border border-[#CFD4E3]">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              {!isConsolidated ? (
                <tr className="bg-[#F2F4F9]">
                  <th className="border border-[#D7DCEB] px-2 py-2 text-left">Code</th>
                  <th className="border border-[#D7DCEB] px-3 py-2 text-left">Subject</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Theory</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Pract/IA</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Obtained</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Max</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Grade</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Status</th>
                </tr>
              ) : cg === 'VI-VIII' ? (
                <tr className="bg-[#F2F4F9]">
                  <th className="border border-[#D7DCEB] px-2.5 py-2 text-left">Subject</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">PWT(20)</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">MA(10)</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Port(10)</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">SE(10)</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">HY(50)</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">T1(100)</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">T2(100)</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Final</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Grade</th>
                </tr>
              ) : (
                <tr className="bg-[#F2F4F9]">
                  <th className="border border-[#D7DCEB] px-2 py-2 text-left">Code</th>
                  <th className="border border-[#D7DCEB] px-2.5 py-2 text-left">Subject</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Best PT/UT</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Term I</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Term II</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Theory</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Pract/PA</th>
                  <th className="border border-[#D7DCEB] px-2 py-2 text-center">Total</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Grade</th>
                  <th className="border border-[#D7DCEB] px-1.5 py-2 text-center">Status</th>
                </tr>
              )}
            </thead>
            <tbody>
              {!isConsolidated
                ? rows.map((r) => (
                    <tr key={r.id} className="even:bg-[#FAFBFD]">
                      <td className="border border-[#E4E7F0] px-2 py-1.5 font-mono">{r.code}</td>
                      <td className="border border-[#E4E7F0] px-3 py-1.5 font-semibold">{r.name}</td>
                      <td className="border border-[#E4E7F0] px-2 py-1.5 text-center">{r.theory}</td>
                      <td className="border border-[#E4E7F0] px-2 py-1.5 text-center">{r.pract}</td>
                      <td className="border border-[#E4E7F0] px-2 py-1.5 text-center font-bold">{r.obtained}</td>
                      <td className="border border-[#E4E7F0] px-2 py-1.5 text-center">{r.max}</td>
                      <td className="border border-[#E4E7F0] px-2 py-1.5 text-center font-bold">{r.grade}</td>
                      <td className={`border border-[#E4E7F0] px-2 py-1.5 text-center font-bold ${r.passed ? 'text-[#15846F]' : 'text-[#C4314B]'}`}>{r.status}</td>
                    </tr>
                  ))
                : (report as StudentConsolidatedReport).subjects.map((sub) =>
                    cg === 'VI-VIII' ? (
                      <tr key={sub.subject.id} className="even:bg-[#FAFBFD]">
                        <td className="border border-[#E4E7F0] px-2.5 py-1.5 font-semibold">{sub.subject.name}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.term1TestWeighted ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.t1MA ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.t1Portfolio ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.t1SE ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.term1ExamWeighted ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center font-semibold">{sub.term1Total ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center font-semibold">{sub.term2Total ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-2 py-1.5 text-center font-bold">{sub.finalObtained}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center font-bold">{sub.grade}</td>
                      </tr>
                    ) : (
                      <tr key={sub.subject.id} className="even:bg-[#FAFBFD]">
                        <td className="border border-[#E4E7F0] px-2 py-1.5 font-mono text-[10px]">{sub.subject.code}</td>
                        <td className="border border-[#E4E7F0] px-2.5 py-1.5 font-semibold">{sub.subject.name}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.term1TestWeighted ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.term1Total ?? '—'}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center">{sub.term2Total ?? '—'}</td>
                        <td className={`border border-[#E4E7F0] px-1.5 py-1.5 text-center ${!sub.theoryPass ? 'font-bold text-[#C4314B]' : ''}`}>{sub.theoryObt}/{sub.theoryMax}</td>
                        <td className={`border border-[#E4E7F0] px-1.5 py-1.5 text-center ${!sub.practicalPass ? 'font-bold text-[#C4314B]' : ''}`}>{sub.practicalObt}/{sub.practicalMax}</td>
                        <td className="border border-[#E4E7F0] px-2 py-1.5 text-center font-bold">{sub.finalObtained}</td>
                        <td className="border border-[#E4E7F0] px-1.5 py-1.5 text-center font-bold">{sub.grade}</td>
                        <td className={`border border-[#E4E7F0] px-1.5 py-1.5 text-center font-bold ${sub.passed ? 'text-[#15846F]' : 'text-[#C4314B]'}`}>{sub.statusText}</td>
                      </tr>
                    )
                  )}
            </tbody>
          </table>
        </div>

        <div className="mb-3 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-md border border-[#DCE0EC] bg-[#FAFBFD] py-2"><p className="text-[10px] uppercase text-[#6B6460]">Total</p><p className="text-[15px] font-extrabold">{report.totalObtained}/{report.totalMax}</p></div>
          <div className="rounded-md border border-[#DCE0EC] bg-[#FAFBFD] py-2"><p className="text-[10px] uppercase text-[#6B6460]">Percentage</p><p className="text-[15px] font-extrabold">{report.percentage}%</p></div>
          <div className="rounded-md border border-[#DCE0EC] bg-[#FAFBFD] py-2"><p className="text-[10px] uppercase text-[#6B6460]">Grade</p><p className="text-[15px] font-extrabold">{report.overallGrade}</p></div>
          <div className="rounded-md border border-[#DCE0EC] bg-[#FAFBFD] py-2"><p className="text-[10px] uppercase text-[#6B6460]">Result</p><p className={`text-[14px] font-extrabold ${report.resultStatus === 'PASS' ? 'text-[#15846F]' : 'text-[#C4314B]'}`}>{report.resultStatus}</p></div>
        </div>

        {coItems.length > 0 && (
          <div className="mb-3 grid grid-cols-4 divide-x divide-[#D7DCEB] rounded-md border border-[#D7DCEB] text-center text-[11px]">
            {coItems.map((c) => (
              <div key={c.label} className="px-2 py-2">
                <p className="text-[9.5px] uppercase text-[#6B6460]">{c.label}</p>
                <p className="font-bold">{c.val}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mb-6 rounded-md border border-[#E2E5F0] px-3.5 py-2 text-[11.5px]">
          <strong>Remarks:</strong> {coScholastic?.teacherRemark || 'Satisfactory academic performance.'}
        </div>

        <div className="grid grid-cols-3 gap-6 pt-6 text-center text-[11.5px]">
          <div><div className="mx-auto mb-1 w-32 border-b border-[#2D3142]" /><strong>Class Teacher</strong></div>
          <div><div className="mx-auto mb-1 w-32 border-b border-[#2D3142]" /><strong>Exam In-charge</strong></div>
          <div><div className="mx-auto mb-1 w-32 border-b border-[#2D3142]" /><strong>Principal</strong></div>
        </div>
        <p className="mt-3 border-t border-dashed border-[#CFD4E3] pt-2 text-center text-[9.5px] text-[#6B6460]">
          Grading Scale: A1 (91–100) · A2 (81–90) · B1 (71–80) · B2 (61–70) · C1 (51–60) · C2 (41–50) · D (33–40) · E (≤32)
        </p>
      </div>
    </div>
  );
};
