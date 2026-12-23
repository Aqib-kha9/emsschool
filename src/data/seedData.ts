import type {
  AcademicSession,
  AuditLogEntry,
  CoScholasticEntry,
  EMSState,
  Examination,
  GradingConfig,
  MarkEntry,
  MarkSheetMeta,
  PatternComponent,
  ResultSnapshot,
  SchoolClassSection,
  SchoolProfile,
  Student,
  Subject,
  UserAccount,
} from '../types/ems';
import { getExamComponentsForSubject } from '../utils/calculations';
import { generateAvatarSvgDataUrl, getClassGroup } from '../utils/helpers';

// Deterministic PRNG so mock data is consistent across resets
function createRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const DEFAULT_PATTERN_40: PatternComponent[] = [
  { id: 'p1', type: 'Competency-Based (CBQ)', questionCount: 10, marksPerQuestion: 1, maxMarks: 10, weightagePct: 25 },
  { id: 'p2', type: 'Assertion–Reasoning', questionCount: 4, marksPerQuestion: 1, maxMarks: 4, weightagePct: 10 },
  { id: 'p3', type: 'Short Answer', questionCount: 6, marksPerQuestion: 3, maxMarks: 18, weightagePct: 45 },
  { id: 'p4', type: 'Long Answer', questionCount: 2, marksPerQuestion: 4, maxMarks: 8, weightagePct: 20 },
];

export const DEFAULT_PATTERN_100: PatternComponent[] = [
  { id: 'p1', type: 'Competency-Based (CBQ)', questionCount: 20, marksPerQuestion: 1, maxMarks: 20, weightagePct: 20 },
  { id: 'p2', type: 'Assertion–Reasoning', questionCount: 6, marksPerQuestion: 2, maxMarks: 12, weightagePct: 12 },
  { id: 'p3', type: 'Short Answer', questionCount: 12, marksPerQuestion: 3, maxMarks: 36, weightagePct: 36 },
  { id: 'p4', type: 'Long Answer', questionCount: 4, marksPerQuestion: 5, maxMarks: 20, weightagePct: 20 },
  { id: 'p5', type: 'Project / Activity', questionCount: 1, marksPerQuestion: 12, maxMarks: 12, weightagePct: 12 },
];

export const DEFAULT_PATTERN_80: PatternComponent[] = [
  { id: 'p1', type: 'Competency-Based (CBQ)', questionCount: 16, marksPerQuestion: 1, maxMarks: 16, weightagePct: 20 },
  { id: 'p2', type: 'Assertion–Reasoning', questionCount: 4, marksPerQuestion: 1, maxMarks: 4, weightagePct: 5 },
  { id: 'p3', type: 'Short Answer', questionCount: 10, marksPerQuestion: 3, maxMarks: 30, weightagePct: 37.5 },
  { id: 'p4', type: 'Long Answer', questionCount: 6, marksPerQuestion: 5, maxMarks: 30, weightagePct: 37.5 },
];

