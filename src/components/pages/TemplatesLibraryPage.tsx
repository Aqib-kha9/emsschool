import React, { useMemo, useState } from 'react';
import { Check, Printer, Award, FileBadge2, CalendarDays, IdCard, Sparkles, FileSpreadsheet } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { ReportCardTemplateId, TimetableTemplateId } from '../../types/ems';
import { buildConsolidatedStudentReport } from '../../utils/calculations';
import { formatDate, getSchoolCrestSvg } from '../../utils/helpers';
import { Badge, Button, Card, PageHeader, TabPills } from '../ui/Common';
import { REPORT_CARD_TEMPLATE_META, ReportCardSheet } from './ReportCardSheet';
import { TIMETABLE_TEMPLATE_META, TimetableSheet } from './TimetableSheet';

type LibraryTab = 'report-cards' | 'timetables' | 'specials';
type SpecialId = 'merit-certificate' | 'admit-card' | 'gazette-classic' | 'executive-summary';

const SPECIAL_TEMPLATES: { id: SpecialId; name: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'merit-certificate', name: 'Merit Certificate of Excellence', desc: 'Royal gold & maroon certificate awarded to top-ranking students', icon: <Award className="h-4 w-4" /> },
  { id: 'admit-card', name: 'Admit Card / Hall Ticket', desc: 'Official student exam admit card with photo, roll no & paper dates', icon: <IdCard className="h-4 w-4" /> },
  { id: 'gazette-classic', name: 'Result Gazette Broadsheet', desc: 'Formal wide register sheet for school office & board archiving', icon: <FileSpreadsheet className="h-4 w-4" /> },
  { id: 'executive-summary', name: 'Executive Summary Sheet', desc: 'Modern Elevio dark/sky overview sheet with class pass KPIs', icon: <Sparkles className="h-4 w-4" /> },
];

