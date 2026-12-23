export type UserRole = 'super_admin' | 'exam_incharge' | 'teacher';

export type ClassGroup = 'VI-VIII' | 'IX-X' | 'XI-XII';

export type ClassLevel = 'VI' | 'VII' | 'VIII' | 'IX' | 'X' | 'XI' | 'XII';

export type StreamType = 'General' | 'Science' | 'Commerce' | 'Humanities';

export type SubjectCategory =
  | 'CAT1_LANG_HUM_COM'   // 80 Theory / 20 Practical
  | 'CAT2_SCIENCE'        // 70 Theory / 30 Practical
  | 'CAT3_SKILL'          // 60 Theory / 40 Practical
  | 'CLASS_X_SKILL_50_50' // 50 Theory / 50 Practical
  | 'SCHOLASTIC_VI_VIII'  // Standard term exam components
  | 'VOCATIONAL_ART_PE';  // Art / Physical / Vocational

export type ExamCategory =
  | 'PWT_1'
  | 'PWT_2'
  | 'PWT_3'
  | 'PWT_4'
  | 'UT_1'
  | 'UT_2'
  | 'UT_3'
  | 'UT_4'
  | 'HALF_YEARLY'
  | 'ANNUAL'
  | 'PRE_BOARD_1'
  | 'PRE_BOARD_2'
  | 'CONSOLIDATED_FINAL';

export type ExamLifecycleStatus =
  | 'Draft'
  | 'Scheduled'
  | 'Marks Entry Open'
  | 'Under Review'
  | 'Approved'
  | 'Locked';

export type StudentStatus = 'Active' | 'Promoted' | 'Transferred' | 'Inactive';

export type MarkStatus = 'numeric' | 'AB' | 'EX' | 'empty';

export type ReportCardTemplateId = 'classic-cbse' | 'modern-minimal' | 'royal-gold' | 'emerald-academic' | 'bw-ink-saver' | 'modern-nordic-split';
export type TimetableTemplateId = 'official-schedule' | 'modern-cards' | 'compact-hall-pass' | 'royal-circular' | 'bw-simple-sheet' | 'modern-agenda';

export interface SchoolProfile {
  name: string;
  tagline: string;
  logoDataUrl: string; // data URL or empty for built-in crest
  logoPreset: 'crest-violet' | 'crest-navy' | 'crest-emerald' | 'crest-maroon';
  address: string;
  cityStatePin: string;
  phone: string;
  email: string;
  website: string;
  affiliationNo: string;
  schoolCode: string;
  principalName: string;
  examInchargeName: string;
  reportCardTitle: string;
  reportCardFooterNote: string;
  boardLine: string;
  showStudentPhoto: boolean;
  showDob: boolean;
  showMotherName: boolean;
  separateTheoryPracticalPass: boolean;
  passPercentage: number;
  reportCardTemplate: ReportCardTemplateId;
  timetableTemplate: TimetableTemplateId;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  designation: string;
  avatarColor: string;
  assignedClassSectionIds: string[]; // For teachers: which sections they can enter marks for
  assignedSubjectIds: string[];      // For teachers: which subjects they teach
  active: boolean;
  lastLogin: string;
}

export interface AcademicSession {
  id: string;
  name: string;      // e.g., "2026-27"
  startDate: string;
  endDate: string;
  isActive: boolean;
  status: 'Active' | 'Upcoming' | 'Archived';
}

export interface SchoolClassSection {
  id: string;
  sessionId: string;
  classLevel: ClassLevel;
  section: string;      // A, B, C
  classGroup: ClassGroup;
  stream: StreamType;
  classTeacherId: string;
  capacity: number;
  roomNo: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  applicableGroups: ClassGroup[];
  applicableClasses: ClassLevel[];
  stream: StreamType | 'All';
  category: SubjectCategory;
  isAdditional: boolean;
  isSkill: boolean;
  hasTheory: boolean;
  hasPractical: boolean;
  hasProject: boolean;
  hasInternalAssessment: boolean;
  theoryMax: number;
  practicalMax: number;
  projectMax: number;
  internalMax: number;
  totalMax: number;
  theoryPassMin: number;
  practicalPassMin: number;
  totalPassMin: number;
}

export interface StudentHistoryEntry {
  id: string;
  date: string;
  sessionName: string;
  event: string;
  details: string;
}

export interface Student {
  id: string;
  sessionId: string;
  admissionNo: string;
  rollNo: string;
  name: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  classSectionId: string;
  classLevel: ClassLevel;
  section: string;
  stream: StreamType;
  fatherName: string;
  motherName: string;
  guardianPhone: string;
  guardianEmail: string;
  address: string;
  photoDataUrl?: string;
  avatarColor: string;
  subjectIds: string[];
  status: StudentStatus;
  history: StudentHistoryEntry[];
}

export interface PatternComponent {
  id: string;
  type: 'Competency-Based (CBQ)' | 'Assertion–Reasoning' | 'Short Answer' | 'Long Answer' | 'Practical / Viva' | 'Project / Activity';
  questionCount: number;
  marksPerQuestion: number;
  maxMarks: number;
  weightagePct: number;
}

export interface ExamComponentConfig {
  id: string;
  key: 'theory' | 'practical' | 'project' | 'internal' | 'pwt' | 'ma' | 'portfolio' | 'se' | 'activityNotebook' | 'skillDemo' | 'oralViva';
  label: string;
  maxMarks: number;
  weightageMarks: number;
}