export function buildSeedData(): EMSState {
  const rng = createRng(20261223);

  const schoolProfile: SchoolProfile = {
    name: "St. Xavier's Modern Public School",
    tagline: 'Excellence in Character, Scholarship & Holistic Assessment',
    logoDataUrl: '',
    logoPreset: 'crest-violet',
    address: 'Plot 14, Knowledge Park III, Sector 18',
    cityStatePin: 'New Delhi – 110075',
    phone: '+91 11 4567 8920',
    email: 'exams@stxaviersmodern.edu.in',
    website: 'www.stxaviersmodern.edu.in',
    affiliationNo: 'CBSE/AFF/2730914',
    schoolCode: '25418',
    principalName: 'Dr. Meera Verma',
    examInchargeName: 'Mr. Rajesh Kulkarni',
    reportCardTitle: 'ACADEMIC PROGRESS REPORT & ASSESSMENT SHEET',
    reportCardFooterNote:
      'Computer-generated report card issued under the approved school examination policy. Any alteration renders this document invalid.',
    boardLine: 'Affiliated to Central Board of Secondary Education (Senior Secondary)',
    showStudentPhoto: true,
    showDob: true,
    showMotherName: true,
    separateTheoryPracticalPass: true,
    passPercentage: 33,
    reportCardTemplate: 'modern-minimal',
    timetableTemplate: 'official-schedule',
  };

  const sessions: AcademicSession[] = [
    { id: 'sess_2026_27', name: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31', isActive: true, status: 'Active' },
    { id: 'sess_2025_26', name: '2025-26', startDate: '2025-04-01', endDate: '2026-03-31', isActive: false, status: 'Archived' },
    { id: 'sess_2024_25', name: '2024-25', startDate: '2024-04-01', endDate: '2025-03-31', isActive: false, status: 'Archived' },
  ];

  const subjects: Subject[] = [
    // VI-VIII Scholastic
    { id: 'sub_m_eng', code: 'ENG-M', name: 'English', applicableGroups: ['VI-VIII'], applicableClasses: ['VI', 'VII', 'VIII'], stream: 'All', category: 'SCHOLASTIC_VI_VIII', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: true, theoryMax: 100, practicalMax: 0, projectMax: 0, internalMax: 30, totalMax: 100, theoryPassMin: 33, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_m_hin', code: 'HIN-M', name: 'Hindi', applicableGroups: ['VI-VIII'], applicableClasses: ['VI', 'VII', 'VIII'], stream: 'All', category: 'SCHOLASTIC_VI_VIII', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: true, theoryMax: 100, practicalMax: 0, projectMax: 0, internalMax: 30, totalMax: 100, theoryPassMin: 33, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_m_mat', code: 'MAT-M', name: 'Mathematics', applicableGroups: ['VI-VIII'], applicableClasses: ['VI', 'VII', 'VIII'], stream: 'All', category: 'SCHOLASTIC_VI_VIII', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: true, theoryMax: 100, practicalMax: 0, projectMax: 0, internalMax: 30, totalMax: 100, theoryPassMin: 33, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_m_sci', code: 'SCI-M', name: 'Science', applicableGroups: ['VI-VIII'], applicableClasses: ['VI', 'VII', 'VIII'], stream: 'All', category: 'SCHOLASTIC_VI_VIII', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: true, theoryMax: 100, practicalMax: 0, projectMax: 0, internalMax: 30, totalMax: 100, theoryPassMin: 33, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_m_sst', code: 'SST-M', name: 'Social Science', applicableGroups: ['VI-VIII'], applicableClasses: ['VI', 'VII', 'VIII'], stream: 'All', category: 'SCHOLASTIC_VI_VIII', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: true, theoryMax: 100, practicalMax: 0, projectMax: 0, internalMax: 30, totalMax: 100, theoryPassMin: 33, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_m_art', code: 'ART-V', name: 'Art & Vocational Education', applicableGroups: ['VI-VIII'], applicableClasses: ['VI', 'VII', 'VIII'], stream: 'All', category: 'VOCATIONAL_ART_PE', isAdditional: true, isSkill: true, hasTheory: true, hasPractical: true, hasProject: true, hasInternalAssessment: true, theoryMax: 30, practicalMax: 50, projectMax: 20, internalMax: 0, totalMax: 100, theoryPassMin: 10, practicalPassMin: 23, totalPassMin: 33 },

    // IX-X
    { id: 'sub_s_eng', code: '184', name: 'English Language & Lit.', applicableGroups: ['IX-X'], applicableClasses: ['IX', 'X'], stream: 'All', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: false, hasInternalAssessment: true, theoryMax: 80, practicalMax: 0, projectMax: 0, internalMax: 20, totalMax: 100, theoryPassMin: 27, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_s_hin', code: '002', name: 'Hindi Course-A', applicableGroups: ['IX-X'], applicableClasses: ['IX', 'X'], stream: 'All', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: false, hasInternalAssessment: true, theoryMax: 80, practicalMax: 0, projectMax: 0, internalMax: 20, totalMax: 100, theoryPassMin: 27, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_s_mat', code: '041', name: 'Mathematics Standard', applicableGroups: ['IX-X'], applicableClasses: ['IX', 'X'], stream: 'All', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: false, hasInternalAssessment: true, theoryMax: 80, practicalMax: 0, projectMax: 0, internalMax: 20, totalMax: 100, theoryPassMin: 27, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_s_sci', code: '086', name: 'Science', applicableGroups: ['IX-X'], applicableClasses: ['IX', 'X'], stream: 'All', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: false, hasInternalAssessment: true, theoryMax: 80, practicalMax: 0, projectMax: 0, internalMax: 20, totalMax: 100, theoryPassMin: 27, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_s_sst', code: '087', name: 'Social Science', applicableGroups: ['IX-X'], applicableClasses: ['IX', 'X'], stream: 'All', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: false, hasInternalAssessment: true, theoryMax: 80, practicalMax: 0, projectMax: 0, internalMax: 20, totalMax: 100, theoryPassMin: 27, practicalPassMin: 0, totalPassMin: 33 },
    { id: 'sub_s_it', code: '402', name: 'Information Technology (Skill)', applicableGroups: ['IX-X'], applicableClasses: ['IX', 'X'], stream: 'All', category: 'CLASS_X_SKILL_50_50', isAdditional: true, isSkill: true, hasTheory: true, hasPractical: true, hasProject: false, hasInternalAssessment: false, theoryMax: 50, practicalMax: 50, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 17, practicalPassMin: 17, totalPassMin: 33 },

    // XI-XII (Category 1: 80/20, Category 2: 70/30, Category 3: 60/40)
    { id: 'sub_h_eng', code: '301', name: 'English Core', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'All', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: true, theoryMax: 80, practicalMax: 20, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 27, practicalPassMin: 7, totalPassMin: 33 },
    { id: 'sub_h_phy', code: '042', name: 'Physics', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Science', category: 'CAT2_SCIENCE', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: true, hasProject: false, hasInternalAssessment: false, theoryMax: 70, practicalMax: 30, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 23, practicalPassMin: 10, totalPassMin: 33 },
    { id: 'sub_h_che', code: '043', name: 'Chemistry', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Science', category: 'CAT2_SCIENCE', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: true, hasProject: false, hasInternalAssessment: false, theoryMax: 70, practicalMax: 30, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 23, practicalPassMin: 10, totalPassMin: 33 },
    { id: 'sub_h_mat', code: '041-S', name: 'Mathematics', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Science', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: true, hasProject: false, hasInternalAssessment: false, theoryMax: 80, practicalMax: 20, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 27, practicalPassMin: 7, totalPassMin: 33 },
    { id: 'sub_h_cs', code: '083', name: 'Computer Science (Skill)', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Science', category: 'CAT2_SCIENCE', isAdditional: false, isSkill: true, hasTheory: true, hasPractical: true, hasProject: false, hasInternalAssessment: false, theoryMax: 70, practicalMax: 30, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 23, practicalPassMin: 10, totalPassMin: 33 },
    { id: 'sub_h_acc', code: '055', name: 'Accountancy', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Commerce', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: false, theoryMax: 80, practicalMax: 20, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 27, practicalPassMin: 7, totalPassMin: 33 },
    { id: 'sub_h_bst', code: '054', name: 'Business Studies', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Commerce', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: false, theoryMax: 80, practicalMax: 20, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 27, practicalPassMin: 7, totalPassMin: 33 },
    { id: 'sub_h_eco', code: '030', name: 'Economics', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Commerce', category: 'CAT1_LANG_HUM_COM', isAdditional: false, isSkill: false, hasTheory: true, hasPractical: false, hasProject: true, hasInternalAssessment: false, theoryMax: 80, practicalMax: 20, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 27, practicalPassMin: 7, totalPassMin: 33 },
    { id: 'sub_h_web', code: '803', name: 'Web Application (Skill)', applicableGroups: ['XI-XII'], applicableClasses: ['XI', 'XII'], stream: 'Commerce', category: 'CAT3_SKILL', isAdditional: true, isSkill: true, hasTheory: true, hasPractical: true, hasProject: false, hasInternalAssessment: false, theoryMax: 60, practicalMax: 40, projectMax: 0, internalMax: 0, totalMax: 100, theoryPassMin: 20, practicalPassMin: 13, totalPassMin: 33 },
  ];

  const classSections: SchoolClassSection[] = [
    // Active Session 2026-27
    { id: 'cs_6a', sessionId: 'sess_2026_27', classLevel: 'VI', section: 'A', classGroup: 'VI-VIII', stream: 'General', classTeacherId: 'usr_t1', capacity: 38, roomNo: 'B-101' },
    { id: 'cs_7a', sessionId: 'sess_2026_27', classLevel: 'VII', section: 'A', classGroup: 'VI-VIII', stream: 'General', classTeacherId: 'usr_t2', capacity: 38, roomNo: 'B-104' },
    { id: 'cs_8a', sessionId: 'sess_2026_27', classLevel: 'VIII', section: 'A', classGroup: 'VI-VIII', stream: 'General', classTeacherId: 'usr_t1', capacity: 40, roomNo: 'B-108' },
    { id: 'cs_9a', sessionId: 'sess_2026_27', classLevel: 'IX', section: 'A', classGroup: 'IX-X', stream: 'General', classTeacherId: 'usr_t3', capacity: 40, roomNo: 'C-201' },
    { id: 'cs_10a', sessionId: 'sess_2026_27', classLevel: 'X', section: 'A', classGroup: 'IX-X', stream: 'General', classTeacherId: 'usr_t3', capacity: 40, roomNo: 'C-204' },
    { id: 'cs_10b', sessionId: 'sess_2026_27', classLevel: 'X', section: 'B', classGroup: 'IX-X', stream: 'General', classTeacherId: 'usr_t2', capacity: 40, roomNo: 'C-205' },
    { id: 'cs_11s', sessionId: 'sess_2026_27', classLevel: 'XI', section: 'A', classGroup: 'XI-XII', stream: 'Science', classTeacherId: 'usr_t4', capacity: 36, roomNo: 'D-301' },
    { id: 'cs_12s', sessionId: 'sess_2026_27', classLevel: 'XII', section: 'A', classGroup: 'XI-XII', stream: 'Science', classTeacherId: 'usr_t4', capacity: 36, roomNo: 'D-304' },
    { id: 'cs_12c', sessionId: 'sess_2026_27', classLevel: 'XII', section: 'B', classGroup: 'XI-XII', stream: 'Commerce', classTeacherId: 'usr_t5', capacity: 36, roomNo: 'D-306' },

    // Archived Session 2025-26 for history & retrieval
    { id: 'cs_25_8a', sessionId: 'sess_2025_26', classLevel: 'VIII', section: 'A', classGroup: 'VI-VIII', stream: 'General', classTeacherId: 'usr_t1', capacity: 40, roomNo: 'B-108' },
    { id: 'cs_25_10a', sessionId: 'sess_2025_26', classLevel: 'X', section: 'A', classGroup: 'IX-X', stream: 'General', classTeacherId: 'usr_t3', capacity: 40, roomNo: 'C-204' },
  ];

  const users: UserAccount[] = [
    {
      id: 'usr_admin',
      name: 'Dr. Meera Verma',
      email: 'principal@stxaviersmodern.edu.in',
      phone: '+91 98100 11220',
      role: 'super_admin',
      designation: 'Principal & Super Admin',
      avatarColor: '#7451F8',
      assignedClassSectionIds: classSections.map((c) => c.id),
      assignedSubjectIds: subjects.map((s) => s.id),
      active: true,
      lastLogin: '2026-12-23T09:15:00',
    },
    {
      id: 'usr_exam',
      name: 'Mr. Rajesh Kulkarni',
      email: 'exam.incharge@stxaviersmodern.edu.in',
      phone: '+91 98100 22334',
      role: 'exam_incharge',
      designation: 'Controller of Examinations',
      avatarColor: '#2BB49A',
      assignedClassSectionIds: classSections.map((c) => c.id),
      assignedSubjectIds: subjects.map((s) => s.id),
      active: true,
      lastLogin: '2026-12-23T10:02:00',
    },
    {
      id: 'usr_t1',
      name: 'Mrs. Kavita Nair',
      email: 'kavita.nair@stxaviersmodern.edu.in',
      phone: '+91 98111 45001',
      role: 'teacher',
      designation: 'TGT English & Class Teacher VI-A',
      avatarColor: '#E07E3E',
      assignedClassSectionIds: ['cs_6a', 'cs_7a', 'cs_8a'],
      assignedSubjectIds: ['sub_m_eng', 'sub_m_hin', 'sub_m_art'],
      active: true,
      lastLogin: '2026-12-23T08:40:00',
    },
    {
      id: 'usr_t2',
      name: 'Mr. Sandeep Tiwari',
      email: 'sandeep.tiwari@stxaviersmodern.edu.in',
      phone: '+91 98111 45002',
      role: 'teacher',
      designation: 'TGT Mathematics & Science',
      avatarColor: '#5072E8',
      assignedClassSectionIds: ['cs_6a', 'cs_7a', 'cs_8a', 'cs_10b'],
      assignedSubjectIds: ['sub_m_mat', 'sub_m_sci', 'sub_m_sst', 'sub_s_mat', 'sub_s_sci'],
      active: true,
      lastLogin: '2026-12-22T17:12:00',
    },
    {
      id: 'usr_t3',
      name: 'Ms. Anjali Deshmukh',
      email: 'anjali.d@stxaviersmodern.edu.in',
      phone: '+91 98111 45003',
      role: 'teacher',
      designation: 'Senior TGT & Class Teacher X-A',
      avatarColor: '#D9538F',
      assignedClassSectionIds: ['cs_9a', 'cs_10a', 'cs_10b'],
      assignedSubjectIds: ['sub_s_eng', 'sub_s_hin', 'sub_s_mat', 'sub_s_sci', 'sub_s_sst', 'sub_s_it'],
      active: true,
      lastLogin: '2026-12-23T09:50:00',
    },
    {
      id: 'usr_t4',
      name: 'Dr. Arvind Malhotra',
      email: 'arvind.m@stxaviersmodern.edu.in',
      phone: '+91 98111 45004',
      role: 'teacher',
      designation: 'PGT Physics & Class Teacher XII-A',
      avatarColor: '#8B5CF6',
      assignedClassSectionIds: ['cs_11s', 'cs_12s'],
      assignedSubjectIds: ['sub_h_eng', 'sub_h_phy', 'sub_h_che', 'sub_h_mat', 'sub_h_cs'],
      active: true,
      lastLogin: '2026-12-23T10:18:00',
    },
    {
      id: 'usr_t5',
      name: 'Mrs. Priya Sethi',
      email: 'priya.sethi@stxaviersmodern.edu.in',
      phone: '+91 98111 45005',
      role: 'teacher',
      designation: 'PGT Commerce & Class Teacher XII-B',
      avatarColor: '#EFA93A',
      assignedClassSectionIds: ['cs_12c'],
      assignedSubjectIds: ['sub_h_eng', 'sub_h_acc', 'sub_h_bst', 'sub_h_eco', 'sub_h_web'],
      active: true,
      lastLogin: '2026-12-22T14:05:00',
    },
  ];

  const firstNamesM = ['Aarav', 'Vivaan', 'Aditya', 'Rohan', 'Arjun', 'Kabir', 'Ishaan', 'Reyansh', 'Karan', 'Devansh', 'Siddharth', 'Manav', 'Aryan', 'Nikhil', 'Harsh', 'Tanmay', 'Pranav', 'Yash', 'Rudra', 'Vikram'];
  const firstNamesF = ['Ananya', 'Diya', 'Aadhya', 'Saanvi', 'Kavya', 'Meera', 'Riya', 'Priya', 'Neha', 'Ishita', 'Shreya', 'Tanvi', 'Nandini', 'Simran', 'Sneha', 'Pooja', 'Manya', 'Avni', 'Zoya', 'Ira'];
  const lastNames = ['Sharma', 'Verma', 'Patel', 'Gupta', 'Singh', 'Mehta', 'Kapoor', 'Joshi', 'Malhotra', 'Reddy', 'Nair', 'Iyer', 'Agarwal', 'Bansal', 'Chauhan', 'Kulkarni', 'Rathore', 'Srivastava', 'Pandey', 'Bhatia'];
  const avatarColors = ['#7451F8', '#2BB49A', '#E07E3E', '#5072E8', '#D9538F', '#EFA93A', '#1B9AAA', '#6C5CE7'];

  const students: Student[] = [];
  let admSeq = 2601;

  const getSubjectsForSection = (cs: SchoolClassSection): string[] => {
    if (cs.classGroup === 'VI-VIII') return ['sub_m_eng', 'sub_m_hin', 'sub_m_mat', 'sub_m_sci', 'sub_m_sst', 'sub_m_art'];
    if (cs.classGroup === 'IX-X') return ['sub_s_eng', 'sub_s_hin', 'sub_s_mat', 'sub_s_sci', 'sub_s_sst', 'sub_s_it'];
    if (cs.stream === 'Science') return ['sub_h_eng', 'sub_h_phy', 'sub_h_che', 'sub_h_mat', 'sub_h_cs'];
    return ['sub_h_eng', 'sub_h_acc', 'sub_h_bst', 'sub_h_eco', 'sub_h_web'];
  };

  classSections.forEach((cs) => {
    const count = cs.sessionId === 'sess_2025_26' ? 4 : cs.id === 'cs_10a' || cs.id === 'cs_12s' || cs.id === 'cs_8a' ? 7 : 6;
    const baseYear =
      cs.classLevel === 'VI' ? 2015
        : cs.classLevel === 'VII' ? 2014
          : cs.classLevel === 'VIII' ? 2013
            : cs.classLevel === 'IX' ? 2012
              : cs.classLevel === 'X' ? 2011
                : cs.classLevel === 'XI' ? 2010
                  : 2009;

    for (let i = 1; i <= count; i++) {
      const isFemale = (i + cs.id.charCodeAt(3)) % 2 === 0;
      const fn = isFemale
        ? firstNamesF[Math.floor(rng() * firstNamesF.length)]
        : firstNamesM[Math.floor(rng() * firstNamesM.length)];
      const ln = lastNames[Math.floor(rng() * lastNames.length)];
      const fullName = `${fn} ${ln}`;
      const fatherFn = firstNamesM[Math.floor(rng() * firstNamesM.length)];
      const motherFn = firstNamesF[Math.floor(rng() * firstNamesF.length)];
      const admPrefix = cs.sessionId === 'sess_2025_26' ? 'ADM-25' : 'ADM-26';
      const admissionNo = `${admPrefix}-${admSeq++}`;
      const rollNo = `${cs.classLevel === 'XII' ? '12' : cs.classLevel === 'XI' ? '11' : cs.classLevel === 'X' ? '10' : cs.classLevel === 'IX' ? '09' : cs.classLevel === 'VIII' ? '08' : cs.classLevel === 'VII' ? '07' : '06'}${cs.section}${String(i).padStart(2, '0')}`;
      const birthMonth = String(1 + Math.floor(rng() * 12)).padStart(2, '0');
      const birthDay = String(1 + Math.floor(rng() * 27)).padStart(2, '0');
      const color = avatarColors[(admSeq + i) % avatarColors.length];

      students.push({
        id: `stu_${cs.id}_${i}`,
        sessionId: cs.sessionId,
        admissionNo,
        rollNo,
        name: fullName,
        gender: isFemale ? 'Female' : 'Male',
        dob: `${baseYear}-${birthMonth}-${birthDay}`,
        classSectionId: cs.id,
        classLevel: cs.classLevel,
        section: cs.section,
        stream: cs.stream,
        fatherName: `Mr. ${fatherFn} ${ln}`,
        motherName: `Mrs. ${motherFn} ${ln}`,
        guardianPhone: `+91 98${Math.floor(10000000 + rng() * 89999999)}`,
        guardianEmail: `${fn.toLowerCase()}.${ln.toLowerCase()}@gmail.com`,
        address: `${12 + Math.floor(rng() * 180)}, Block ${['A', 'B', 'C', 'D'][i % 4]}, Dwarka, New Delhi`,
        photoDataUrl: generateAvatarSvgDataUrl(fullName, color),
        avatarColor: color,
        subjectIds: getSubjectsForSection(cs),
        status: cs.sessionId === 'sess_2025_26' ? 'Promoted' : 'Active',
        history: [
          {
            id: `h_${cs.id}_${i}_1`,
            date: cs.sessionId === 'sess_2025_26' ? '2025-04-02' : '2026-04-03',
            sessionName: cs.sessionId === 'sess_2025_26' ? '2025-26' : '2026-27',
            event: 'Enrolled / Allocated',
            details: `Admitted to Class ${cs.classLevel}-${cs.section} (${cs.stream})`,
          },
          ...(cs.sessionId === 'sess_2025_26'
            ? [{ id: `h_${cs.id}_${i}_2`, date: '2026-03-28', sessionName: '2025-26', event: 'Promoted', details: 'Annual Result Approved & Promoted to next class.' }]
            : []),
        ],
      });
    }
  });

  // Helper to get section IDs by class group
  const viViiiSecs = classSections.filter((c) => c.sessionId === 'sess_2026_27' && c.classGroup === 'VI-VIII').map((c) => c.id);
  const ixXSecs = classSections.filter((c) => c.sessionId === 'sess_2026_27' && c.classGroup === 'IX-X').map((c) => c.id);
  const xOnlySecs = classSections.filter((c) => c.sessionId === 'sess_2026_27' && c.classLevel === 'X').map((c) => c.id);
  const xiXiiSecs = classSections.filter((c) => c.sessionId === 'sess_2026_27' && c.classGroup === 'XI-XII').map((c) => c.id);
  const xiiOnlySecs = classSections.filter((c) => c.sessionId === 'sess_2026_27' && c.classLevel === 'XII').map((c) => c.id);

  const viViiiSubs = subjects.filter((s) => s.applicableGroups.includes('VI-VIII')).map((s) => s.id);
  const ixXSubs = subjects.filter((s) => s.applicableGroups.includes('IX-X')).map((s) => s.id);
  const xiXiiSubs = subjects.filter((s) => s.applicableGroups.includes('XI-XII')).map((s) => s.id);

  const examinations: Examination[] = [
    // VI-VIII Exams
    {
      id: 'ex_m_pwt1', sessionId: 'sess_2026_27', name: 'Periodic Written Test 1 (PWT-1)', shortName: 'PWT-1', category: 'PWT_1', term: 'Term I', classGroup: 'VI-VIII',
      applicableClassLevels: ['VI', 'VII', 'VIII'], classSectionIds: viViiiSecs, subjectIds: viViiiSubs.filter((s) => s !== 'sub_m_art'),
      startDate: '2026-07-06', endDate: '2026-07-11', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 20,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 20 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Locked',
      description: 'Best-of-two Periodic Written Tests in Term I (40 max → 20 weightage).', createdAt: '2026-04-12',
    },
    {
      id: 'ex_m_pwt2', sessionId: 'sess_2026_27', name: 'Periodic Written Test 2 (PWT-2)', shortName: 'PWT-2', category: 'PWT_2', term: 'Term I', classGroup: 'VI-VIII',
      applicableClassLevels: ['VI', 'VII', 'VIII'], classSectionIds: viViiiSecs, subjectIds: viViiiSubs.filter((s) => s !== 'sub_m_art'),
      startDate: '2026-08-18', endDate: '2026-08-23', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 20,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 20 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Locked',
      description: 'Second Term I periodic test for VI–VIII best-of-two computation.', createdAt: '2026-04-12',
    },
    {
      id: 'ex_m_hy', sessionId: 'sess_2026_27', name: 'Term I / Half-Yearly Examination', shortName: 'Term I HY', category: 'HALF_YEARLY', term: 'Term I', classGroup: 'VI-VIII',
      applicableClassLevels: ['VI', 'VII', 'VIII'], classSectionIds: viViiiSecs, subjectIds: viViiiSubs,
      startDate: '2026-09-14', endDate: '2026-09-26', maxMarksDefault: 100, theoryMaxDefault: 100, practicalMaxDefault: 0, internalMaxDefault: 30, weightageInTermPct: 40,
      components: [
        { id: 'c1', key: 'theory', label: 'Written Exam', maxMarks: 100, weightageMarks: 50 },
        { id: 'c2', key: 'ma', label: 'Multiple Assessment', maxMarks: 10, weightageMarks: 10 },
        { id: 'c3', key: 'portfolio', label: 'Portfolio', maxMarks: 10, weightageMarks: 10 },
        { id: 'c4', key: 'se', label: 'Subject Enrichment', maxMarks: 10, weightageMarks: 10 },
      ],
      pattern: DEFAULT_PATTERN_100, patternTemplate: '100-mark Term Examination', status: 'Approved',
      description: 'Term I examination (40% final weightage) including MA, Portfolio & Subject Enrichment.', createdAt: '2026-04-14',
    },
    {
      id: 'ex_m_pwt3', sessionId: 'sess_2026_27', name: 'Periodic Written Test 3 (PWT-3)', shortName: 'PWT-3', category: 'PWT_3', term: 'Term II', classGroup: 'VI-VIII',
      applicableClassLevels: ['VI', 'VII', 'VIII'], classSectionIds: viViiiSecs, subjectIds: viViiiSubs.filter((s) => s !== 'sub_m_art'),
      startDate: '2026-11-16', endDate: '2026-11-21', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 20,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 20 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Marks Entry Open',
      description: 'Term II periodic test. Some entries intentionally pending review.', createdAt: '2026-09-30',
    },
    {
      id: 'ex_m_pwt4', sessionId: 'sess_2026_27', name: 'Periodic Written Test 4 (PWT-4)', shortName: 'PWT-4', category: 'PWT_4', term: 'Term II', classGroup: 'VI-VIII',
      applicableClassLevels: ['VI', 'VII', 'VIII'], classSectionIds: viViiiSecs, subjectIds: viViiiSubs.filter((s) => s !== 'sub_m_art'),
      startDate: '2027-01-12', endDate: '2027-01-18', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 20,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 20 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Approved',
      description: 'Second Term II periodic test for VI–VIII best-of-two calculation.', createdAt: '2026-10-12',
    },
    {
      id: 'ex_m_ann', sessionId: 'sess_2026_27', name: 'Term II / Annual Examination', shortName: 'Annual', category: 'ANNUAL', term: 'Term II', classGroup: 'VI-VIII',
      applicableClassLevels: ['VI', 'VII', 'VIII'], classSectionIds: viViiiSecs, subjectIds: viViiiSubs,
      startDate: '2027-02-22', endDate: '2027-03-08', maxMarksDefault: 100, theoryMaxDefault: 100, practicalMaxDefault: 0, internalMaxDefault: 30, weightageInTermPct: 60,
      components: [
        { id: 'c1', key: 'theory', label: 'Written Exam', maxMarks: 100, weightageMarks: 50 },
        { id: 'c2', key: 'ma', label: 'Multiple Assessment', maxMarks: 10, weightageMarks: 10 },
        { id: 'c3', key: 'portfolio', label: 'Portfolio', maxMarks: 10, weightageMarks: 10 },
        { id: 'c4', key: 'se', label: 'Subject Enrichment', maxMarks: 10, weightageMarks: 10 },
      ],
      pattern: DEFAULT_PATTERN_100, patternTemplate: '100-mark Term Examination', status: 'Approved',
      description: 'Annual Term II examination carrying 60% final weightage.', createdAt: '2026-10-15',
    },

    // IX-X Exams
    {
      id: 'ex_s_ut1', sessionId: 'sess_2026_27', name: 'Periodic Test / Unit Test I', shortName: 'PT-I', category: 'UT_1', term: 'Term I', classGroup: 'IX-X',
      applicableClassLevels: ['IX', 'X'], classSectionIds: ixXSecs, subjectIds: ixXSubs,
      startDate: '2026-07-08', endDate: '2026-07-14', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 10,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 5 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Locked',
      description: 'First periodic test for Classes IX and X.', createdAt: '2026-04-12',
    },
    {
      id: 'ex_s_ut2', sessionId: 'sess_2026_27', name: 'Periodic Test / Unit Test II', shortName: 'PT-II', category: 'UT_2', term: 'Term I', classGroup: 'IX-X',
      applicableClassLevels: ['IX', 'X'], classSectionIds: ixXSecs, subjectIds: ixXSubs,
      startDate: '2026-08-18', endDate: '2026-08-24', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 10,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 5 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Locked',
      description: 'Second periodic test for Classes IX and X (best-of-two average).', createdAt: '2026-04-14',
    },
    {
      id: 'ex_s_ut3', sessionId: 'sess_2026_27', name: 'Periodic Test / Unit Test III', shortName: 'PT-III', category: 'UT_3', term: 'Term II', classGroup: 'IX-X',
      applicableClassLevels: ['IX', 'X'], classSectionIds: ixXSecs, subjectIds: ixXSubs,
      startDate: '2026-11-16', endDate: '2026-11-22', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 10,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 5 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Approved',
      description: 'Third periodic test for Classes IX and X.', createdAt: '2026-09-28',
    },
    {
      id: 'ex_s_hy', sessionId: 'sess_2026_27', name: 'Mid-Term / Half-Yearly Exam', shortName: 'Mid-Term', category: 'HALF_YEARLY', term: 'Term I', classGroup: 'IX-X',
      applicableClassLevels: ['IX', 'X'], classSectionIds: ixXSecs, subjectIds: ixXSubs,
      startDate: '2026-09-14', endDate: '2026-09-25', maxMarksDefault: 100, theoryMaxDefault: 80, practicalMaxDefault: 50, internalMaxDefault: 20, weightageInTermPct: 40,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 80, weightageMarks: 80 },
        { id: 'c2', key: 'ma', label: 'Multiple Assessment', maxMarks: 5, weightageMarks: 5 },
        { id: 'c3', key: 'portfolio', label: 'Portfolio', maxMarks: 5, weightageMarks: 5 },
        { id: 'c4', key: 'se', label: 'Subject Enrichment', maxMarks: 5, weightageMarks: 5 },
        { id: 'c5', key: 'internal', label: 'Periodic Test Wt.', maxMarks: 5, weightageMarks: 5 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '80-mark Board Structure', status: 'Approved',
      description: 'Mid-Term examination (80 Theory + 20 PA; 50/50 for 6th Skill Subject IT).', createdAt: '2026-04-15',
    },
    {
      id: 'ex_s_ann', sessionId: 'sess_2026_27', name: 'Annual Examination (Classes IX & X)', shortName: 'Annual IX-X', category: 'ANNUAL', term: 'Annual', classGroup: 'IX-X',
      applicableClassLevels: ['IX', 'X'], classSectionIds: ixXSecs, subjectIds: ixXSubs,
      startDate: '2027-02-20', endDate: '2027-03-04', maxMarksDefault: 100, theoryMaxDefault: 80, practicalMaxDefault: 50, internalMaxDefault: 20, weightageInTermPct: 60,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 80, weightageMarks: 80 },
        { id: 'c2', key: 'ma', label: 'Multiple Assessment', maxMarks: 5, weightageMarks: 5 },
        { id: 'c3', key: 'portfolio', label: 'Portfolio', maxMarks: 5, weightageMarks: 5 },
        { id: 'c4', key: 'se', label: 'Subject Enrichment', maxMarks: 5, weightageMarks: 5 },
        { id: 'c5', key: 'internal', label: 'Periodic Test Wt.', maxMarks: 5, weightageMarks: 5 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '80-mark Board Structure', status: 'Approved',
      description: 'Full syllabus Annual Examination for Class IX & Board model for Class X (IT Skill 50/50).', createdAt: '2026-10-16',
    },
    {
      id: 'ex_s_pb1', sessionId: 'sess_2026_27', name: 'Pre-Board I Examination (Class X)', shortName: 'Pre-Board I', category: 'PRE_BOARD_1', term: 'Pre-Board', classGroup: 'IX-X',
      applicableClassLevels: ['X'], classSectionIds: xOnlySecs, subjectIds: ixXSubs,
      startDate: '2026-12-07', endDate: '2026-12-18', maxMarksDefault: 100, theoryMaxDefault: 80, practicalMaxDefault: 50, internalMaxDefault: 20, weightageInTermPct: 100,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 80, weightageMarks: 80 },
        { id: 'c2', key: 'internal', label: 'Internal / PA', maxMarks: 20, weightageMarks: 20 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '80-mark Board Structure', status: 'Under Review',
      description: 'Restricted strictly to Class X (SOW Section 7). Full Board syllabus simulation.', createdAt: '2026-10-20',
    },
    {
      id: 'ex_s_pb2', sessionId: 'sess_2026_27', name: 'Pre-Board II Examination (Class X)', shortName: 'Pre-Board II', category: 'PRE_BOARD_2', term: 'Pre-Board', classGroup: 'IX-X',
      applicableClassLevels: ['X'], classSectionIds: xOnlySecs, subjectIds: ixXSubs,
      startDate: '2027-01-11', endDate: '2027-01-22', maxMarksDefault: 100, theoryMaxDefault: 80, practicalMaxDefault: 50, internalMaxDefault: 20, weightageInTermPct: 100,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 80, weightageMarks: 80 },
        { id: 'c2', key: 'internal', label: 'Internal / PA', maxMarks: 20, weightageMarks: 20 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '80-mark Board Structure', status: 'Scheduled',
      description: 'Final Pre-Board mock restricted strictly to Class X.', createdAt: '2026-11-05',
    },

    // XI-XII Exams
    {
      id: 'ex_h_ut1', sessionId: 'sess_2026_27', name: 'Unit Test I (Senior Secondary)', shortName: 'UT-I', category: 'UT_1', term: 'Term I', classGroup: 'XI-XII',
      applicableClassLevels: ['XI', 'XII'], classSectionIds: xiXiiSecs, subjectIds: xiXiiSubs,
      startDate: '2026-07-06', endDate: '2026-07-13', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 20,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 20 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Locked',
      description: 'Unit Test I across Science & Commerce streams.', createdAt: '2026-04-12',
    },
    {
      id: 'ex_h_ut2', sessionId: 'sess_2026_27', name: 'Unit Test II (Senior Secondary)', shortName: 'UT-II', category: 'UT_2', term: 'Term I', classGroup: 'XI-XII',
      applicableClassLevels: ['XI', 'XII'], classSectionIds: xiXiiSecs, subjectIds: xiXiiSubs,
      startDate: '2026-08-18', endDate: '2026-08-25', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 20,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 20 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Locked',
      description: 'Unit Test II for Best-of-Two Unit Test selection.', createdAt: '2026-04-14',
    },
    {
      id: 'ex_h_ut3', sessionId: 'sess_2026_27', name: 'Unit Test III (Senior Secondary)', shortName: 'UT-III', category: 'UT_3', term: 'Term II', classGroup: 'XI-XII',
      applicableClassLevels: ['XI', 'XII'], classSectionIds: xiXiiSecs, subjectIds: xiXiiSubs,
      startDate: '2026-11-18', endDate: '2026-11-25', maxMarksDefault: 40, theoryMaxDefault: 40, practicalMaxDefault: 0, internalMaxDefault: 0, weightageInTermPct: 20,
      components: [{ id: 'c1', key: 'theory', label: 'Written Test', maxMarks: 40, weightageMarks: 20 }],
      pattern: DEFAULT_PATTERN_40, patternTemplate: '40-mark Periodic Test', status: 'Approved',
      description: 'Unit Test III for Classes XI & XII.', createdAt: '2026-09-29',
    },
    {
      id: 'ex_h_hy', sessionId: 'sess_2026_27', name: 'Mid-Term / Half-Yearly (XI–XII)', shortName: 'Mid-Term', category: 'HALF_YEARLY', term: 'Term I', classGroup: 'XI-XII',
      applicableClassLevels: ['XI', 'XII'], classSectionIds: xiXiiSecs, subjectIds: xiXiiSubs,
      startDate: '2026-09-14', endDate: '2026-09-26', maxMarksDefault: 100, theoryMaxDefault: 70, practicalMaxDefault: 30, internalMaxDefault: 0, weightageInTermPct: 40,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 70, weightageMarks: 70 },
        { id: 'c2', key: 'practical', label: 'Practical / Project', maxMarks: 30, weightageMarks: 30 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '70-mark Science Structure', status: 'Approved',
      description: 'Separate Theory & Practical/Project components per Subject Category (80/20, 70/30, 60/40).', createdAt: '2026-04-16',
    },
    {
      id: 'ex_h_ann11', sessionId: 'sess_2026_27', name: 'Annual Examination (Class XI)', shortName: 'Annual XI', category: 'ANNUAL', term: 'Annual', classGroup: 'XI-XII',
      applicableClassLevels: ['XI'], classSectionIds: xiXiiSecs.filter((id) => id === 'cs_11s'), subjectIds: xiXiiSubs,
      startDate: '2027-02-20', endDate: '2027-03-04', maxMarksDefault: 100, theoryMaxDefault: 70, practicalMaxDefault: 30, internalMaxDefault: 0, weightageInTermPct: 60,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 70, weightageMarks: 70 },
        { id: 'c2', key: 'practical', label: 'Practical / Project', maxMarks: 30, weightageMarks: 30 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '70-mark Science Structure', status: 'Approved',
      description: 'Term II Annual Examination strictly for Class XI (no Pre-Board for Class XI).', createdAt: '2026-10-18',
    },
    {
      id: 'ex_h_pb1', sessionId: 'sess_2026_27', name: 'Pre-Board I Examination (Class XII)', shortName: 'Pre-Board I', category: 'PRE_BOARD_1', term: 'Pre-Board', classGroup: 'XI-XII',
      applicableClassLevels: ['XII'], classSectionIds: xiiOnlySecs, subjectIds: xiXiiSubs,
      startDate: '2026-12-08', endDate: '2026-12-19', maxMarksDefault: 100, theoryMaxDefault: 70, practicalMaxDefault: 30, internalMaxDefault: 0, weightageInTermPct: 60,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 70, weightageMarks: 70 },
        { id: 'c2', key: 'practical', label: 'Practical / Project', maxMarks: 30, weightageMarks: 30 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '70-mark Science Structure', status: 'Marks Entry Open',
      description: 'Restricted strictly to Class XII (SOW Section 7).', createdAt: '2026-10-20',
    },
    {
      id: 'ex_h_pb2', sessionId: 'sess_2026_27', name: 'Pre-Board II Examination (Class XII)', shortName: 'Pre-Board II', category: 'PRE_BOARD_2', term: 'Pre-Board', classGroup: 'XI-XII',
      applicableClassLevels: ['XII'], classSectionIds: xiiOnlySecs, subjectIds: xiXiiSubs,
      startDate: '2027-01-12', endDate: '2027-01-23', maxMarksDefault: 100, theoryMaxDefault: 70, practicalMaxDefault: 30, internalMaxDefault: 0, weightageInTermPct: 60,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 70, weightageMarks: 70 },
        { id: 'c2', key: 'practical', label: 'Practical / Project', maxMarks: 30, weightageMarks: 30 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '70-mark Science Structure', status: 'Approved',
      description: 'Final Pre-Board II simulation restricted strictly to Class XII.', createdAt: '2026-11-05',
    },

    // Archived 2025-26 Exam
    {
      id: 'ex_25_ann', sessionId: 'sess_2025_26', name: 'Annual Examination 2025-26', shortName: 'Annual 25-26', category: 'ANNUAL', term: 'Annual', classGroup: 'IX-X',
      applicableClassLevels: ['VIII', 'X'], classSectionIds: ['cs_25_8a', 'cs_25_10a'], subjectIds: [...viViiiSubs, ...ixXSubs],
      startDate: '2026-02-20', endDate: '2026-03-05', maxMarksDefault: 100, theoryMaxDefault: 80, practicalMaxDefault: 20, internalMaxDefault: 20, weightageInTermPct: 60,
      components: [
        { id: 'c1', key: 'theory', label: 'Theory', maxMarks: 80, weightageMarks: 80 },
        { id: 'c2', key: 'internal', label: 'Internal / PA', maxMarks: 20, weightageMarks: 20 },
      ],
      pattern: DEFAULT_PATTERN_80, patternTemplate: '80-mark Board Structure', status: 'Locked',
      description: 'Historical approved examination records from session 2025-26.', createdAt: '2025-11-10',
    },
  ];

  // Populate realistic marks + mark sheet meta
  const markEntries: MarkEntry[] = [];
  const markSheets: MarkSheetMeta[] = [];

  examinations.forEach((exam) => {
    if (exam.status === 'Scheduled' || exam.status === 'Draft') return;
    exam.classSectionIds.forEach((csId) => {
      const cs = classSections.find((c) => c.id === csId);
      if (!cs) return;
      const csStudents = students.filter((s) => s.classSectionId === csId);
      const relevantSubjects = subjects.filter(
        (sub) => exam.subjectIds.includes(sub.id) && sub.applicableClasses.includes(cs.classLevel) && csStudents[0]?.subjectIds.includes(sub.id)
      );

      relevantSubjects.forEach((sub, subIdx) => {
        const comps = getExamComponentsForSubject(exam, sub);
        const sheetId = `${exam.id}__${csId}__${sub.id}`;

        // Intentionally make a few sheets pending / draft / correction requested for rich workflow demo
        let status: MarkSheetMeta['status'] = 'Approved';
        if (exam.status === 'Locked') status = 'Locked';
        else if (exam.status === 'Under Review') {
          status = subIdx === 0 || subIdx === 1 ? 'Approved' : subIdx === 2 ? 'Submitted' : 'Under Review';
        } else if (exam.status === 'Marks Entry Open') {
          status = subIdx === 0 ? 'Submitted' : subIdx === 1 ? 'Correction Requested' : 'Draft';
        }

        const leaveSomeBlank = (exam.id === 'ex_m_pwt3' && subIdx >= 3) || (exam.id === 'ex_h_pb1' && subIdx >= 2 && csId === 'cs_12s');

        csStudents.forEach((stu, stuIdx) => {
          // Give each student a consistent ability profile
          const ability = 0.56 + ((stu.name.charCodeAt(0) + stuIdx * 7) % 40) / 100; // 0.56 to 0.95
          // Ensure a couple realistic low scores / fails to showcase fail/compartment badges
          const isStruggling = (stuIdx === 5 && subIdx === 2) || (stu.id === 'stu_cs_12s_6' && sub.id === 'sub_h_phy');
          const effAbility = isStruggling ? 0.28 : ability;

          const values: MarkEntry['values'] = {};
          comps.forEach((comp) => {
            if (leaveSomeBlank && stuIdx >= 3) {
              values[comp.key as keyof MarkEntry['values']] = null;
            } else {
              const jitter = (rng() - 0.45) * 0.14;
              const ratio = Math.min(0.99, Math.max(0.18, effAbility + jitter));
              values[comp.key as keyof MarkEntry['values']] = Math.round(comp.maxMarks * ratio);
            }
          });

          markEntries.push({
            id: `me_${sheetId}_${stu.id}`,
            sessionId: exam.sessionId,
            examId: exam.id,
            classSectionId: csId,
            subjectId: sub.id,
            studentId: stu.id,
            values,
            updatedAt: '2026-12-20T14:30:00',
            updatedBy: 'Subject Teacher',
          });
        });

        markSheets.push({
          id: sheetId,
          sessionId: exam.sessionId,
          examId: exam.id,
          classSectionId: csId,
          subjectId: sub.id,
          status,
          submittedBy: status === 'Draft' ? undefined : 'Mrs. Kavita Nair',
          submittedAt: status === 'Draft' ? undefined : '2026-12-19T11:20:00',
          reviewComment: status === 'Correction Requested' ? 'Please re-verify Question 4 marks for Roll No ending 03.' : undefined,
          approvedBy: status === 'Approved' || status === 'Locked' ? 'Mr. Rajesh Kulkarni' : undefined,
          approvedAt: status === 'Approved' || status === 'Locked' ? '2026-12-20T16:45:00' : undefined,
          lockedBy: status === 'Locked' ? 'Dr. Meera Verma' : undefined,
          lockedAt: status === 'Locked' ? '2026-12-21T10:00:00' : undefined,
          version: status === 'Locked' ? 2 : 1,
        });
      });
    });
  });

  // Co-Scholastic entries
  const gradesAE = ['A', 'A', 'B', 'A', 'B', 'C'];
  const gradesIA = ['A1', 'A2', 'B1', 'A1', 'A2', 'B2'];
  const gradesDisc = ['A', 'A', 'A', 'B', 'A', 'B'];
  const remarksPool = [
    'Consistent, attentive, and demonstrates strong analytical thinking in class discussions.',
    'Shows remarkable curiosity and participates actively in laboratory and group projects.',
    'Polite and disciplined; regular revision in mathematics will elevate performance further.',
    'Exemplary academic progress with commendable leadership in co-curricular activities.',
    'Good grasp of core concepts; encouraged to practice time management during examinations.',
  ];

  const coScholastic: CoScholasticEntry[] = [];
  students.forEach((stu, idx) => {
    const cg = getClassGroup(stu.classLevel);
    (['Term I', 'Term II'] as const).forEach((term) => {
      coScholastic.push({
        id: `${stu.sessionId}__${term}__${stu.id}`,
        sessionId: stu.sessionId,
        term,
        classSectionId: stu.classSectionId,
        studentId: stu.id,
        artEducation: gradesAE[(idx + (term === 'Term II' ? 1 : 0)) % gradesAE.length],
        healthPE: cg === 'XI-XII' ? gradesIA[idx % gradesIA.length] : gradesAE[(idx + 2) % gradesAE.length],
        workExperienceSEWA: cg === 'XI-XII' ? gradesIA[(idx + 1) % gradesIA.length] : gradesAE[(idx + 1) % gradesAE.length],
        generalStudies: cg === 'XI-XII' ? gradesIA[(idx + 2) % gradesIA.length] : '—',
        gamesFitness: gradesAE[idx % gradesAE.length],
        discipline: gradesDisc[idx % gradesDisc.length],
        participationNote: 'Active participation in inter-house debates & sports meet.',
        teacherRemark: remarksPool[idx % remarksPool.length],
        updatedBy: 'Class Teacher',
        updatedAt: '2026-12-18T15:00:00',
      });
    });
  });

  const gradingConfig: GradingConfig = {
    scholasticVIVIII: [
      { grade: 'A1', min: 91, max: 100, label: 'Outstanding', color: '#7451F8' },
      { grade: 'A2', min: 81, max: 90, label: 'Excellent', color: '#8C6EFA' },
      { grade: 'B1', min: 71, max: 80, label: 'Very Good', color: '#2BB49A' },
      { grade: 'B2', min: 61, max: 70, label: 'Good', color: '#45C5AC' },
      { grade: 'C1', min: 51, max: 60, label: 'Fair', color: '#EFA93A' },
      { grade: 'C2', min: 41, max: 50, label: 'Average', color: '#F3BE66' },
      { grade: 'D', min: 33, max: 40, label: 'Needs Improvement', color: '#E07E3E' },
      { grade: 'E', min: 0, max: 32, label: 'Unsatisfactory', color: '#E54D6E' },
    ],
    scholasticIXX: [
      { grade: 'A1', min: 91, max: 100, label: 'Top 1/8th / Outstanding', color: '#7451F8' },
      { grade: 'A2', min: 81, max: 90, label: 'Excellent', color: '#8C6EFA' },
      { grade: 'B1', min: 71, max: 80, label: 'Very Good', color: '#2BB49A' },
      { grade: 'B2', min: 61, max: 70, label: 'Good', color: '#45C5AC' },
      { grade: 'C1', min: 51, max: 60, label: 'Fair', color: '#EFA93A' },
      { grade: 'C2', min: 41, max: 50, label: 'Satisfactory', color: '#F3BE66' },
      { grade: 'D', min: 33, max: 40, label: 'Marginal Pass', color: '#E07E3E' },
      { grade: 'E', min: 0, max: 32, label: 'Essential Repeat / Fail', color: '#E54D6E' },
    ],
    internalXIXII: [
      { grade: 'A1', min: 91, max: 100, label: 'Outstanding', color: '#7451F8' },
      { grade: 'A2', min: 81, max: 90, label: 'Excellent', color: '#8C6EFA' },
      { grade: 'B1', min: 71, max: 80, label: 'Very Good', color: '#2BB49A' },
      { grade: 'B2', min: 61, max: 70, label: 'Good', color: '#45C5AC' },
      { grade: 'C1', min: 51, max: 60, label: 'Above Average', color: '#EFA93A' },
      { grade: 'C2', min: 41, max: 50, label: 'Average', color: '#F3BE66' },
      { grade: 'D1', min: 37, max: 40, label: 'Pass', color: '#E07E3E' },
      { grade: 'D2', min: 33, max: 36, label: 'Marginal Pass', color: '#EA965C' },
      { grade: 'E', min: 0, max: 32, label: 'Essential Repeat', color: '#E54D6E' },
    ],
    discipline: [
      { grade: 'A', label: 'Outstanding', description: 'Exemplary conduct, regularity, and respect for school ethos.' },
      { grade: 'B', label: 'Very Good', description: 'Consistent positive behavior and cooperation.' },
      { grade: 'C', label: 'Fair', description: 'Satisfactory conduct with scope for improvement.' },
    ],
    coScholasticIXX: [
      { grade: 'A', label: 'Outstanding', description: 'Exceptional interest & achievement.' },
      { grade: 'B', label: 'Very Good', description: 'Consistent participation & skill.' },
      { grade: 'C', label: 'Good', description: 'Satisfactory effort and involvement.' },
      { grade: 'D', label: 'Fair', description: 'Needs encouragement to participate.' },
      { grade: 'E', label: 'Needs Improvement', description: 'Requires focused guidance.' },
    ],
    separatePassForTheoryPractical: true,
    minPassPercentage: 33,
    assessmentRules: {
      term1WeightPct: 40,
      term2WeightPct: 60,
      useBestOfTwoTests: true,
      classXIIUsePreBoardForTerm2: true,
    },
  };

  const auditLogs: AuditLogEntry[] = [
    { id: 'al_1', timestamp: '2026-12-21T10:00:00', actorName: 'Dr. Meera Verma', actorRole: 'super_admin', action: 'Result Locked', entity: 'Mid-Term / Half-Yearly (VI–VIII)', details: 'Term I approved records locked for final report card printing.' },
    { id: 'al_2', timestamp: '2026-12-20T16:45:00', actorName: 'Mr. Rajesh Kulkarni', actorRole: 'exam_incharge', action: 'Result Approved', entity: 'Pre-Board I (Class X-A) — English & Hindi', details: 'Verified max marks validation and approved 2 mark sheets.' },
    { id: 'al_3', timestamp: '2026-12-19T15:10:00', actorName: 'Mr. Rajesh Kulkarni', actorRole: 'exam_incharge', action: 'Correction Requested', entity: 'PWT-3 (VI–VIII) — Hindi', details: 'Returned sheet to teacher for Roll No 06A03 verification.', reason: 'Discrepancy observed in handwritten sheet.' },
    { id: 'al_4', timestamp: '2026-12-18T11:30:00', actorName: 'Ms. Anjali Deshmukh', actorRole: 'teacher', action: 'Marks Submitted', entity: 'Pre-Board I (Class X-A) — Mathematics', details: 'Submitted all 7 student entries for Exam In-charge review.' },
  ];

  const resultSnapshots: ResultSnapshot[] = [
    { id: 'snap_1', sessionId: 'sess_2026_27', examId: 'ex_m_hy', classSectionId: 'cs_8a', version: 1, approvedAt: '2026-10-05T14:20:00', approvedBy: 'Mr. Rajesh Kulkarni', avgPercentage: 76.4, passCount: 6, failCount: 1, note: 'Initial Term I approval snapshot.' },
    { id: 'snap_2', sessionId: 'sess_2026_27', examId: 'ex_s_hy', classSectionId: 'cs_10a', version: 1, approvedAt: '2026-10-08T16:05:00', approvedBy: 'Mr. Rajesh Kulkarni', avgPercentage: 79.8, passCount: 7, failCount: 0, note: 'Class X-A Mid-Term final snapshot.' },
    { id: 'snap_3', sessionId: 'sess_2026_27', examId: 'ex_h_hy', classSectionId: 'cs_12s', version: 1, approvedAt: '2026-10-10T11:40:00', approvedBy: 'Dr. Meera Verma', avgPercentage: 74.2, passCount: 6, failCount: 1, note: 'Class XII Science Mid-Term approved version.' },
  ];

  const timetable = [
    // Class X Pre-Board I Timetable (Published)
    { id: 'tt_pb1_1', sessionId: 'sess_2026_27', examId: 'ex_s_pb1', classSectionId: 'cs_10a', subjectId: 'sub_s_eng', date: '2026-12-07', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'Hall A (C-204)', invigilatorId: 'usr_t3', maxMarks: 80, instructions: '15 min reading time before writing begins.', published: true },
    { id: 'tt_pb1_2', sessionId: 'sess_2026_27', examId: 'ex_s_pb1', classSectionId: 'cs_10a', subjectId: 'sub_s_mat', date: '2026-12-09', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'Hall A (C-204)', invigilatorId: 'usr_t2', maxMarks: 80, instructions: 'Graph sheets will be supplied inside exam hall.', published: true },
    { id: 'tt_pb1_3', sessionId: 'sess_2026_27', examId: 'ex_s_pb1', classSectionId: 'cs_10a', subjectId: 'sub_s_sci', date: '2026-12-11', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'Hall A (C-204)', invigilatorId: 'usr_t4', maxMarks: 80, instructions: 'Carry geometry box and blue/black ball pen only.', published: true },
    { id: 'tt_pb1_4', sessionId: 'sess_2026_27', examId: 'ex_s_pb1', classSectionId: 'cs_10a', subjectId: 'sub_s_sst', date: '2026-12-14', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'Hall A (C-204)', invigilatorId: 'usr_t1', maxMarks: 80, instructions: 'Attach map work sheet securely to answer booklet.', published: true },
    { id: 'tt_pb1_5', sessionId: 'sess_2026_27', examId: 'ex_s_pb1', classSectionId: 'cs_10a', subjectId: 'sub_s_hin', date: '2026-12-16', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'Hall A (C-204)', invigilatorId: 'usr_t1', maxMarks: 80, instructions: 'Follow word limits strictly for writing section.', published: true },
    { id: 'tt_pb1_6', sessionId: 'sess_2026_27', examId: 'ex_s_pb1', classSectionId: 'cs_10a', subjectId: 'sub_s_it', date: '2026-12-18', startTime: '09:00', endTime: '11:00', durationMin: 120, roomNo: 'Computer Lab 1', invigilatorId: 'usr_t3', maxMarks: 50, instructions: 'Practical (50 marks) held immediately after theory.', published: true },

    // Class XII Science Pre-Board I Timetable (Published)
    { id: 'tt_12pb_1', sessionId: 'sess_2026_27', examId: 'ex_h_pb1', classSectionId: 'cs_12s', subjectId: 'sub_h_eng', date: '2026-12-08', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'D-304', invigilatorId: 'usr_t4', maxMarks: 80, instructions: 'Report 20 minutes prior to commencement.', published: true },
    { id: 'tt_12pb_2', sessionId: 'sess_2026_27', examId: 'ex_h_pb1', classSectionId: 'cs_12s', subjectId: 'sub_h_phy', date: '2026-12-10', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'D-304', invigilatorId: 'usr_t4', maxMarks: 70, instructions: 'No calculators allowed. Log tables provided.', published: true },
    { id: 'tt_12pb_3', sessionId: 'sess_2026_27', examId: 'ex_h_pb1', classSectionId: 'cs_12s', subjectId: 'sub_h_che', date: '2026-12-12', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'D-304', invigilatorId: 'usr_t2', maxMarks: 70, instructions: 'Lab practical schedule posted separately.', published: true },
    { id: 'tt_12pb_4', sessionId: 'sess_2026_27', examId: 'ex_h_pb1', classSectionId: 'cs_12s', subjectId: 'sub_h_mat', date: '2026-12-15', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'D-304', invigilatorId: 'usr_t2', maxMarks: 80, instructions: 'Rough work margin on right side of page.', published: true },
    { id: 'tt_12pb_5', sessionId: 'sess_2026_27', examId: 'ex_h_pb1', classSectionId: 'cs_12s', subjectId: 'sub_h_cs', date: '2026-12-19', startTime: '09:00', endTime: '12:00', durationMin: 180, roomNo: 'CS Lab 2', invigilatorId: 'usr_t4', maxMarks: 70, instructions: 'Python & SQL practical evaluation on same week.', published: true },

    // Class VIII Annual Timetable (Draft / Upcoming)
    { id: 'tt_8ann_1', sessionId: 'sess_2026_27', examId: 'ex_m_ann', classSectionId: 'cs_8a', subjectId: 'sub_m_eng', date: '2027-02-22', startTime: '09:00', endTime: '11:30', durationMin: 150, roomNo: 'B-108', invigilatorId: 'usr_t1', maxMarks: 100, instructions: 'School uniform & ID card mandatory.', published: false },
    { id: 'tt_8ann_2', sessionId: 'sess_2026_27', examId: 'ex_m_ann', classSectionId: 'cs_8a', subjectId: 'sub_m_mat', date: '2027-02-25', startTime: '09:00', endTime: '11:30', durationMin: 150, roomNo: 'B-108', invigilatorId: 'usr_t2', maxMarks: 100, instructions: 'Bring ruler, compass and protractor.', published: false },
    { id: 'tt_8ann_3', sessionId: 'sess_2026_27', examId: 'ex_m_ann', classSectionId: 'cs_8a', subjectId: 'sub_m_sci', date: '2027-03-01', startTime: '09:00', endTime: '11:30', durationMin: 150, roomNo: 'B-108', invigilatorId: 'usr_t2', maxMarks: 100, instructions: 'Draw neat labelled diagrams where required.', published: false },
    { id: 'tt_8ann_4', sessionId: 'sess_2026_27', examId: 'ex_m_ann', classSectionId: 'cs_8a', subjectId: 'sub_m_sst', date: '2027-03-04', startTime: '09:00', endTime: '11:30', durationMin: 150, roomNo: 'B-108', invigilatorId: 'usr_t1', maxMarks: 100, instructions: 'Map sheet provided inside booklet.', published: false },
    { id: 'tt_8ann_5', sessionId: 'sess_2026_27', examId: 'ex_m_ann', classSectionId: 'cs_8a', subjectId: 'sub_m_hin', date: '2027-03-08', startTime: '09:00', endTime: '11:30', durationMin: 150, roomNo: 'B-108', invigilatorId: 'usr_t1', maxMarks: 100, instructions: 'Neat handwriting carries presentation weight.', published: false },
  ];

  return {
    schoolProfile,
    currentUserId: 'usr_admin',
    activeSessionId: 'sess_2026_27',
    users,
    sessions,
    classSections,
    subjects,
    students,
    examinations,
    markEntries,
    markSheets,
    coScholastic,
    gradingConfig,
    auditLogs,
    resultSnapshots,
    timetable,
  };
}