export const TemplatesLibraryPage: React.FC = () => {
  const { state, activeSession, updateSchoolProfile, notify } = useEMS();
  const [tab, setTab] = useState<LibraryTab>('report-cards');
  const [previewRc, setPreviewRc] = useState<ReportCardTemplateId>(state.schoolProfile.reportCardTemplate || 'modern-minimal');
  const [previewTt, setPreviewTt] = useState<TimetableTemplateId>(state.schoolProfile.timetableTemplate || 'official-schedule');
  const [previewSpecial, setPreviewSpecial] = useState<SpecialId>('merit-certificate');

  const crest = state.schoolProfile.logoDataUrl || getSchoolCrestSvg(state.schoolProfile.logoPreset);

  // Sample real records for live authentic previews
  const sampleCs = useMemo(
    () =>
      state.classSections.find((c) => c.sessionId === activeSession.id && c.classLevel === 'X') ||
      state.classSections.find((c) => c.sessionId === activeSession.id) ||
      state.classSections[0],
    [state.classSections, activeSession.id]
  );

  const sampleStudents = useMemo(
    () => (sampleCs ? state.students.filter((s) => s.classSectionId === sampleCs.id) : []),
    [state.students, sampleCs]
  );

  const sampleStudent = sampleStudents[0] || state.students[0];
  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === activeSession.id),
    [state.examinations, activeSession.id]
  );

  const sampleReport = useMemo(() => {
    if (!sampleStudent || !sampleCs) return null;
    return buildConsolidatedStudentReport(sampleStudent, sampleCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig);
  }, [sampleStudent, sampleCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig]);

  const sampleCo = sampleStudent
    ? state.coScholastic.find((c) => c.studentId === sampleStudent.id && c.sessionId === activeSession.id && c.term === 'Term II') ||
      state.coScholastic.find((c) => c.studentId === sampleStudent.id)
    : undefined;

  const sampleExam = useMemo(
    () => sessionExams.find((e) => e.id === 'ex_s_pb1') || sessionExams[0],
    [sessionExams]
  );

  const sampleSlots = useMemo(() => {
    const direct = state.timetable.filter((t) => t.sessionId === activeSession.id && t.classSectionId === sampleCs?.id);
    if (direct.length > 0) return direct;
    return state.timetable.slice(0, 6);
  }, [state.timetable, activeSession.id, sampleCs]);

  const classReports = useMemo(() => {
    if (!sampleCs) return [];
    return sampleStudents.map((st) => buildConsolidatedStudentReport(st, sampleCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig));
  }, [sampleStudents, sampleCs, state.subjects, sessionExams, state.markEntries, state.gradingConfig]);

  const topStudentReport = useMemo(
    () => [...classReports].sort((a, b) => b.percentage - a.percentage)[0] || sampleReport,
    [classReports, sampleReport]
  );

  const applyRcTemplate = (id: ReportCardTemplateId) => {
    setPreviewRc(id);
    updateSchoolProfile({ reportCardTemplate: id });
    notify('Report Card template applied globally!');
  };

  const applyTtTemplate = (id: TimetableTemplateId) => {
    setPreviewTt(id);
    updateSchoolProfile({ timetableTemplate: id });
    notify('Examination Timetable template applied globally!');
  };

  return (
    <div className="space-y-5">
      <div className="no-print">
        <PageHeader
          title="Premium Template Library"
          subtitle="Browse, preview with live school data & apply print-ready templates for Report Cards, Timetables, Certificates & Admit Cards"
          badge={<Badge className="bg-[#1A120F] text-white">16 Layouts (Normal + Modern)</Badge>}
          actions={
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print Current Preview
            </Button>
          }
        />

        <div className="mt-2">
          <TabPills
            active={tab}
            onChange={(id) => setTab(id as LibraryTab)}
            tabs={[
              { id: 'report-cards', label: 'Report Cards', count: 6, icon: <FileBadge2 className="h-3.5 w-3.5" /> },
              { id: 'timetables', label: 'Exam Timetables', count: 6, icon: <CalendarDays className="h-3.5 w-3.5" /> },
              { id: 'specials', label: 'Certificates, Admit Cards & Sheets', count: 4, icon: <Award className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </div>

      {/* REPORT CARDS GALLERY */}
      {tab === 'report-cards' && (
        <>
          <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {REPORT_CARD_TEMPLATE_META.map((tm) => {
              const isSelected = previewRc === tm.id;
              const isActive = state.schoolProfile.reportCardTemplate === tm.id;
              return (
                <Card
                  key={tm.id}
                  onClick={() => setPreviewRc(tm.id)}
                  className={`cursor-pointer p-4 transition ${
                    isSelected ? 'border-[#1A120F] ring-2 ring-[#6DB6F4]/50' : 'hover:border-[#CFCBC4]'
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className={`h-7 w-7 rounded-lg ${tm.swatch}`} />
                    {isActive && (
                      <Badge className="bg-[#EBF5FE] text-[#1C64B8]">
                        <Check className="h-3 w-3" /> Active
                      </Badge>
                    )}
                  </div>
                  <p className="text-[14px] font-bold text-[#1A120F]">{tm.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-[#6B6460]">{tm.desc}</p>
                  <Button
                    variant={isActive ? 'secondary' : 'primary'}
                    size="sm"
                    className="mt-3 w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyRcTemplate(tm.id);
                    }}
                  >
                    {isActive ? 'Currently Active' : 'Use This Template'}
                  </Button>
                </Card>
              );
            })}
          </div>

          {sampleReport && (
            <ReportCardSheet
              school={state.schoolProfile}
              sessionName={activeSession.name}
              examTitle="CONSOLIDATED ANNUAL PROGRESS REPORT"
              report={sampleReport}
              isConsolidated={true}
              coScholastic={sampleCo}
              templateOverride={previewRc}
            />
          )}
        </>
      )}

      {/* TIMETABLES GALLERY */}
      {tab === 'timetables' && (
        <>
          <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TIMETABLE_TEMPLATE_META.map((tm) => {
              const isSelected = previewTt === tm.id;
              const isActive = state.schoolProfile.timetableTemplate === tm.id;
              return (
                <Card
                  key={tm.id}
                  onClick={() => setPreviewTt(tm.id)}
                  className={`cursor-pointer p-4 transition ${
                    isSelected ? 'border-[#1A120F] ring-2 ring-[#6DB6F4]/50' : 'hover:border-[#CFCBC4]'
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className={`h-7 w-7 rounded-lg ${tm.swatch}`} />
                    {isActive && (
                      <Badge className="bg-[#EBF5FE] text-[#1C64B8]">
                        <Check className="h-3 w-3" /> Active
                      </Badge>
                    )}
                  </div>
                  <p className="text-[14px] font-bold text-[#1A120F]">{tm.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-[#6B6460]">{tm.desc}</p>
                  <Button
                    variant={isActive ? 'secondary' : 'primary'}
                    size="sm"
                    className="mt-3 w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyTtTemplate(tm.id);
                    }}
                  >
                    {isActive ? 'Currently Active' : 'Use This Template'}
                  </Button>
                </Card>
              );
            })}
          </div>

          {sampleExam && sampleCs && (
            <TimetableSheet
              school={state.schoolProfile}
              sessionName={activeSession.name}
              exam={sampleExam}
              classSection={sampleCs}
              slots={sampleSlots}
              subjects={state.subjects}
              users={state.users}
              template={previewTt}
            />
          )}
        </>
      )}

      {/* SPECIALS: CERTIFICATE / ADMIT CARD / GAZETTE / EXECUTIVE */}
      {tab === 'specials' && (
        <>
          <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {SPECIAL_TEMPLATES.map((sp) => {
              const active = previewSpecial === sp.id;
              return (
                <Card
                  key={sp.id}
                  onClick={() => setPreviewSpecial(sp.id)}
                  className={`cursor-pointer p-4 transition ${
                    active ? 'border-[#1A120F] bg-[#1A120F] text-white' : 'hover:border-[#CFCBC4]'
                  }`}
                >
                  <span className={`mb-2.5 flex h-8 w-8 items-center justify-center rounded-xl ${active ? 'bg-[#6DB6F4] text-[#0E2438]' : 'bg-[#EBF5FE] text-[#1C64B8]'}`}>
                    {sp.icon}
                  </span>
                  <p className="text-[14px] font-bold">{sp.name}</p>
                  <p className={`mt-0.5 text-[11.5px] ${active ? 'text-white/70' : 'text-[#6B6460]'}`}>{sp.desc}</p>
                </Card>
              );
            })}
          </div>

          {/* 1. Merit Certificate */}
          {previewSpecial === 'merit-certificate' && topStudentReport && (
            <div className="print-landscape mx-auto w-full max-w-[980px] rounded-xl border-[6px] border-[#6D1A2B] bg-[#FFFDF8] p-2 shadow-sm">
              <div className="rounded-lg border-[2px] border-[#C99A3B] px-8 py-10 text-center text-[#1A120F]">
                <img src={crest} alt="Crest" className="mx-auto mb-3 h-20 w-20 object-contain" />
                <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#6D1A2B]">{state.schoolProfile.name}</p>
                <p className="text-[10.5px] text-[#6B6460]">{state.schoolProfile.affiliationNo} · {state.schoolProfile.cityStatePin}</p>
                <h2 className="mt-5 text-[34px] font-bold tracking-tight text-[#6D1A2B]">Certificate of Excellence</h2>
                <div className="mx-auto my-3 h-0.5 w-32 bg-[#C99A3B]" />
                <p className="text-[14px] italic text-[#57504C]">This certificate is proudly presented to</p>
                <p className="mt-3 text-[28px] font-extrabold text-[#1A120F]">{topStudentReport.student.name}</p>
                <p className="mt-1 text-[13px] font-semibold text-[#6B6460]">
                  Class {topStudentReport.classSection.classLevel}–{topStudentReport.classSection.section} &nbsp;|&nbsp; Roll No: {topStudentReport.student.rollNo} &nbsp;|&nbsp; Adm No: {topStudentReport.student.admissionNo}
                </p>
                <p className="mx-auto mt-4 max-w-xl text-[14px] leading-relaxed text-[#3E3834]">
                  in recognition of outstanding academic distinction during Academic Session <strong>{activeSession.name}</strong>, securing{' '}
                  <strong className="text-[#6D1A2B]">{topStudentReport.percentage}%</strong> overall marks with Grade{' '}
                  <strong className="text-[#6D1A2B]">{topStudentReport.overallGrade}</strong>.
                </p>
                <div className="mt-12 grid grid-cols-3 items-end gap-6 text-[12px]">
                  <div>
                    <div className="mx-auto mb-1.5 w-36 border-b border-[#6D1A2B]" />
                    <p className="font-bold">Class Teacher</p>
                  </div>
                  <div>
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#C99A3B] bg-[#FBF3DF] text-[9.5px] font-extrabold uppercase text-[#6D1A2B]">
                      Official<br />Seal
                    </div>
                  </div>
                  <div>
                    <div className="mx-auto mb-1.5 w-36 border-b border-[#6D1A2B]" />
                    <p className="font-bold">Principal ({state.schoolProfile.principalName})</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Admit Card / Hall Ticket */}
          {previewSpecial === 'admit-card' && sampleStudent && sampleCs && (
            <div className="report-card-page mx-auto w-full max-w-[820px] rounded-xl border-2 border-[#1A120F] bg-white p-1.5">
              <div className="rounded-lg border border-[#D4D2CC] p-5">
                <div className="flex items-center justify-between gap-4 border-b-2 border-[#1A120F] pb-3">
                  <img src={crest} alt="Crest" className="h-16 w-16 object-contain" />
                  <div className="flex-1 text-center">
                    <h2 className="text-[19px] font-bold uppercase text-[#1A120F]">{state.schoolProfile.name}</h2>
                    <p className="text-[11px] text-[#6B6460]">{state.schoolProfile.address}, {state.schoolProfile.cityStatePin}</p>
                    <span className="mt-1 inline-block rounded-full bg-[#1A120F] px-4 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                      Admit Card / Hall Ticket · {sampleExam?.shortName || 'Board Exam'}
                    </span>
                  </div>
                  <img src={sampleStudent.photoDataUrl} alt={sampleStudent.name} className="h-20 w-18 rounded-lg border-2 border-[#1A120F] object-cover" />
                </div>
                <div className="my-3 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg bg-[#F8F7F5] px-4 py-3 text-[12px]">
                  <div><span className="text-[#6B6460]">Candidate Name:</span> <strong>{sampleStudent.name}</strong></div>
                  <div><span className="text-[#6B6460]">Roll Number:</span> <strong className="font-mono">{sampleStudent.rollNo}</strong></div>
                  <div><span className="text-[#6B6460]">Admission No.:</span> <strong className="font-mono">{sampleStudent.admissionNo}</strong></div>
                  <div><span className="text-[#6B6460]">Class &amp; Section:</span> <strong>{sampleCs.classLevel}–{sampleCs.section}</strong></div>
                  <div><span className="text-[#6B6460]">Father&apos;s Name:</span> <strong>{sampleStudent.fatherName}</strong></div>
                  <div><span className="text-[#6B6460]">Exam Room:</span> <strong>{sampleCs.roomNo}</strong></div>
                </div>
                <table className="w-full border-collapse text-[11.5px]">
                  <thead>
                    <tr className="bg-[#EBF5FE] text-[#0E2438]">
                      <th className="border border-[#CBE4FC] px-3 py-2 text-left">Date</th>
                      <th className="border border-[#CBE4FC] px-3 py-2 text-left">Time</th>
                      <th className="border border-[#CBE4FC] px-3 py-2 text-left">Subject</th>
                      <th className="border border-[#CBE4FC] px-3 py-2 text-center">Invigilator Sign</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sampleSlots.map((sl) => {
                      const sub = state.subjects.find((x) => x.id === sl.subjectId);
                      return (
                        <tr key={sl.id}>
                          <td className="border border-[#E6E4DF] px-3 py-2 font-semibold">{formatDate(sl.date)}</td>
                          <td className="border border-[#E6E4DF] px-3 py-2">{sl.startTime}–{sl.endTime}</td>
                          <td className="border border-[#E6E4DF] px-3 py-2 font-semibold">{sub?.name} ({sub?.code})</td>
                          <td className="border border-[#E6E4DF] px-3 py-2"></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="mt-10 grid grid-cols-3 gap-6 text-center text-[11px]">
                  <div><div className="mx-auto mb-1 w-32 border-b border-[#1A120F]" />Candidate Sign</div>
                  <div><div className="mx-auto mb-1 w-32 border-b border-[#1A120F]" />Exam In-charge</div>
                  <div><div className="mx-auto mb-1 w-32 border-b border-[#1A120F]" />Principal</div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Result Gazette Broadsheet */}
          {previewSpecial === 'gazette-classic' && sampleCs && (
            <div className="print-landscape w-full overflow-hidden rounded-xl border-2 border-[#1A120F] bg-white p-5">
              <div className="mb-3 border-b-2 border-[#1A120F] pb-3 text-center">
                <h2 className="text-[19px] font-bold uppercase text-[#1A120F]">{state.schoolProfile.name} — RESULT GAZETTE REGISTER</h2>
                <p className="text-[11.5px] text-[#6B6460]">
                  Class {sampleCs.classLevel}–{sampleCs.section} · Session {activeSession.name} · Affiliation: {state.schoolProfile.affiliationNo}
                </p>
              </div>
              <table className="w-full border-collapse text-[11.5px]">
                <thead>
                  <tr className="bg-[#1A120F] text-white">
                    <th className="border border-[#3E3531] px-2.5 py-2 text-left">Roll</th>
                    <th className="border border-[#3E3531] px-3 py-2 text-left">Student Name</th>
                    {classReports[0]?.subjects.map((sub) => (
                      <th key={sub.subject.id} className="border border-[#3E3531] px-2 py-2 text-center">{sub.subject.code}</th>
                    ))}
                    <th className="border border-[#3E3531] px-2.5 py-2 text-center">Total</th>
                    <th className="border border-[#3E3531] px-2.5 py-2 text-center">%</th>
                    <th className="border border-[#3E3531] px-2.5 py-2 text-center">Grade</th>
                    <th className="border border-[#3E3531] px-2.5 py-2 text-center">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {classReports.map((rep) => (
                    <tr key={rep.student.id} className="even:bg-[#F8F7F5]">
                      <td className="border border-[#DDDAD4] px-2.5 py-2 font-mono font-bold">{rep.student.rollNo}</td>
                      <td className="border border-[#DDDAD4] px-3 py-2 font-semibold">{rep.student.name}</td>
                      {rep.subjects.map((sub) => (
                        <td key={sub.subject.id} className="border border-[#DDDAD4] px-2 py-2 text-center">{sub.finalObtained}</td>
                      ))}
                      <td className="border border-[#DDDAD4] px-2.5 py-2 text-center font-bold">{rep.totalObtained}/{rep.totalMax}</td>
                      <td className="border border-[#DDDAD4] px-2.5 py-2 text-center font-bold">{rep.percentage}%</td>
                      <td className="border border-[#DDDAD4] px-2.5 py-2 text-center font-bold">{rep.overallGrade}</td>
                      <td className={`border border-[#DDDAD4] px-2.5 py-2 text-center font-bold ${rep.passedAll ? 'text-[#15846F]' : 'text-[#C4314B]'}`}>{rep.resultStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. Executive Summary Sheet */}
          {previewSpecial === 'executive-summary' && sampleCs && (
            <div className="print-landscape w-full overflow-hidden rounded-2xl border border-[#ECEAE5] bg-white p-6">
              <div className="flex items-center justify-between rounded-2xl bg-[#1A120F] px-6 py-5 text-white">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6DB6F4]">Executive Result Summary</p>
                  <h2 className="mt-1 text-[22px] font-semibold">{state.schoolProfile.name}</h2>
                  <p className="text-[12px] text-white/70">Class {sampleCs.classLevel}–{sampleCs.section} · Session {activeSession.name}</p>
                </div>
                <img src={crest} alt="Crest" className="h-14 w-14 rounded-xl bg-white p-1" />
              </div>
              <div className="my-4 grid grid-cols-4 gap-3 text-center">
                <div className="rounded-xl bg-[#F8F7F5] p-3">
                  <p className="text-[11px] text-[#6B6460]">Total Students</p>
                  <p className="text-[22px] font-bold">{classReports.length}</p>
                </div>
                <div className="rounded-xl bg-[#EBF5FE] p-3">
                  <p className="text-[11px] text-[#1C64B8]">Passed</p>
                  <p className="text-[22px] font-bold text-[#1C64B8]">{classReports.filter((r) => r.passedAll).length}</p>
                </div>
                <div className="rounded-xl bg-[#F8F7F5] p-3">
                  <p className="text-[11px] text-[#6B6460]">Class Average</p>
                  <p className="text-[22px] font-bold">
                    {classReports.length ? (classReports.reduce((a, b) => a + b.percentage, 0) / classReports.length).toFixed(1) : 0}%
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8F7F5] p-3">
                  <p className="text-[11px] text-[#6B6460]">Top Score</p>
                  <p className="text-[22px] font-bold">{topStudentReport?.percentage || 0}%</p>
                </div>
              </div>
              <div className="space-y-2">
                {classReports.map((rep) => (
                  <div key={rep.student.id} className="flex items-center gap-4 rounded-xl border border-[#ECEAE5] px-4 py-2.5">
                    <span className="w-16 font-mono text-[12px] font-bold text-[#2E86E5]">{rep.student.rollNo}</span>
                    <span className="w-44 truncate text-[13px] font-semibold">{rep.student.name}</span>
                    <div className="flex-1">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECEAE5]">
                        <div className="h-full rounded-full bg-[#6DB6F4]" style={{ width: `${rep.percentage}%` }} />
                      </div>
                    </div>
                    <span className="w-16 text-right text-[13px] font-bold">{rep.percentage}%</span>
                    <span className="w-10 text-center text-[12px] font-bold">{rep.overallGrade}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
