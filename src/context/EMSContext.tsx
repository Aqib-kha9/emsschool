import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { buildSeedData } from '../data/seedData';
import type {
  AcademicSession,
  CoScholasticEntry,
  EMSState,
  Examination,
  GradingConfig,
  MarkComponentValues,
  MarkSheetMeta,
  NavRoute,
  SchoolClassSection,
  SchoolProfile,
  Student,
  Subject,
  TimetableSlot,
  UserAccount,
  UserRole,
} from '../types/ems';
import { calculateComponentTotal, getExamComponentsForSubject } from '../utils/calculations';
import { uid } from '../utils/helpers';

const STORAGE_KEY = 'edupulse_ems_state_v2';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

interface EMSContextValue {
  state: EMSState;
  currentUser: UserAccount;
  currentRole: UserRole;
  activeSession: AcademicSession;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // Navigation quick context
  reportCardFocus: { studentId?: string; examId?: string; classSectionId?: string } | null;
  setReportCardFocus: (ctx: { studentId?: string; examId?: string; classSectionId?: string } | null) => void;
  marksFocus: { examId?: string; classSectionId?: string; subjectId?: string } | null;
  setMarksFocus: (ctx: { examId?: string; classSectionId?: string; subjectId?: string } | null) => void;

  // User & Session switching
  switchUser: (userId: string) => void;
  switchSession: (sessionId: string) => void;

  // School Profile
  updateSchoolProfile: (patch: Partial<SchoolProfile>) => void;

  // Users CRUD
  saveUser: (user: Omit<UserAccount, 'id' | 'lastLogin'> & { id?: string }) => void;
  deleteUser: (id: string) => void;

  // Sessions CRUD
  saveSession: (sess: Omit<AcademicSession, 'id'> & { id?: string }) => void;
  setActiveSessionRecord: (id: string) => void;
  deleteSession: (id: string) => void;

  // Class & Sections CRUD
  saveClassSection: (cs: Omit<SchoolClassSection, 'id'> & { id?: string }) => void;
  deleteClassSection: (id: string) => void;

  // Subjects CRUD
  saveSubject: (sub: Omit<Subject, 'id'> & { id?: string }) => void;
  deleteSubject: (id: string) => void;

  // Students CRUD + Bulk + Promotion
  saveStudent: (stu: Omit<Student, 'id' | 'history'> & { id?: string; history?: Student['history'] }) => void;
  deleteStudent: (id: string) => void;
  bulkImportStudents: (newStudents: Omit<Student, 'id' | 'history'>[]) => void;
  promoteStudents: (studentIds: string[], targetSessionId: string, targetClassSectionId: string) => void;

  // Examinations CRUD + Lifecycle
  saveExamination: (ex: Omit<Examination, 'id' | 'createdAt'> & { id?: string }) => void;
  deleteExamination: (id: string) => void;
  updateExaminationStatus: (id: string, status: Examination['status']) => void;

  // Marks & Workflow
  saveMarkSheetEntries: (
    examId: string,
    classSectionId: string,
    subjectId: string,
    entries: { studentId: string; values: MarkComponentValues; remark?: string }[],
    submitForReview?: boolean
  ) => void;
  clearMarkSheet: (examId: string, classSectionId: string, subjectId: string) => void;
  updateMarkSheetStatus: (
    sheetId: string,
    action: 'submit' | 'approve' | 'lock' | 'request_correction' | 'unlock',
    comment?: string
  ) => void;

  // Co-Scholastic
  saveCoScholasticEntries: (entries: CoScholasticEntry[]) => void;
  deleteCoScholasticEntry: (id: string) => void;

  // Grading Config
  updateGradingConfig: (config: GradingConfig) => void;

  // Timetable CRUD & Publish (Old SOW Sec 3.9)
  saveTimetableSlot: (slot: Omit<TimetableSlot, 'id'> & { id?: string }) => void;
  deleteTimetableSlot: (id: string) => void;
  toggleTimetablePublish: (examId: string, classSectionId: string, published: boolean) => void;
  copyTimetableToSection: (examId: string, sourceCsId: string, targetCsId: string) => void;

  // Snapshots & Audit Logs cleanup
  deleteResultSnapshot: (id: string) => void;
  clearAuditLogs: () => void;

  // Backup & Restore JSON (Old SOW Sec 3.11)
  restoreFullBackup: (backupState: EMSState) => void;

  // RBAC Helpers
  canAccessClassSection: (csId: string) => boolean;
  canAccessSubject: (subjectId: string) => boolean;
  canApproveOrLock: () => boolean;
  canManageSystem: () => boolean;
}

const EMSContext = createContext<EMSContextValue | null>(null);