export interface Examination {
  id: string;
  sessionId: string;
  name: string;
  shortName: string;
  category: ExamCategory;
  term: 'Term I' | 'Term II' | 'Annual' | 'Pre-Board';
  classGroup: ClassGroup;
  applicableClassLevels: ClassLevel[];
  classSectionIds: string[];
  subjectIds: string[];
  startDate: string;
  endDate: string;
  maxMarksDefault: number;
  theoryMaxDefault: number;
  practicalMaxDefault: number;
  internalMaxDefault: number;
  weightageInTermPct: number;
  components: ExamComponentConfig[];
  pattern: PatternComponent[];
  patternTemplate: '40-mark Periodic Test' | '100-mark Term Examination' | '80-mark Board Structure' | '70-mark Science Structure' | '60-mark Skill Structure' | '50-mark Skill Structure' | 'Custom';
  status: ExamLifecycleStatus;
  description: string;
  createdAt: string;
}

export interface MarkComponentValues {
  theory?: number | 'AB' | 'EX' | null;
  practical?: number | 'AB' | 'EX' | null;
  project?: number | 'AB' | 'EX' | null;
  internal?: number | 'AB' | 'EX' | null;
  ma?: number | 'AB' | 'EX' | null;        // Multiple Assessment
  portfolio?: number | 'AB' | 'EX' | null; // Portfolio
  se?: number | 'AB' | 'EX' | null;        // Subject Enrichment
  activityNotebook?: number | 'AB' | 'EX' | null;
  skillDemo?: number | 'AB' | 'EX' | null;
  oralViva?: number | 'AB' | 'EX' | null;
}

export interface MarkEntry {
  id: string;
  sessionId: string;
  examId: string;
  classSectionId: string;
  subjectId: string;
  studentId: string;
  values: MarkComponentValues;
  remark?: string;
  updatedAt: string;
  updatedBy: string;
}

export type MarkSheetWorkflowStatus = 'Draft' | 'Submitted' | 'Under Review' | 'Correction Requested' | 'Approved' | 'Locked';

export interface MarkSheetMeta {
  id: string; // `${examId}__${classSectionId}__${subjectId}`
  sessionId: string;
  examId: string;
  classSectionId: string;
  subjectId: string;
  status: MarkSheetWorkflowStatus;
  submittedBy?: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComment?: string;
  approvedBy?: string;
  approvedAt?: string;
  lockedBy?: string;
  lockedAt?: string;
  version: number;
}

export interface CoScholasticEntry {
  id: string; // `${sessionId}__${term}__${studentId}`
  sessionId: string;
  term: 'Term I' | 'Term II';
  classSectionId: string;
  studentId: string;
  artEducation: string;        // A-E or A1-E
  healthPE: string;            // Health & Physical Education
  workExperienceSEWA: string;  // Work Experience / SEWA
  generalStudies: string;      // XI-XII
  gamesFitness: string;        // Games, Health & Fitness
  discipline: string;          // A / B / C
  participationNote: string;
  teacherRemark: string;
  attendanceSummary?: string;  // optional text note inside remarks if desired (NOT attendance module)
  updatedBy: string;
  updatedAt: string;
}

export interface GradeBand {
  grade: string;
  min: number;
  max: number;
  label: string;
  color: string;
}

export interface AssessmentRulesConfig {
  term1WeightPct: number;
  term2WeightPct: number;
  useBestOfTwoTests: boolean;
  classXIIUsePreBoardForTerm2: boolean;
}

export interface GradingConfig {
  scholasticVIVIII: GradeBand[];
  scholasticIXX: GradeBand[];
  internalXIXII: GradeBand[];
  discipline: { grade: string; label: string; description: string }[];
  coScholasticIXX: { grade: string; label: string; description: string }[];
  separatePassForTheoryPractical: boolean;
  minPassPercentage: number;
  assessmentRules: AssessmentRulesConfig;
}

export interface TimetableSlot {
  id: string;
  sessionId: string;
  examId: string;
  classSectionId: string;
  subjectId: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  roomNo: string;
  invigilatorId: string;
  maxMarks: number;
  instructions: string;
  published: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entity: string;
  details: string;
  reason?: string;
}

export interface ResultSnapshot {
  id: string;
  sessionId: string;
  examId: string;
  classSectionId: string;
  subjectId?: string;
  version: number;
  approvedAt: string;
  approvedBy: string;
  avgPercentage: number;
  passCount: number;
  failCount: number;
  note: string;
}

export interface EMSState {
  schoolProfile: SchoolProfile;
  currentUserId: string;
  activeSessionId: string;
  users: UserAccount[];
  sessions: AcademicSession[];
  classSections: SchoolClassSection[];
  subjects: Subject[];
  students: Student[];
  examinations: Examination[];
  markEntries: MarkEntry[];
  markSheets: MarkSheetMeta[];
  coScholastic: CoScholasticEntry[];
  gradingConfig: GradingConfig;
  auditLogs: AuditLogEntry[];
  resultSnapshots: ResultSnapshot[];
  timetable: TimetableSlot[];
}

export type NavRoute =
  | 'dashboard'
  | 'exams'
  | 'timetable'
  | 'marks'
  | 'coscholastic'
  | 'students'
  | 'academic'
  | 'subjects'
  | 'approvals'
  | 'report-cards'
  | 'reports'
  | 'templates'
  | 'student-portal'
  | 'users'
  | 'school-profile';
