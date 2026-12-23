import React, { useMemo } from 'react';
import { ArrowUpRight, MessageSquare, Paperclip } from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import { buildConsolidatedStudentReport, calculateComponentTotal, getExamComponentsForSubject } from '../../utils/calculations';
import { generateAvatarSvgDataUrl } from '../../utils/helpers';

export const DashboardPage: React.FC = () => {
  const { state, activeSession, currentRole, currentUser, setActiveRoute, setMarksFocus, setReportCardFocus } = useEMS();

  const sessionSections = useMemo(
    () =>
      state.classSections.filter(
        (cs) => cs.sessionId === activeSession.id && (currentRole !== 'teacher' || currentUser.assignedClassSectionIds.includes(cs.id))
      ),
    [state.classSections, activeSession.id, currentRole, currentUser]
  );

  const sessionStudents = useMemo(
    () => state.students.filter((s) => s.sessionId === activeSession.id && sessionSections.some((c) => c.id === s.classSectionId)),
    [state.students, activeSession.id, sessionSections]
  );

  const sessionExams = useMemo(
    () => state.examinations.filter((e) => e.sessionId === activeSession.id),
    [state.examinations, activeSession.id]
  );

  const sessionSheets = useMemo(
    () =>
      state.markSheets.filter(
        (ms) => ms.sessionId === activeSession.id && sessionSections.some((c) => c.id === ms.classSectionId)
      ),
    [state.markSheets, activeSession.id, sessionSections]
  );

  // Funnel stage metrics from REAL mock data!
  const totalSheets = sessionSheets.length || 1;
  const enteredSheets = sessionSheets.filter((m) => m.status !== 'Draft').length;
  const submittedSheets = sessionSheets.filter(
    (m) => m.status === 'Submitted' || m.status === 'Under Review' || m.status === 'Approved' || m.status === 'Locked'
  ).length;
  const approvedSheets = sessionSheets.filter((m) => m.status === 'Approved' || m.status === 'Locked').length;

  const pctEntered = Math.max(18, Math.round((enteredSheets / totalSheets) * 100));
  const pctSubmitted = Math.max(14, Math.round((submittedSheets / totalSheets) * 100));
  const pctApproved = Math.max(10, Math.round((approvedSheets / totalSheets) * 100));

  // Real priority tasks (draft, correction requested, submitted)
  const priorityTasks = useMemo(() => {
    return sessionSheets
      .filter((m) => m.status !== 'Approved' && m.status !== 'Locked')
      .map((ms) => {
        const ex = state.examinations.find((e) => e.id === ms.examId);
        const cs = state.classSections.find((c) => c.id === ms.classSectionId);
        const sub = state.subjects.find((s) => s.id === ms.subjectId);
        const stus = state.students.filter((s) => s.classSectionId === ms.classSectionId);
        let filled = 0;
        if (ex && sub) {
          stus.forEach((st) => {
            const me = state.markEntries.find(
              (m) => m.examId === ms.examId && m.classSectionId === ms.classSectionId && m.subjectId === ms.subjectId && m.studentId === st.id
            );
            if (!calculateComponentTotal(me?.values, getExamComponentsForSubject(ex, sub)).isIncomplete) filled++;
          });
        }
        const pct = stus.length > 0 ? Math.round((filled / stus.length) * 100) : 0;
        return {
          ms,
          title: `${ms.status === 'Submitted' || ms.status === 'Under Review' ? 'Approve' : 'Enter'} ${sub?.name || 'Marks'}`,
          meta: `${cs?.classLevel}-${cs?.section} · ${ex?.shortName}`,
          pct: Math.max(12, pct),
          route: ms.status === 'Submitted' || ms.status === 'Under Review' ? ('approvals' as const) : ('marks' as const),
        };
      })
      .slice(0, 4);
  }, [sessionSheets, state]);

  // Build 4-column Elevio-style Kanban board cards directly from REAL exams & sections!
  const buildCardMeta = (examId: string, statusGroup: 'scheduled' | 'entry' | 'review' | 'approved') => {
    const ex = state.examinations.find((e) => e.id === examId)!;
    const sheets = sessionSheets.filter((m) => m.examId === examId);
    const done = sheets.filter((m) => m.status === 'Approved' || m.status === 'Locked').length;
    const progress = sheets.length ? Math.round((done / sheets.length) * 100) : statusGroup === 'scheduled' ? 15 : 40;
    const teacherId = state.classSections.find((c) => ex.classSectionIds.includes(c.id))?.classTeacherId;
    const teacher = state.users.find((u) => u.id === teacherId) || state.users[2] || state.users[0];
    return {
      id: ex.id,
      title: ex.shortName,
      subtitle: `${ex.name}. Applicable for Classes ${ex.applicableClassLevels.join(', ')} (${ex.term}).`,
      progress,
      teacher,
      sheetsCount: sheets.length || ex.classSectionIds.length,
      subjectCount: ex.subjectIds.length,
      exam: ex,
    };
  };

  const colScheduled = sessionExams
    .filter((e) => e.status === 'Draft' || e.status === 'Scheduled')
    .map((e) => buildCardMeta(e.id, 'scheduled'));
  const colMarksEntry = sessionExams
    .filter((e) => e.status === 'Marks Entry Open')
    .map((e) => buildCardMeta(e.id, 'entry'));
  const colReview = sessionExams
    .filter((e) => e.status === 'Under Review')
    .map((e) => buildCardMeta(e.id, 'review'));
  const colApproved = sessionExams
    .filter((e) => e.status === 'Approved' || e.status === 'Locked')
    .map((e) => buildCardMeta(e.id, 'approved'));

  // Consolidated pass summary for quick insight
  const passCount = useMemo(() => {
    return sessionStudents.filter((stu) => {
      const cs = sessionSections.find((c) => c.id === stu.classSectionId);
      if (!cs) return false;
      return buildConsolidatedStudentReport(stu, cs, state.subjects, sessionExams, state.markEntries, state.gradingConfig).passedAll;
    }).length;
  }, [sessionStudents, sessionSections, state.subjects, sessionExams, state.markEntries, state.gradingConfig]);

  const kanbanColumns = [
    { key: 'scheduled', title: 'Scheduled', items: colScheduled, accent: false },
    { key: 'entry', title: 'Marks Entry', items: colMarksEntry, accent: false },
    { key: 'review', title: 'Under Review', items: colReview, accent: true },
    { key: 'approved', title: 'Approved', items: colApproved, accent: false },
  ];

  // If Under Review is empty, spotlight first Marks Entry card in dark espresso so signature visual always shines
  const spotlightExamId = colReview[0]?.id || colMarksEntry[0]?.id || colApproved[0]?.id;

  return (
    <div className="space-y-7">
      {/* Top Row: Exact Elevio 2-Card Asymmetric Layout (Sky-Blue Layered Funnel + Priority Tasks) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left Wide Funnel / Stream Card */}
        <div className="ems-card p-6 xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[15px] font-medium text-[#1A120F]">Examination Progress</p>
              <p className="text-[12px] text-[#7D7570]">
                Session {activeSession.name} · {passCount} of {sessionStudents.length} passing overall
              </p>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[32px] font-medium leading-none tracking-[-0.03em] text-[#1A120F]">
                {sessionStudents.length}
              </span>
              <span className="text-[12.5px] font-medium text-[#6B6460]">
                active students
              </span>
            </div>
          </div>

          {/* Smooth Layered Sky-Blue Funnel Stream SVG (Exact Elevio #6DB6F4 Aesthetic!) */}
          <div className="relative mt-2 w-full">
            <svg viewBox="0 0 800 220" className="h-[210px] w-full overflow-visible" preserveAspectRatio="none">
              <defs>
                <linearGradient id="skyOuter" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#CBE5FC" />
                  <stop offset="100%" stopColor="#D9EDFE" />
                </linearGradient>
                <linearGradient id="skyMid" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6DB6F4" />
                  <stop offset="100%" stopColor="#94CCFA" />
                </linearGradient>
                <linearGradient id="skyCore" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#2F8CE8" />
                  <stop offset="100%" stopColor="#6DB6F4" />
                </linearGradient>
              </defs>

              {/* Outer light sky ribbon */}
              <path
                d="M 0,14 C 130,14 150,24 270,38 C 390,52 440,68 560,78 C 665,86 730,96 800,98 L 800,122 C 730,124 665,134 560,142 C 440,152 390,168 270,182 C 150,196 130,206 0,206 Z"
                fill="url(#skyOuter)"
              />
              {/* Middle sky ribbon */}
              <path
                d="M 0,32 C 130,32 150,42 270,54 C 390,66 440,78 560,86 C 665,93 730,101 800,103 L 800,117 C 730,119 665,127 560,134 C 440,142 390,154 270,166 C 150,178 130,188 0,188 Z"
                fill="url(#skyMid)"
              />
              {/* Deep core stream ribbon */}
              <path
                d="M 0,52 C 130,52 150,60 270,70 C 390,80 440,89 560,95 C 665,100 730,105 800,106 L 800,114 C 730,115 665,120 560,125 C 440,131 390,140 270,150 C 150,160 130,168 0,168 Z"
                fill="url(#skyCore)"
              />

              {/* Subtle vertical stage guide lines */}
              {[135, 325, 515, 690].map((x) => (
                <line key={x} x1={x} y1={14} x2={x} y2={208} stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.2" />
              ))}
            </svg>

            {/* Stage Labels Above */}
            <div className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-4 text-center text-[12px] font-medium text-[#4D4744]">
              <span>Enrolled</span>
              <span>Marks Entered</span>
              <span>Submitted</span>
              <span>Approved</span>
            </div>

            {/* White Pill Percentage Markers Centered on Stream */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 grid -translate-y-1/2 grid-cols-4 place-items-center">
              {[
                { val: '100%', label: 'Students' },
                { val: `${pctEntered}%`, label: 'Entered' },
                { val: `${pctSubmitted}%`, label: 'Submitted' },
                { val: `${pctApproved}%`, label: 'Approved' },
              ].map((st) => (
                <span
                  key={st.label}
                  className="rounded-full bg-white px-3.5 py-1 text-[12px] font-semibold text-[#1A120F] shadow-[0_2px_10px_rgba(26,18,15,0.12)]"
                >
                  {st.val}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Priority Tasks Card */}
        <div className="ems-card flex flex-col justify-between p-6 xl:col-span-4">
          <div>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[15px] font-medium text-[#1A120F]">Priority tasks</p>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="text-[32px] font-medium leading-none tracking-[-0.03em] text-[#1A120F]">
                    {sessionSheets.filter((m) => m.status !== 'Approved' && m.status !== 'Locked').length}
                  </span>
                  <span className="text-[12px] text-[#6B6460]">pending sheets</span>
                </div>
              </div>
              <button
                onClick={() => setActiveRoute(currentRole === 'teacher' ? 'marks' : 'approvals')}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1A120F] text-white transition hover:bg-[#332621]"
                title="View all pending"
              >
                <ArrowUpRight className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {priorityTasks.length === 0 ? (
                <p className="rounded-2xl bg-[#EBF5FE] px-4 py-3 text-[13px] font-medium text-[#1A120F]">
                  All subject mark sheets are approved &amp; ready for PDF printing.
                </p>
              ) : (
                priorityTasks.map((task) => (
                  <button
                    key={task.ms.id}
                    onClick={() => {
                      if (task.route === 'marks') {
                        setMarksFocus({ examId: task.ms.examId, classSectionId: task.ms.classSectionId, subjectId: task.ms.subjectId });
                      }
                      setActiveRoute(task.route);
                    }}
                    className="group block w-full text-left"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[13px]">
                      <span className="truncate font-medium text-[#1A120F] group-hover:text-[#2E86E5]">
                        {task.title}
                      </span>
                      <span className="shrink-0 text-[11.5px] text-[#7D7570]">{task.meta}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECEAE5]">
                      <div
                        className="h-full rounded-full bg-[#6DB6F4] transition-all duration-500"
                        style={{ width: `${task.pct}%` }}
                      />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 4-Column Lifecycle Kanban Board (Exact Elevio Layout & Featured Dark Card!) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {kanbanColumns.map((col) => (
          <div key={col.key} className="flex flex-col gap-3.5">
            <h2 className="px-1 text-[22px] font-normal tracking-[-0.02em] text-[#1A120F]">
              {col.title} <span className="text-[#6B6460]">({col.items.length})</span>
            </h2>

            {col.items.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-[#DAD7D1] bg-white/50 p-5 text-[12.5px] text-[#7D7570]">
                No exams in this stage right now.
              </div>
            ) : (
              col.items.slice(0, 3).map((card) => {
                const isSpotlight = card.id === spotlightExamId;
                return (
                  <button
                    key={card.id}
                    onClick={() => {
                      if (col.key === 'approved') {
                        setReportCardFocus({ examId: card.id });
                        setActiveRoute('report-cards');
                      } else if (col.key === 'review' && currentRole !== 'teacher') {
                        setActiveRoute('approvals');
                      } else {
                        setMarksFocus({ examId: card.id, classSectionId: card.exam.classSectionIds[0] });
                        setActiveRoute('marks');
                      }
                    }}
                    className={`group rounded-[22px] p-5 text-left transition duration-200 ${
                      isSpotlight
                        ? 'bg-[#1A120F] text-white shadow-[0_18px_36px_-18px_rgba(26,18,15,0.55)] xl:-rotate-[1.2deg] xl:hover:rotate-0'
                        : 'border border-[#ECEAE5] bg-white text-[#1A120F] hover:border-[#D4D1CC] hover:shadow-[0_10px_24px_-14px_rgba(26,18,15,0.16)]'
                    }`}
                  >
                    <h3 className={`text-[16px] font-semibold tracking-tight ${isSpotlight ? 'text-white' : 'text-[#1A120F]'}`}>
                      {card.title}
                    </h3>
                    <p className={`mt-2 line-clamp-3 text-[12.5px] leading-relaxed ${isSpotlight ? 'text-white/65' : 'text-[#6B6460]'}`}>
                      {card.subtitle}
                    </p>

                    <div className="mt-4">
                      <div className={`mb-1.5 flex items-center justify-between text-[11.5px] font-medium ${isSpotlight ? 'text-white/75' : 'text-[#5C5550]'}`}>
                        <span>Progress</span>
                        <span>{card.progress}%</span>
                      </div>
                      <div className={`h-1.5 w-full overflow-hidden rounded-full ${isSpotlight ? 'bg-white/15' : 'bg-[#ECEAE5]'}`}>
                        <div
                          className="h-full rounded-full bg-[#6DB6F4]"
                          style={{ width: `${Math.max(8, card.progress)}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center -space-x-2">
                        <img
                          src={generateAvatarSvgDataUrl(card.teacher.name, isSpotlight ? '#6DB6F4' : card.teacher.avatarColor)}
                          alt={card.teacher.name}
                          className={`h-7.5 w-7.5 rounded-full ring-2 ${isSpotlight ? 'ring-[#1A120F]' : 'ring-white'}`}
                        />
                        <span
                          className={`flex h-7.5 w-7.5 items-center justify-center rounded-full text-[10px] font-semibold ring-2 ${
                            isSpotlight ? 'bg-white/15 text-white ring-[#1A120F]' : 'bg-[#EBF5FE] text-[#1A120F] ring-white'
                          }`}
                        >
                          +{card.exam.classSectionIds.length}
                        </span>
                      </div>
                      <div className={`flex items-center gap-3 text-[11.5px] ${isSpotlight ? 'text-white/65' : 'text-[#7D7570]'}`}>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" /> {card.sheetsCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="h-3.5 w-3.5" /> {card.subjectCount}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