function loadInitialState(): EMSState {
  const seed = buildSeedData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as EMSState;
      if (parsed && parsed.schoolProfile && Array.isArray(parsed.students) && parsed.students.length > 0) {
        return {
          ...seed,
          ...parsed,
          schoolProfile: {
            ...seed.schoolProfile,
            ...parsed.schoolProfile,
            reportCardTemplate: parsed.schoolProfile?.reportCardTemplate || seed.schoolProfile.reportCardTemplate,
            timetableTemplate: parsed.schoolProfile?.timetableTemplate || seed.schoolProfile.timetableTemplate,
          },
          timetable: Array.isArray(parsed.timetable) && parsed.timetable.length > 0 ? parsed.timetable : seed.timetable,
          gradingConfig: {
            ...seed.gradingConfig,
            ...parsed.gradingConfig,
            assessmentRules: parsed.gradingConfig?.assessmentRules || seed.gradingConfig.assessmentRules,
          },
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return seed;
}

export const EMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<EMSState>(loadInitialState);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [reportCardFocus, setReportCardFocus] = useState<{ studentId?: string; examId?: string; classSectionId?: string } | null>(null);
  const [marksFocus, setMarksFocus] = useState<{ examId?: string; classSectionId?: string; subjectId?: string } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage quota fallback
    }
  }, [state]);

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('t');
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) || state.users[0];
  const currentRole = currentUser.role;
  const activeSession = state.sessions.find((s) => s.id === state.activeSessionId) || state.sessions[0];

  const logAudit = (prev: EMSState, action: string, entity: string, details: string, reason?: string): EMSState['auditLogs'] => [
    {
      id: uid('al'),
      timestamp: new Date().toISOString(),
      actorName: prev.users.find((u) => u.id === prev.currentUserId)?.name || 'System',
      actorRole: prev.users.find((u) => u.id === prev.currentUserId)?.role || 'super_admin',
      action,
      entity,
      details,
      reason,
    },
    ...prev.auditLogs.slice(0, 79),
  ];

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(buildSeedData());
    setActiveRoute('dashboard');
    notify('Demo data restored to original SOW seed.', 'info');
  }, [notify]);

  const switchUser = useCallback((userId: string) => {
    setState((prev) => {
      const target = prev.users.find((u) => u.id === userId);
      if (!target) return prev;
      notify(`Switched view to ${target.name} (${target.designation})`, 'info');
      return { ...prev, currentUserId: userId };
    });
  }, [notify]);

  const switchSession = useCallback((sessionId: string) => {
    setState((prev) => {
      const target = prev.sessions.find((s) => s.id === sessionId);
      if (!target) return prev;
      notify(`Viewing Academic Session ${target.name}`, 'info');
      return { ...prev, activeSessionId: sessionId };
    });
  }, [notify]);

  const updateSchoolProfile = useCallback((patch: Partial<SchoolProfile>) => {
    setState((prev) => ({
      ...prev,
      schoolProfile: { ...prev.schoolProfile, ...patch },
      auditLogs: logAudit(prev, 'Profile Updated', 'School Profile', 'Updated school branding and report card configuration.'),
    }));
    notify('School profile saved. All report cards updated!');
  }, [notify]);

  const saveUser = useCallback((user: Omit<UserAccount, 'id' | 'lastLogin'> & { id?: string }) => {
    setState((prev) => {
      const exists = user.id && prev.users.some((u) => u.id === user.id);
      const nextUser: UserAccount = {
        ...user,
        id: exists ? user.id! : uid('usr'),
        lastLogin: new Date().toISOString(),
      };
      return {
        ...prev,
        users: exists ? prev.users.map((u) => (u.id === nextUser.id ? nextUser : u)) : [nextUser, ...prev.users],
        auditLogs: logAudit(prev, exists ? 'User Updated' : 'User Created', nextUser.name, `Role: ${nextUser.role}`),
      };
    });
    notify(user.id ? 'User account updated.' : 'New user account created.');
  }, [notify]);

  const deleteUser = useCallback((id: string) => {
    setState((prev) => {
      if (id === prev.currentUserId) return prev;
      const target = prev.users.find((u) => u.id === id);
      return {
        ...prev,
        users: prev.users.filter((u) => u.id !== id),
        classSections: prev.classSections.map((cs) => (cs.classTeacherId === id ? { ...cs, classTeacherId: '' } : cs)),
        timetable: prev.timetable.map((t) => (t.invigilatorId === id ? { ...t, invigilatorId: '' } : t)),
        auditLogs: logAudit(prev, 'User Deleted', target?.name || id, 'Removed user access & cleared teacher/invigilator assignments.'),
      };
    });
    notify('User account removed.', 'info');
  }, [notify]);

  const saveSession = useCallback((sess: Omit<AcademicSession, 'id'> & { id?: string }) => {
    setState((prev) => {
      const exists = sess.id && prev.sessions.some((s) => s.id === sess.id);
      const nextSess: AcademicSession = { ...sess, id: exists ? sess.id! : uid('sess') };
      let list = exists ? prev.sessions.map((s) => (s.id === nextSess.id ? nextSess : s)) : [nextSess, ...prev.sessions];
      if (nextSess.isActive) {
        list = list.map((s) => ({ ...s, isActive: s.id === nextSess.id, status: s.id === nextSess.id ? 'Active' : s.status === 'Active' ? 'Archived' : s.status }));
      }
      return {
        ...prev,
        sessions: list,
        activeSessionId: nextSess.isActive ? nextSess.id : prev.activeSessionId,
        auditLogs: logAudit(prev, exists ? 'Session Updated' : 'Session Created', nextSess.name, `Status: ${nextSess.status}`),
      };
    });
    notify(sess.id ? 'Academic session updated.' : 'Academic session created.');
  }, [notify]);

  const setActiveSessionRecord = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      activeSessionId: id,
      sessions: prev.sessions.map((s) => ({
        ...s,
        isActive: s.id === id,
        status: s.id === id ? 'Active' : s.status === 'Active' ? 'Archived' : s.status,
      })),
    }));
    notify('Active academic session changed.');
  }, [notify]);

  const deleteSession = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.sessions.find((s) => s.id === id);
      if (target?.isActive) return prev;
      const nextSessions = prev.sessions.filter((s) => s.id !== id);
      return {
        ...prev,
        sessions: nextSessions,
        activeSessionId: prev.activeSessionId === id ? nextSessions[0]?.id || '' : prev.activeSessionId,
        classSections: prev.classSections.filter((c) => c.sessionId !== id),
        students: prev.students.filter((s) => s.sessionId !== id),
        examinations: prev.examinations.filter((e) => e.sessionId !== id),
        markEntries: prev.markEntries.filter((m) => m.sessionId !== id),
        markSheets: prev.markSheets.filter((ms) => ms.sessionId !== id),
        coScholastic: prev.coScholastic.filter((c) => c.sessionId !== id),
        timetable: prev.timetable.filter((t) => t.sessionId !== id),
        resultSnapshots: prev.resultSnapshots.filter((r) => r.sessionId !== id),
        auditLogs: logAudit(prev, 'Session Deleted', target?.name || id, 'Deleted archived session & dependent records.'),
      };
    });
    notify('Session and associated records removed.', 'info');
  }, [notify]);

  const saveClassSection = useCallback((cs: Omit<SchoolClassSection, 'id'> & { id?: string }) => {
    setState((prev) => {
      const exists = cs.id && prev.classSections.some((c) => c.id === cs.id);
      const nextCs: SchoolClassSection = { ...cs, id: exists ? cs.id! : uid('cs') };
      // Cascade updated classLevel / section / stream to enrolled students!
      const updatedStudents = exists
        ? prev.students.map((st) =>
            st.classSectionId === nextCs.id
              ? { ...st, classLevel: nextCs.classLevel, section: nextCs.section, stream: nextCs.stream }
              : st
          )
        : prev.students;
      return {
        ...prev,
        classSections: exists ? prev.classSections.map((c) => (c.id === nextCs.id ? nextCs : c)) : [...prev.classSections, nextCs],
        students: updatedStudents,
        auditLogs: logAudit(prev, exists ? 'Class Updated' : 'Class Added', `Class ${nextCs.classLevel}-${nextCs.section}`, `Stream: ${nextCs.stream}`),
      };
    });
    notify(cs.id ? 'Class / section updated & synced to students.' : 'New class section added.');
  }, [notify]);

  const deleteClassSection = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.classSections.find((c) => c.id === id);
      return {
        ...prev,
        classSections: prev.classSections.filter((c) => c.id !== id),
        students: prev.students.filter((s) => s.classSectionId !== id),
        markEntries: prev.markEntries.filter((m) => m.classSectionId !== id),
        markSheets: prev.markSheets.filter((ms) => ms.classSectionId !== id),
        coScholastic: prev.coScholastic.filter((c) => c.classSectionId !== id),
        timetable: prev.timetable.filter((t) => t.classSectionId !== id),
        resultSnapshots: prev.resultSnapshots.filter((r) => r.classSectionId !== id),
        examinations: prev.examinations.map((e) => ({ ...e, classSectionIds: e.classSectionIds.filter((cid) => cid !== id) })),
        users: prev.users.map((u) => ({ ...u, assignedClassSectionIds: u.assignedClassSectionIds.filter((cid) => cid !== id) })),
        auditLogs: logAudit(prev, 'Class Deleted', target ? `${target.classLevel}-${target.section}` : id, 'Removed section & cleaned dependent references.'),
      };
    });
    notify('Class section removed cleanly.', 'info');
  }, [notify]);

  const saveSubject = useCallback((sub: Omit<Subject, 'id'> & { id?: string }) => {
    setState((prev) => {
      const exists = sub.id && prev.subjects.some((s) => s.id === sub.id);
      const nextSub: Subject = { ...sub, id: exists ? sub.id! : uid('sub') };
      return {
        ...prev,
        subjects: exists ? prev.subjects.map((s) => (s.id === nextSub.id ? nextSub : s)) : [...prev.subjects, nextSub],
        auditLogs: logAudit(prev, exists ? 'Subject Updated' : 'Subject Added', `${nextSub.code} - ${nextSub.name}`, `Total Max: ${nextSub.totalMax}`),
      };
    });
    notify(sub.id ? 'Subject updated.' : 'New subject created.');
  }, [notify]);

  const deleteSubject = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.subjects.find((s) => s.id === id);
      return {
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        students: prev.students.map((st) => ({ ...st, subjectIds: st.subjectIds.filter((sid) => sid !== id) })),
        examinations: prev.examinations.map((ex) => ({ ...ex, subjectIds: ex.subjectIds.filter((sid) => sid !== id) })),
        users: prev.users.map((u) => ({ ...u, assignedSubjectIds: u.assignedSubjectIds.filter((sid) => sid !== id) })),
        markEntries: prev.markEntries.filter((m) => m.subjectId !== id),
        markSheets: prev.markSheets.filter((ms) => ms.subjectId !== id),
        timetable: prev.timetable.filter((t) => t.subjectId !== id),
        resultSnapshots: prev.resultSnapshots.filter((r) => r.subjectId !== id),
        auditLogs: logAudit(prev, 'Subject Deleted', target?.name || id, 'Removed subject & cleaned dependent mappings.'),
      };
    });
    notify('Subject removed and unmapped everywhere.', 'info');
  }, [notify]);

  const saveStudent = useCallback((stu: Omit<Student, 'id' | 'history'> & { id?: string; history?: Student['history'] }) => {
    setState((prev) => {
      const exists = stu.id && prev.students.some((s) => s.id === stu.id);
      const sessName = prev.sessions.find((s) => s.id === stu.sessionId)?.name || '';
      const nextStu: Student = {
        ...stu,
        id: exists ? stu.id! : uid('stu'),
        history: stu.history || [
          {
            id: uid('h'),
            date: new Date().toISOString().slice(0, 10),
            sessionName: sessName,
            event: exists ? 'Profile Updated' : 'Admitted / Added',
            details: `Class ${stu.classLevel}-${stu.section} (${stu.stream})`,
          },
        ],
      };
      return {
        ...prev,
        students: exists ? prev.students.map((s) => (s.id === nextStu.id ? nextStu : s)) : [nextStu, ...prev.students],
        auditLogs: logAudit(prev, exists ? 'Student Updated' : 'Student Added', nextStu.name, `Adm: ${nextStu.admissionNo} | Roll: ${nextStu.rollNo}`),
      };
    });
    notify(stu.id ? 'Student record updated.' : 'Student added successfully.');
  }, [notify]);

  const deleteStudent = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.students.find((s) => s.id === id);
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        markEntries: prev.markEntries.filter((m) => m.studentId !== id),
        coScholastic: prev.coScholastic.filter((c) => c.studentId !== id),
        auditLogs: logAudit(prev, 'Student Deleted', target?.name || id, `Adm: ${target?.admissionNo || ''}`),
      };
    });
    notify('Student record removed.', 'info');
  }, [notify]);

  const bulkImportStudents = useCallback((newStudents: Omit<Student, 'id' | 'history'>[]) => {
    setState((prev) => {
      const created: Student[] = newStudents.map((stu) => {
        const sessName = prev.sessions.find((s) => s.id === stu.sessionId)?.name || '';
        return {
          ...stu,
          id: uid('stu'),
          history: [
            {
              id: uid('h'),
              date: new Date().toISOString().slice(0, 10),
              sessionName: sessName,
              event: 'Bulk Excel Import',
              details: `Imported to Class ${stu.classLevel}-${stu.section}`,
            },
          ],
        };
      });
      return {
        ...prev,
        students: [...created, ...prev.students],
        auditLogs: logAudit(prev, 'Bulk Import', 'Students', `Imported ${created.length} student records via Excel/CSV.`),
      };
    });
    notify(`Imported ${newStudents.length} students into the system!`);
  }, [notify]);

  const promoteStudents = useCallback((studentIds: string[], targetSessionId: string, targetClassSectionId: string) => {
    setState((prev) => {
      const targetCs = prev.classSections.find((c) => c.id === targetClassSectionId);
      const targetSess = prev.sessions.find((s) => s.id === targetSessionId);
      if (!targetCs || !targetSess) return prev;

      const updated = prev.students.map((stu) => {
        if (!studentIds.includes(stu.id)) return stu;
        return {
          ...stu,
          status: 'Promoted' as const,
          history: [
            {
              id: uid('h'),
              date: new Date().toISOString().slice(0, 10),
              sessionName: targetSess.name,
              event: 'Promoted / Transferred',
              details: `Promoted from ${stu.classLevel}-${stu.section} to Class ${targetCs.classLevel}-${targetCs.section} (${targetSess.name})`,
            },
            ...stu.history,
          ],
        };
      });

      const promotedCopies: Student[] = studentIds
        .map((id) => prev.students.find((s) => s.id === id))
        .filter((s): s is Student => Boolean(s))
        .map((stu, i) => ({
          ...stu,
          id: uid('stu'),
          sessionId: targetSessionId,
          classSectionId: targetClassSectionId,
          classLevel: targetCs.classLevel,
          section: targetCs.section,
          stream: targetCs.stream,
          rollNo: `${targetCs.section}${String(50 + i).padStart(2, '0')}`,
          status: 'Active',
          history: [
            {
              id: uid('h'),
              date: new Date().toISOString().slice(0, 10),
              sessionName: targetSess.name,
              event: 'Session Transfer',
              details: `Joined Class ${targetCs.classLevel}-${targetCs.section} from Class ${stu.classLevel}-${stu.section}.`,
            },
            ...stu.history,
          ],
        }));

      return {
        ...prev,
        students: [...promotedCopies, ...updated],
        auditLogs: logAudit(prev, 'Student Promotion', `${studentIds.length} students`, `Promoted to ${targetCs.classLevel}-${targetCs.section} (${targetSess.name}).`),
      };
    });
    notify(`Promoted ${studentIds.length} student(s). Previous session history preserved!`);
  }, [notify]);

  const saveExamination = useCallback((ex: Omit<Examination, 'id' | 'createdAt'> & { id?: string }) => {
    setState((prev) => {
      const exists = ex.id && prev.examinations.some((e) => e.id === ex.id);
      const nextEx: Examination = {
        ...ex,
        id: exists ? ex.id! : uid('ex'),
        createdAt: exists ? prev.examinations.find((e) => e.id === ex.id)!.createdAt : new Date().toISOString().slice(0, 10),
      };
      return {
        ...prev,
        examinations: exists ? prev.examinations.map((e) => (e.id === nextEx.id ? nextEx : e)) : [nextEx, ...prev.examinations],
        auditLogs: logAudit(prev, exists ? 'Exam Updated' : 'Exam Created', nextEx.name, `Classes: ${nextEx.applicableClassLevels.join(', ')} | Status: ${nextEx.status}`),
      };
    });
    notify(ex.id ? 'Examination configuration updated.' : 'New examination created.');
  }, [notify]);

  const deleteExamination = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.examinations.find((e) => e.id === id);
      return {
        ...prev,
        examinations: prev.examinations.filter((e) => e.id !== id),
        markEntries: prev.markEntries.filter((m) => m.examId !== id),
        markSheets: prev.markSheets.filter((ms) => ms.examId !== id),
        timetable: prev.timetable.filter((t) => t.examId !== id),
        resultSnapshots: prev.resultSnapshots.filter((r) => r.examId !== id),
        auditLogs: logAudit(prev, 'Exam Deleted', target?.name || id, 'Deleted examination, marks, timetable & snapshots.'),
      };
    });
    notify('Examination and dependent schedules removed.', 'info');
  }, [notify]);

  const updateExaminationStatus = useCallback((id: string, status: Examination['status']) => {
    setState((prev) => {
      const target = prev.examinations.find((e) => e.id === id);
      return {
        ...prev,
        examinations: prev.examinations.map((e) => (e.id === id ? { ...e, status } : e)),
        auditLogs: logAudit(prev, 'Exam Status Changed', target?.name || id, `Moved lifecycle state to ${status}`),
      };
    });
    notify(`Examination status set to ${status}.`);
  }, [notify]);

  const saveMarkSheetEntries = useCallback(
    (
      examId: string,
      classSectionId: string,
      subjectId: string,
      entries: { studentId: string; values: MarkComponentValues; remark?: string }[],
      submitForReview = false
    ) => {
      setState((prev) => {
        const actorName = prev.users.find((u) => u.id === prev.currentUserId)?.name || 'User';
        const now = new Date().toISOString();
        const sheetId = `${examId}__${classSectionId}__${subjectId}`;
        const existingOther = prev.markEntries.filter(
          (m) => !(m.examId === examId && m.classSectionId === classSectionId && m.subjectId === subjectId)
        );
        const updatedEntries = entries.map((e) => ({
          id: `me_${sheetId}_${e.studentId}`,
          sessionId: prev.activeSessionId,
          examId,
          classSectionId,
          subjectId,
          studentId: e.studentId,
          values: e.values,
          remark: e.remark,
          updatedAt: now,
          updatedBy: actorName,
        }));

        const existingSheet = prev.markSheets.find((ms) => ms.id === sheetId);
        const nextSheet: MarkSheetMeta = {
          id: sheetId,
          sessionId: prev.activeSessionId,
          examId,
          classSectionId,
          subjectId,
          status: submitForReview ? 'Submitted' : existingSheet?.status === 'Correction Requested' ? 'Draft' : existingSheet?.status || 'Draft',
          submittedBy: submitForReview ? actorName : existingSheet?.submittedBy,
          submittedAt: submitForReview ? now : existingSheet?.submittedAt,
          reviewComment: submitForReview ? undefined : existingSheet?.reviewComment,
          version: existingSheet?.version || 1,
        };

        const markSheets = existingSheet
          ? prev.markSheets.map((ms) => (ms.id === sheetId ? nextSheet : ms))
          : [nextSheet, ...prev.markSheets];

        const exName = prev.examinations.find((e) => e.id === examId)?.shortName || examId;
        const subName = prev.subjects.find((s) => s.id === subjectId)?.name || subjectId;
        const cs = prev.classSections.find((c) => c.id === classSectionId);

        return {
          ...prev,
          markEntries: [...existingOther, ...updatedEntries],
          markSheets,
          auditLogs: logAudit(
            prev,
            submitForReview ? 'Marks Submitted' : 'Marks Saved',
            `${exName} · ${cs?.classLevel}-${cs?.section} · ${subName}`,
            submitForReview ? `Submitted ${entries.length} student marks for review.` : `Saved draft for ${entries.length} students.`
          ),
        };
      });
      notify(submitForReview ? 'Marks submitted to Examination In-charge for review!' : 'Marks saved as draft.');
    },
    [notify]
  );

  const updateMarkSheetStatus = useCallback(
    (sheetId: string, action: 'submit' | 'approve' | 'lock' | 'request_correction' | 'unlock', comment?: string) => {
      setState((prev) => {
        const actorName = prev.users.find((u) => u.id === prev.currentUserId)?.name || 'User';
        const now = new Date().toISOString();
        const sheet = prev.markSheets.find((ms) => ms.id === sheetId);
        if (!sheet) return prev;

        let nextStatus: MarkSheetMeta['status'] = sheet.status;
        let nextVersion = sheet.version;
        let snapshotToAdd = null;

        if (action === 'submit') nextStatus = 'Submitted';
        if (action === 'approve') {
          nextStatus = 'Approved';
          const ex = prev.examinations.find((e) => e.id === sheet.examId);
          const sub = prev.subjects.find((s) => s.id === sheet.subjectId);
          const stus = prev.students.filter((s) => s.classSectionId === sheet.classSectionId);
          let sumPct = 0;
          let passCount = 0;
          let failCount = 0;
          if (ex && sub) {
            const comps = getExamComponentsForSubject(ex, sub);
            stus.forEach((st) => {
              const me = prev.markEntries.find(
                (m) => m.examId === sheet.examId && m.classSectionId === sheet.classSectionId && m.subjectId === sheet.subjectId && m.studentId === st.id
              );
              const calc = calculateComponentTotal(me?.values, comps);
              const pct = calc.maxMarks > 0 ? (calc.obtained / calc.maxMarks) * 100 : 0;
              sumPct += pct;
              if (pct >= (prev.gradingConfig.minPassPercentage || 33) && !calc.isIncomplete) passCount++;
              else failCount++;
            });
          }
          snapshotToAdd = {
            id: uid('snap'),
            sessionId: sheet.sessionId,
            examId: sheet.examId,
            classSectionId: sheet.classSectionId,
            subjectId: sheet.subjectId,
            version: sheet.version,
            approvedAt: now,
            approvedBy: actorName,
            avgPercentage: stus.length > 0 ? Math.round((sumPct / stus.length) * 10) / 10 : 0,
            passCount,
            failCount,
            note: comment || 'Approved via Result Review Desk',
          };
        }
        if (action === 'lock') nextStatus = 'Locked';
        if (action === 'request_correction') nextStatus = 'Correction Requested';
        if (action === 'unlock') {
          nextStatus = 'Draft';
          nextVersion = sheet.version + 1;
        }

        const nextSheet: MarkSheetMeta = {
          ...sheet,
          status: nextStatus,
          version: nextVersion,
          reviewComment: comment ?? sheet.reviewComment,
          approvedBy: action === 'approve' ? actorName : sheet.approvedBy,
          approvedAt: action === 'approve' ? now : sheet.approvedAt,
          lockedBy: action === 'lock' ? actorName : action === 'unlock' ? undefined : sheet.lockedBy,
          lockedAt: action === 'lock' ? now : action === 'unlock' ? undefined : sheet.lockedAt,
        };

        const exName = prev.examinations.find((e) => e.id === sheet.examId)?.shortName || '';
        const subName = prev.subjects.find((s) => s.id === sheet.subjectId)?.name || '';
        const cs = prev.classSections.find((c) => c.id === sheet.classSectionId);

        return {
          ...prev,
          markSheets: prev.markSheets.map((ms) => (ms.id === sheetId ? nextSheet : ms)),
          resultSnapshots: snapshotToAdd ? [snapshotToAdd, ...prev.resultSnapshots] : prev.resultSnapshots,
          auditLogs: logAudit(
            prev,
            action === 'unlock' ? 'Result Unlocked' : `Sheet ${nextStatus}`,
            `${exName} · ${cs?.classLevel}-${cs?.section} · ${subName}`,
            `Version v${nextVersion}${comment ? ` — ${comment}` : ''}`,
            action === 'unlock' ? comment : undefined
          ),
        };
      });
      const labels: Record<typeof action, string> = {
        submit: 'Mark sheet submitted for review.',
        approve: 'Result approved & snapshot saved!',
        lock: 'Result locked. Teacher edits disabled.',
        request_correction: 'Correction requested & returned to teacher.',
        unlock: 'Result unlocked for authorized revision (logged).',
      };
      notify(labels[action], action === 'request_correction' || action === 'unlock' ? 'warning' : 'success');
    },
    [notify]
  );

  const clearMarkSheet = useCallback((examId: string, classSectionId: string, subjectId: string) => {
    setState((prev) => {
      const sheetId = `${examId}__${classSectionId}__${subjectId}`;
      return {
        ...prev,
        markEntries: prev.markEntries.filter((m) => !(m.examId === examId && m.classSectionId === classSectionId && m.subjectId === subjectId)),
        markSheets: prev.markSheets.filter((ms) => ms.id !== sheetId),
        auditLogs: logAudit(prev, 'Marks Cleared', sheetId, 'Reset all draft marks for selected sheet.'),
      };
    });
    notify('Mark sheet cleared.', 'info');
  }, [notify]);

  const saveCoScholasticEntries = useCallback((entries: CoScholasticEntry[]) => {
    setState((prev) => {
      const ids = new Set(entries.map((e) => e.id));
      const kept = prev.coScholastic.filter((c) => !ids.has(c.id));
      return {
        ...prev,
        coScholastic: [...kept, ...entries],
        auditLogs: logAudit(prev, 'Co-Scholastic Saved', 'Assessment Grades', `Updated ${entries.length} student co-scholastic/discipline records.`),
      };
    });
    notify(`Saved co-scholastic grades for ${entries.length} student(s).`);
  }, [notify]);

  const deleteCoScholasticEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      coScholastic: prev.coScholastic.filter((c) => c.id !== id),
    }));
    notify('Co-scholastic entry cleared.', 'info');
  }, [notify]);

  const updateGradingConfig = useCallback((config: GradingConfig) => {
    setState((prev) => ({
      ...prev,
      gradingConfig: config,
      auditLogs: logAudit(prev, 'Grading Updated', 'Assessment Rules', 'Updated scholastic/internal/discipline grade boundaries & weightage rules.'),
    }));
    notify('Grading scale & calculation rules updated.');
  }, [notify]);

  const saveTimetableSlot = useCallback((slot: Omit<TimetableSlot, 'id'> & { id?: string }) => {
    setState((prev) => {
      const exists = slot.id && prev.timetable.some((t) => t.id === slot.id);
      const next: TimetableSlot = { ...slot, id: exists ? slot.id! : uid('tt') };
      const subName = prev.subjects.find((s) => s.id === next.subjectId)?.name || 'Subject';
      return {
        ...prev,
        timetable: exists ? prev.timetable.map((t) => (t.id === next.id ? next : t)) : [...prev.timetable, next],
        auditLogs: logAudit(prev, exists ? 'Timetable Updated' : 'Timetable Added', subName, `Date: ${next.date} ${next.startTime}-${next.endTime}`),
      };
    });
    notify(slot.id ? 'Timetable entry updated.' : 'New timetable slot scheduled.');
  }, [notify]);

  const deleteTimetableSlot = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => t.id !== id),
    }));
    notify('Timetable entry removed.', 'info');
  }, [notify]);

  const toggleTimetablePublish = useCallback((examId: string, classSectionId: string, published: boolean) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((t) =>
        t.examId === examId && t.classSectionId === classSectionId ? { ...t, published } : t
      ),
      auditLogs: logAudit(prev, published ? 'Timetable Published' : 'Timetable Unpublished', 'Exam Schedule', `Exam ID: ${examId}`),
    }));
    notify(published ? 'Examination timetable published!' : 'Timetable reverted to draft.', published ? 'success' : 'info');
  }, [notify]);

  const copyTimetableToSection = useCallback((examId: string, sourceCsId: string, targetCsId: string) => {
    setState((prev) => {
      const sourceSlots = prev.timetable.filter((t) => t.examId === examId && t.classSectionId === sourceCsId);
      if (sourceSlots.length === 0) return prev;
      const targetCs = prev.classSections.find((c) => c.id === targetCsId);
      const kept = prev.timetable.filter((t) => !(t.examId === examId && t.classSectionId === targetCsId));
      const cloned: TimetableSlot[] = sourceSlots.map((s) => ({
        ...s,
        id: uid('tt'),
        classSectionId: targetCsId,
        roomNo: targetCs?.roomNo || s.roomNo,
        published: false,
      }));
      return {
        ...prev,
        timetable: [...kept, ...cloned],
        auditLogs: logAudit(prev, 'Timetable Copied', targetCs ? `${targetCs.classLevel}-${targetCs.section}` : targetCsId, `Copied ${cloned.length} schedule slots.`),
      };
    });
    notify('Timetable copied to target section (saved as Draft).');
  }, [notify]);

  const deleteResultSnapshot = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      resultSnapshots: prev.resultSnapshots.filter((r) => r.id !== id),
    }));
    notify('Snapshot removed.', 'info');
  }, [notify]);

  const clearAuditLogs = useCallback(() => {
    setState((prev) => ({
      ...prev,
      auditLogs: [],
    }));
    notify('Audit logs cleared.', 'info');
  }, [notify]);

  const restoreFullBackup = useCallback((backupState: EMSState) => {
    setState(backupState);
    notify('Full backup restored successfully!');
  }, [notify]);

  const canAccessClassSection = useCallback(
    (csId: string) => currentRole !== 'teacher' || currentUser.assignedClassSectionIds.includes(csId),
    [currentRole, currentUser]
  );

  const canAccessSubject = useCallback(
    (subjectId: string) => currentRole !== 'teacher' || currentUser.assignedSubjectIds.includes(subjectId),
    [currentRole, currentUser]
  );

  const canApproveOrLock = useCallback(() => currentRole === 'super_admin' || currentRole === 'exam_incharge', [currentRole]);
  const canManageSystem = useCallback(() => currentRole === 'super_admin', [currentRole]);

  return (
    <EMSContext.Provider
      value={{
        state,
        currentUser,
        currentRole,
        activeSession,
        activeRoute,
        setActiveRoute,
        globalSearchOpen,
        setGlobalSearchOpen,
        toasts,
        notify,
        dismissToast,
        resetDemoData,
        reportCardFocus,
        setReportCardFocus,
        marksFocus,
        setMarksFocus,
        switchUser,
        switchSession,
        updateSchoolProfile,
        saveUser,
        deleteUser,
        saveSession,
        setActiveSessionRecord,
        deleteSession,
        saveClassSection,
        deleteClassSection,
        saveSubject,
        deleteSubject,
        saveStudent,
        deleteStudent,
        bulkImportStudents,
        promoteStudents,
        saveExamination,
        deleteExamination,
        updateExaminationStatus,
        saveMarkSheetEntries,
        clearMarkSheet,
        updateMarkSheetStatus,
        saveCoScholasticEntries,
        deleteCoScholasticEntry,
        updateGradingConfig,
        saveTimetableSlot,
        deleteTimetableSlot,
        toggleTimetablePublish,
        copyTimetableToSection,
        deleteResultSnapshot,
        clearAuditLogs,
        restoreFullBackup,
        canAccessClassSection,
        canAccessSubject,
        canApproveOrLock,
        canManageSystem,
      }}
    >
      {children}
    </EMSContext.Provider>
  );
};

export function useEMS(): EMSContextValue {
  const ctx = useContext(EMSContext);
  if (!ctx) throw new Error('useEMS must be used inside EMSProvider');
  return ctx;
}
