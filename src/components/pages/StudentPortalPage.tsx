import React, { useMemo, useState } from 'react';
import { Download, CalendarDays, Award, Search, Clock } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import { buildConsolidatedStudentReport } from '../../utils/calculations';
import { downloadIndividualReportCardPDF } from '../../utils/exportUtils';
import { formatDate, getGradeBadgeStyle } from '../../utils/helpers';
import { Badge, Button, Card, PageHeader, inputCls } from '../ui/Common';

export const StudentPortalPage: React.FC = () => {
  const { state, activeSession, notify } = useEMS();
  const [query, setQuery] = useState('');
  const sessionStudents = useMemo(
    () => state.students.filter((s) => s.sessionId === activeSession.id),
    [state.students, activeSession.id]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessionStudents.slice(0, 12);
    return sessionStudents.filter(
      (s) => s.rollNo.toLowerCase().includes(q) || s.admissionNo.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    );
  }, [query, sessionStudents]);

  const [stuId, setStuId] = useState(sessionStudents.find((s) => s.classLevel === 'X')?.id || sessionStudents[0]?.id || '');
  const student = sessionStudents.find((s) => s.id === stuId) || filtered[0];
  const cs = student ? state.classSections.find((c) => c.id === student.classSectionId) : null;
  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === activeSession.id),
    [state.examinations, activeSession.id]
  );

  const report = useMemo(() => {
    if (!student || !cs) return null;
    return buildConsolidatedStudentReport(student, cs, state.subjects, sessionExams, state.markEntries, state.gradingConfig);
  }, [student, cs, state.subjects, sessionExams, state.markEntries, state.gradingConfig]);

  const coScholastic = student
    ? state.coScholastic.find((c) => c.studentId === student.id && c.sessionId === activeSession.id && c.term === 'Term II') ||
      state.coScholastic.find((c) => c.studentId === student.id && c.sessionId === activeSession.id)
    : undefined;

  const publishedSchedule = useMemo(
    () =>
      cs
        ? state.timetable
            .filter((t) => t.sessionId === activeSession.id && t.classSectionId === cs.id && t.published)
            .sort((a, b) => a.date.localeCompare(b.date))
        : [],
    [state.timetable, activeSession.id, cs]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student / Parent Portal (Optional Preview)"
        subtitle="Preview what students see if optional module is enabled: published timetable, published results & PDF report card download"
        badge={<Badge className="bg-[#FEF6E8] text-[#A8620B]">Optional Module · Demo</Badge>}
      />

      {/* Quick Student Lookup */}
      <Card className="p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6460]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lookup student by Roll No, Admission No, or Name..."
            className={`${inputCls} rounded-full pl-10`}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {filtered.slice(0, 10).map((s) => (
            <button
              key={s.id}
              onClick={() => setStuId(s.id)}
              className={`rounded-full border px-3 py-1 text-[12px] font-medium transition ${
                student?.id === s.id ? 'border-[#1A120F] bg-[#1A120F] text-white' : 'border-[#E6E4DF] bg-white text-[#4A433E] hover:bg-[#F5F4F2]'
              }`}
            >
              {s.name} · {s.rollNo}
            </button>
          ))}
        </div>
      </Card>

      {student && cs && report && (
        <>
          {/* Dark Hero Student Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-[#1A120F] p-6 text-white">
            <div className="flex items-center gap-4">
              <img src={student.photoDataUrl} alt={student.name} className="h-16 w-16 rounded-2xl ring-2 ring-[#6DB6F4]" />
              <div>
                <h2 className="text-[22px] font-semibold tracking-tight">{student.name}</h2>
                <p className="text-[13px] text-white/70">
                  Class {cs.classLevel}–{cs.section} {cs.stream !== 'General' ? `(${cs.stream})` : ''} · Roll {student.rollNo} · {student.admissionNo}
                </p>
                <p className="mt-0.5 text-[12px] text-[#6DB6F4]">
                  {report.percentage}% Overall · Grade {report.overallGrade} · {report.resultStatus}
                </p>
              </div>
            </div>
            <Button
              variant="mint"
              onClick={() => {
                downloadIndividualReportCardPDF(
                  state.schoolProfile,
                  activeSession.name,
                  'CONSOLIDATED ANNUAL PROGRESS REPORT',
                  report,
                  true,
                  coScholastic
                );
                notify(`Downloaded report card PDF for ${student.name}`);
              }}
            >
              <Download className="h-4 w-4" /> Download Report Card PDF
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Published Results */}
            <Card className="overflow-hidden xl:col-span-7">
              <div className="flex items-center gap-2 border-b border-[#ECEAE5] px-5 py-4">
                <Award className="h-4.5 w-4.5 text-[#2E86E5]" />
                <h3 className="text-[15.5px] font-semibold text-[#1A120F]">Published Marks &amp; Results</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#ECEAE5] bg-[#F8F7F5] text-[11.5px] font-semibold text-[#6B6460]">
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-3 py-3 text-center">Theory</th>
                      <th className="px-3 py-3 text-center">Pract / PA</th>
                      <th className="px-3 py-3 text-center">Final</th>
                      <th className="px-3 py-3 text-center">Grade</th>
                      <th className="px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE5]">
                    {report.subjects.map((sub) => (
                      <tr key={sub.subject.id}>
                        <td className="px-5 py-3 font-semibold text-[#1A120F]">{sub.subject.name}</td>
                        <td className="px-3 py-3 text-center">{sub.theoryObt}/{sub.theoryMax}</td>
                        <td className="px-3 py-3 text-center">{sub.practicalObt}/{sub.practicalMax}</td>
                        <td className="px-3 py-3 text-center font-bold">{sub.finalObtained}</td>
                        <td className="px-3 py-3 text-center">
                          <Badge className={`border ${getGradeBadgeStyle(sub.grade)}`}>{sub.grade}</Badge>
                        </td>
                        <td className="px-5 py-3 text-right font-bold text-[#15846F]">{sub.statusText}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Published Exam Timetable */}
            <Card className="p-5 xl:col-span-5">
              <div className="mb-3 flex items-center gap-2">
                <CalendarDays className="h-4.5 w-4.5 text-[#2E86E5]" />
                <h3 className="text-[15.5px] font-semibold text-[#1A120F]">Published Exam Schedule</h3>
              </div>
              {publishedSchedule.length === 0 ? (
                <p className="rounded-xl bg-[#F8F7F5] p-4 text-[13px] text-[#6B6460]">
                  No published examination timetable yet for Class {cs.classLevel}–{cs.section}. (Try selecting a Class X-A or XII-A student!)
                </p>
              ) : (
                <div className="space-y-2.5">
                  {publishedSchedule.map((slot) => {
                    const sub = state.subjects.find((s) => s.id === slot.subjectId);
                    return (
                      <div key={slot.id} className="flex items-center justify-between rounded-xl border border-[#ECEAE5] bg-[#F8F7F5] px-3.5 py-2.5">
                        <div>
                          <p className="text-[13px] font-semibold text-[#1A120F]">{sub?.name}</p>
                          <p className="text-[11.5px] text-[#6B6460]">{slot.roomNo}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[12.5px] font-semibold text-[#1A120F]">{formatDate(slot.date)}</p>
                          <p className="inline-flex items-center gap-1 text-[11px] text-[#2E86E5]">
                            <Clock className="h-3 w-3" /> {slot.startTime}–{slot.endTime}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
