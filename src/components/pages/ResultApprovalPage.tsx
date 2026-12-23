import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Unlock,
  RotateCcw,
  Calculator,
  History,
  AlertTriangle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { MarkSheetMeta } from '../../types/ems';
import { buildConsolidatedStudentReport, calculateComponentTotal, getExamComponentsForSubject } from '../../utils/calculations';
import { formatDate, getGradeBadgeStyle, getRoleLabel, getWorkflowBadgeStyle } from '../../utils/helpers';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, TabPills, inputCls } from '../ui/Common';

export const ResultApprovalPage: React.FC = () => {
  const { state, activeSession, currentRole, canApproveOrLock, updateMarkSheetStatus, deleteResultSnapshot, clearAuditLogs } = useEMS();
  const [tab, setTab] = useState<'queue' | 'snapshots' | 'audit'>('queue');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionModal, setActionModal] = useState<{ sheet: MarkSheetMeta; action: 'request_correction' | 'unlock' } | null>(null);
  const [comment, setComment] = useState('');
  const [inspectCsId, setInspectCsId] = useState<string | null>(null);

  const sessionSheets = useMemo(
    () =>
      state.markSheets
        .filter((ms) => ms.sessionId === activeSession.id)
        .filter((ms) => statusFilter === 'ALL' || ms.status === statusFilter),
    [state.markSheets, activeSession.id, statusFilter]
  );

  const getSheetStats = (ms: MarkSheetMeta) => {
    const exam = state.examinations.find((e) => e.id === ms.examId);
    const sub = state.subjects.find((s) => s.id === ms.subjectId);
    const students = state.students.filter((s) => s.classSectionId === ms.classSectionId);
    if (!exam || !sub || students.length === 0) return { incomplete: 0, avgPct: 0, total: 0 };
    const comps = getExamComponentsForSubject(exam, sub);
    let incomplete = 0;
    let sumPct = 0;
    let counted = 0;
    students.forEach((stu) => {
      const me = state.markEntries.find(
        (m) => m.examId === ms.examId && m.classSectionId === ms.classSectionId && m.subjectId === ms.subjectId && m.studentId === stu.id
      );
      const calc = calculateComponentTotal(me?.values, comps);
      if (calc.isIncomplete) incomplete++;
      else {
        sumPct += calc.maxMarks > 0 ? (calc.obtained / calc.maxMarks) * 100 : 0;
        counted++;
      }
    });
    return {
      incomplete,
      avgPct: counted > 0 ? Math.round((sumPct / counted) * 10) / 10 : 0,
      total: students.length,
    };
  };

  const inspectData = useMemo(() => {
    if (!inspectCsId) return null;
    const cs = state.classSections.find((c) => c.id === inspectCsId);
    if (!cs) return null;
    const sessionExams = state.examinations.filter((e) => e.sessionId === activeSession.id);
    const students = state.students.filter((s) => s.classSectionId === inspectCsId);
    return {
      cs,
      reports: students.map((stu) => buildConsolidatedStudentReport(stu, cs, state.subjects, sessionExams, state.markEntries, state.gradingConfig)),
    };
  }, [inspectCsId, state, activeSession.id]);

  if (!canApproveOrLock()) {
    return (
      <div className="space-y-5">
        <PageHeader title="Result Review & Approval" subtitle="Restricted to Examination In-charge & Super Administrator" />
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="Approval Permissions Required"
          description={`You are signed in as ${getRoleLabel(currentRole)}. Teachers can submit marks from the Marks Entry page, while approving & locking requires Examination In-charge or Super Admin access.`}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Result Calculation, Review & Approval"
        subtitle="Inspect calculated formulas, approve submitted sheets, lock final results & maintain full version snapshots / audit trail"
        badge={<Badge className="bg-[#EBF5FE] text-[#1A120F]">{sessionSheets.filter((m) => m.status === 'Submitted' || m.status === 'Under Review').length} awaiting review</Badge>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabPills
          active={tab}
          onChange={(id) => setTab(id as 'queue' | 'snapshots' | 'audit')}
          tabs={[
            { id: 'queue', label: 'Approval Queue', count: state.markSheets.filter((m) => m.sessionId === activeSession.id).length, icon: <ShieldCheck className="h-3.5 w-3.5" /> },
            { id: 'snapshots', label: 'Approved Snapshots', count: state.resultSnapshots.length, icon: <History className="h-3.5 w-3.5" /> },
            { id: 'audit', label: 'Audit Logs', count: state.auditLogs.length, icon: <Calculator className="h-3.5 w-3.5" /> },
          ]}
        />
        {tab === 'queue' && (
          <div className="inline-flex flex-wrap rounded-xl border border-[#E6E4DF] bg-[#F4F3F0] p-0.5 text-[11.5px] font-semibold">
            {['ALL', 'Submitted', 'Under Review', 'Correction Requested', 'Approved', 'Locked'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 transition ${statusFilter === st ? 'bg-white text-[#1A120F] shadow-xs' : 'text-[#66617B]'}`}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'queue' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="border-b border-[#ECEAE5] bg-[#F8F7F5] text-[11.5px] font-semibold text-[#736C68]">
                  <th className="px-5 py-3">Examination</th>
                  <th className="px-3 py-3">Class / Subject</th>
                  <th className="px-3 py-3">Completion</th>
                  <th className="px-3 py-3">Avg %</th>
                  <th className="px-3 py-3">Status / Version</th>
                  <th className="px-5 py-3 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE8] text-[13px]">
                {sessionSheets.map((ms) => {
                  const exam = state.examinations.find((e) => e.id === ms.examId);
                  const cs = state.classSections.find((c) => c.id === ms.classSectionId);
                  const sub = state.subjects.find((s) => s.id === ms.subjectId);
                  const stats = getSheetStats(ms);
                  return (
                    <tr key={ms.id} className="transition hover:bg-[#F4F9FE]">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#1A120F]">{exam?.shortName}</p>
                        <p className="text-[11px] text-[#837E99]">{exam?.term} · {exam?.classGroup}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-[#1A120F]">
                          Class {cs?.classLevel}-{cs?.section} · {sub?.name}
                        </p>
                        <p className="text-[11px] text-[#837E99]">Code {sub?.code}</p>
                      </td>
                      <td className="px-3 py-3">
                        {stats.incomplete > 0 ? (
                          <Badge className="bg-[#FEF5E6] text-[#B37212]">
                            <AlertTriangle className="h-3 w-3" /> {stats.incomplete}/{stats.total} Missing
                          </Badge>
                        ) : (
                          <Badge className="bg-[#E8F8F4] text-[#15846F]">
                            {stats.total}/{stats.total} Ready
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-3 font-bold text-[#1A120F]">{stats.avgPct}%</td>
                      <td className="px-3 py-3">
                        <Badge className={getWorkflowBadgeStyle(ms.status)}>
                          {ms.status === 'Locked' && <Lock className="h-3 w-3" />}
                          {ms.status} · v{ms.version}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <Button variant="ghost" size="sm" onClick={() => setInspectCsId(ms.classSectionId)}>
                            <Calculator className="h-3.5 w-3.5" /> Inspect Math
                          </Button>
                          {(ms.status === 'Submitted' || ms.status === 'Under Review' || ms.status === 'Draft') && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setComment('');
                                  setActionModal({ sheet: ms, action: 'request_correction' });
                                }}
                              >
                                <RotateCcw className="h-3.5 w-3.5" /> Return
                              </Button>
                              <Button variant="mint" size="sm" onClick={() => updateMarkSheetStatus(ms.id, 'approve')}>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </Button>
                            </>
                          )}
                          {ms.status === 'Approved' && (
                            <Button variant="dark" size="sm" onClick={() => updateMarkSheetStatus(ms.id, 'lock')}>
                              <Lock className="h-3.5 w-3.5" /> Lock
                            </Button>
                          )}
                          {ms.status === 'Locked' && currentRole === 'super_admin' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setComment('');
                                setActionModal({ sheet: ms, action: 'unlock' });
                              }}
                            >
                              <Unlock className="h-3.5 w-3.5" /> Unlock
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'snapshots' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {state.resultSnapshots.map((snap) => {
            const ex = state.examinations.find((e) => e.id === snap.examId);
            const cs = state.classSections.find((c) => c.id === snap.classSectionId);
            return (
              <Card key={snap.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#1A120F]">{ex?.shortName || 'Examination'}</h3>
                    <p className="text-xs text-[#6B6460]">Class {cs?.classLevel}-{cs?.section} · Version v{snap.version}</p>
                  </div>
                  <Badge className="bg-[#E8F8F4] text-[#15846F]">Snapshot</Badge>
                </div>
                <p className="mt-2.5 text-[12px] text-[#5B5672]">{snap.note}</p>
                <div className="mt-3 flex items-center justify-between border-t border-[#ECEAE5] pt-2.5 text-[11px] text-[#837E99]">
                  <span>{snap.avgPercentage > 0 ? `Avg ${snap.avgPercentage}% · P:${snap.passCount}/F:${snap.failCount} · ` : ''}By {snap.approvedBy}</span>
                  <div className="flex items-center gap-2">
                    <span>{formatDate(snap.approvedAt)}</span>
                    {currentRole === 'super_admin' && (
                      <button
                        onClick={() => deleteResultSnapshot(snap.id)}
                        className="rounded p-1 text-[#837E99] hover:bg-[#FDF0F2] hover:text-[#C4314B]"
                        title="Delete Snapshot"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'audit' && (
        <Card className="divide-y divide-[#EFECE8]">
          {currentRole === 'super_admin' && state.auditLogs.length > 0 && (
            <div className="flex items-center justify-between bg-[#F8F7F5] px-5 py-2.5">
              <span className="text-[12px] font-medium text-[#6B6460]">{state.auditLogs.length} logged event(s)</span>
              <Button variant="ghost" size="sm" className="text-[#C4314B] hover:bg-[#FDF0F2]" onClick={clearAuditLogs}>
                <Trash2 className="h-3.5 w-3.5" /> Clear Logs
              </Button>
            </div>
          )}
          {state.auditLogs.map((log) => (
            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[12.5px]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-[#EBF5FE] text-[#1A120F]">{log.action}</Badge>
                  <span className="font-bold text-[#1A120F]">{log.entity}</span>
                </div>
                <p className="mt-0.5 text-[#5E5973]">{log.details}</p>
                {log.reason && <p className="mt-0.5 text-[11.5px] font-medium text-[#C22D4E]">Reason: {log.reason}</p>}
              </div>
              <div className="text-right text-[11.5px] text-[#837E99]">
                <p className="font-semibold text-[#47435B]">{log.actorName}</p>
                <p>{new Date(log.timestamp).toLocaleString('en-IN')}</p>
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Formula Breakdown Inspector Modal */}
      <Modal
        open={Boolean(inspectData)}
        onClose={() => setInspectCsId(null)}
        title={inspectData ? `Live Formula Breakdown · Class ${inspectData.cs.classLevel}-${inspectData.cs.section} (${inspectData.cs.classGroup})` : ''}
        subtitle="Shows exact Best-of-Two periodic test selection, Term I 40% / Term II 60% weightages & separate Theory/Practical pass verification"
        size="full"
      >
        {inspectData && (
          <div className="space-y-4">
            {inspectData.reports.slice(0, 4).map((rep) => (
              <div key={rep.student.id} className="rounded-2xl border border-[#E6E4DF] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-bold text-[#1A120F]">{rep.student.name} (Roll {rep.student.rollNo})</p>
                    <p className="text-xs text-[#6B6460]">{rep.student.admissionNo}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-[#EBF5FE] text-[#1A120F]">{rep.totalObtained}/{rep.totalMax} ({rep.percentage}%)</Badge>
                    <Badge className={`border ${getGradeBadgeStyle(rep.overallGrade)}`}>{rep.overallGrade}</Badge>
                    <Badge className={rep.passedAll ? 'bg-[#E8F8F4] text-[#15846F]' : 'bg-[#FDECEF] text-[#C22D4E]'}>{rep.resultStatus}</Badge>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F7F5] text-[#6B6460]">
                      <tr>
                        <th className="px-3 py-2">Subject</th>
                        <th className="px-3 py-2">Best-of-2 Picked</th>
                        <th className="px-3 py-2">Calculation Formula</th>
                        <th className="px-3 py-2 text-center">Final</th>
                        <th className="px-3 py-2 text-center">Grade</th>
                        <th className="px-3 py-2 text-right">Pass Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEAE5]">
                      {rep.subjects.map((sub) => (
                        <tr key={sub.subject.id}>
                          <td className="px-3 py-2 font-semibold">{sub.subject.name}</td>
                          <td className="px-3 py-2 text-[#1A120F] font-semibold">
                            {[...sub.bestTerm1Tests, ...sub.bestTerm2Tests].join(', ') || '—'}
                          </td>
                          <td className="px-3 py-2 text-[#5E5973]">{sub.formulaSummary}</td>
                          <td className="px-3 py-2 text-center font-bold">{sub.finalObtained}/100</td>
                          <td className="px-3 py-2 text-center">
                            <Badge className={`border ${getGradeBadgeStyle(sub.grade)}`}>{sub.grade}</Badge>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <span className={sub.passed ? 'font-bold text-[#15846F]' : 'font-bold text-[#C22D4E]'}>{sub.statusText}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Comment / Reason Modal */}
      <Modal
        open={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={actionModal?.action === 'unlock' ? 'Authorized Result Unlock' : 'Request Marks Correction'}
        subtitle="A mandatory reason is recorded permanently in the Audit Log"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActionModal(null)}>Cancel</Button>
            <Button
              variant={actionModal?.action === 'unlock' ? 'danger' : 'primary'}
              disabled={!comment.trim()}
              onClick={() => {
                if (actionModal) updateMarkSheetStatus(actionModal.sheet.id, actionModal.action, comment.trim());
                setActionModal(null);
              }}
            >
              Confirm Action
            </Button>
          </>
        }
      >
        <input
          autoFocus
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Enter reason / correction instruction..."
          className={inputCls}
        />
      </Modal>
    </div>
  );
};
