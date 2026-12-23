import type {
  ClassGroup,
  ExamComponentConfig,
  Examination,
  GradeBand,
  GradingConfig,
  MarkComponentValues,
  MarkEntry,
  SchoolClassSection,
  Student,
  Subject,
} from '../types/ems';
import { round2 } from './helpers';

export interface SubjectExamResult {
  subject: Subject;
  theoryObt: number | null;
  theoryMax: number;
  practicalObt: number | null;
  practicalMax: number;
  projectObt: number | null;
  projectMax: number;
  internalObt: number | null;
  internalMax: number;
  maObt: number | null;
  portfolioObt: number | null;
  seObt: number | null;
  activityNotebookObt: number | null;
  skillDemoObt: number | null;
  oralVivaObt: number | null;
  obtained: number;
  maxMarks: number;
  percentage: number;
  grade: string;
  theoryPass: boolean;
  practicalPass: boolean;
  passed: boolean;
  statusText: 'PASS' | 'FAIL' | 'COMP' | 'AB' | 'INC';
  isAbsent: boolean;
  isIncomplete: boolean;
  breakdownNote?: string;
}

export interface ConsolidatedSubjectResult {
  subject: Subject;
  // Detailed VI-VIII / IX-X / XI-XII raw & weighted fields (no fake defaults)
  pwt1: number | null;
  pwt2: number | null;
  pwt3: number | null;
  pwt4: number | null;
  bestTerm1Tests: string[];
  bestTerm2Tests: string[];
  term1TestWeighted: number | null;
  term2TestWeighted: number | null;
  term1ExamScore: number | null;
  term1ExamWeighted: number | null;
  term2ExamScore: number | null;
  term2ExamWeighted: number | null;
  t1MA: number | null;
  t1Portfolio: number | null;
  t1SE: number | null;
  t2MA: number | null;
  t2Portfolio: number | null;
  t2SE: number | null;
  term1InternalSum: number;
  term2InternalSum: number;
  term1Total: number | null;
  term1Weighted40: number | null;
  term2Total: number | null;
  term2Weighted60: number | null;
  preBoard1: number | null;
  preBoard2: number | null;
  theoryObt: number;
  theoryMax: number;
  practicalObt: number;
  practicalMax: number;
  finalObtained: number;
  finalMax: number;
  percentage: number;
  grade: string;
  theoryPass: boolean;
  practicalPass: boolean;
  passed: boolean;
  isIncomplete: boolean;
  statusText: 'PASS' | 'FAIL' | 'ER' | 'INC';
  formulaSummary: string;
}

export interface StudentExamReport {
  student: Student;
  classSection: SchoolClassSection;
  exam: Examination;
  subjects: SubjectExamResult[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: string;
  passedAll: boolean;
  resultStatus: 'PASS' | 'FAIL' | 'COMPARTMENT' | 'ESSENTIAL REPEAT' | 'INCOMPLETE';
  failedSubjects: string[];
  incompleteCount: number;
}

export interface StudentConsolidatedReport {
  student: Student;
  classSection: SchoolClassSection;
  classGroup: ClassGroup;
  subjects: ConsolidatedSubjectResult[];
  vocationalSubjects: ConsolidatedSubjectResult[];
  totalTerm1: number;
  totalTerm2: number;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: string;
  passedAll: boolean;
  resultStatus: 'PASS' | 'FAIL' | 'COMPARTMENT' | 'ESSENTIAL REPEAT' | 'PROMOTED' | 'INCOMPLETE';
  failedSubjects: string[];
  incompleteCount: number;
}

export function getGradeForPercentage(
  percentage: number,
  classGroup: ClassGroup,
  gradingConfig: GradingConfig,
  isInternalXI_XII = false
): string {
  const bands: GradeBand[] =
    isInternalXI_XII && classGroup === 'XI-XII'
      ? gradingConfig.internalXIXII
      : classGroup === 'VI-VIII'
        ? gradingConfig.scholasticVIVIII
        : classGroup === 'IX-X'
          ? gradingConfig.scholasticIXX
          : gradingConfig.internalXIXII;
  const rounded = Math.round(percentage);
  for (const b of bands) {
    if (rounded >= b.min && rounded <= b.max) return b.grade;
  }
  return rounded < 33 ? 'E' : 'A1';
}

export function getExamComponentsForSubject(exam: Examination, subject: Subject): ExamComponentConfig[] {
  // Periodic / Unit Tests (40 marks)
  if (
    exam.category === 'PWT_1' ||
    exam.category === 'PWT_2' ||
    exam.category === 'PWT_3' ||
    exam.category === 'PWT_4' ||
    exam.category === 'UT_1' ||
    exam.category === 'UT_2' ||
    exam.category === 'UT_3' ||
    exam.category === 'UT_4'
  ) {
    return [
      {
        id: 'theory',
        key: 'theory',
        label: 'Written Test',
        maxMarks: exam.maxMarksDefault || 40,
        weightageMarks: exam.classGroup === 'VI-VIII' ? 20 : 5,
      },
    ];
  }

  // Pre-Board exams (Class X & XII only)
  if (exam.category === 'PRE_BOARD_1' || exam.category === 'PRE_BOARD_2') {
    if (subject.category === 'CLASS_X_SKILL_50_50') {
      return [
        { id: 'theory', key: 'theory', label: 'Theory', maxMarks: 50, weightageMarks: 50 },
        { id: 'practical', key: 'practical', label: 'Practical', maxMarks: 50, weightageMarks: 50 },
      ];
    }
    if (subject.hasPractical && subject.practicalMax > 0) {
      return [
        { id: 'theory', key: 'theory', label: 'Theory', maxMarks: subject.theoryMax, weightageMarks: subject.theoryMax },
        { id: 'practical', key: 'practical', label: 'Practical / Proj', maxMarks: subject.practicalMax, weightageMarks: subject.practicalMax },
      ];
    }
    return [
      { id: 'theory', key: 'theory', label: 'Theory', maxMarks: subject.theoryMax || 80, weightageMarks: subject.theoryMax || 80 },
      { id: 'internal', key: 'internal', label: 'Internal / PA', maxMarks: subject.internalMax || 20, weightageMarks: subject.internalMax || 20 },
    ];
  }

  // VI-VIII Half-Yearly / Annual
  if (exam.classGroup === 'VI-VIII') {
    if (subject.category === 'VOCATIONAL_ART_PE') {
      return [
        { id: 'theory', key: 'theory', label: 'Assessment Test', maxMarks: 30, weightageMarks: 30 },
        { id: 'activityNotebook', key: 'activityNotebook', label: 'Activity Notebook', maxMarks: 20, weightageMarks: 20 },
        { id: 'skillDemo', key: 'skillDemo', label: 'Skill Demo / Proj', maxMarks: 30, weightageMarks: 30 },
        { id: 'oralViva', key: 'oralViva', label: 'Oral / Viva Voce', maxMarks: 20, weightageMarks: 20 },
      ];
    }
    return [
      { id: 'theory', key: 'theory', label: 'Term Exam (100→50)', maxMarks: 100, weightageMarks: 50 },
      { id: 'ma', key: 'ma', label: 'Multiple Assessment', maxMarks: 10, weightageMarks: 10 },
      { id: 'portfolio', key: 'portfolio', label: 'Portfolio', maxMarks: 10, weightageMarks: 10 },
      { id: 'se', key: 'se', label: 'Subject Enrichment', maxMarks: 10, weightageMarks: 10 },
    ];
  }

  // IX-X Mid-Term / Annual
  if (exam.classGroup === 'IX-X') {
    if (subject.category === 'CLASS_X_SKILL_50_50' || subject.isSkill) {
      return [
        { id: 'theory', key: 'theory', label: 'Theory', maxMarks: 50, weightageMarks: 50 },
        { id: 'practical', key: 'practical', label: 'Practical / Project', maxMarks: 50, weightageMarks: 50 },
      ];
    }
    return [
      { id: 'theory', key: 'theory', label: 'Theory', maxMarks: 80, weightageMarks: 80 },
      { id: 'ma', key: 'ma', label: 'Multiple Assessment', maxMarks: 5, weightageMarks: 5 },
      { id: 'portfolio', key: 'portfolio', label: 'Portfolio', maxMarks: 5, weightageMarks: 5 },
      { id: 'se', key: 'se', label: 'Subject Enrichment', maxMarks: 5, weightageMarks: 5 },
      { id: 'internal', key: 'internal', label: 'Periodic Test Wt.', maxMarks: 5, weightageMarks: 5 },
    ];
  }

  // XI-XII by Subject Category (80/20, 70/30, 60/40)
  return [
    { id: 'theory', key: 'theory', label: 'Theory', maxMarks: subject.theoryMax, weightageMarks: subject.theoryMax },
    {
      id: 'practical',
      key: 'practical',
      label: subject.category === 'CAT1_LANG_HUM_COM' ? 'Project / IA' : 'Practical / Project',
      maxMarks: subject.practicalMax + subject.projectMax + subject.internalMax || 20,
      weightageMarks: subject.practicalMax + subject.projectMax + subject.internalMax || 20,
    },
  ];
}

export function calculateComponentTotal(
  values: MarkComponentValues | undefined,
  components: ExamComponentConfig[]
): { obtained: number; maxMarks: number; rawObtained: number; rawMax: number; isAbsent: boolean; isIncomplete: boolean } {
  if (!values) {
    const rawMax = components.reduce((s, c) => s + c.maxMarks, 0);
    return { obtained: 0, maxMarks: rawMax, rawObtained: 0, rawMax, isAbsent: false, isIncomplete: true };
  }
  let allAB = true;
  let anyMissing = false;
  let rawObtained = 0;
  let rawMax = 0;

  for (const comp of components) {
    const v = values[comp.key as keyof MarkComponentValues];
    rawMax += comp.maxMarks;
    if (v === undefined || v === null) {
      anyMissing = true;
      allAB = false;
    } else if (v === 'AB') {
      // absent = 0
    } else if (v === 'EX') {
      rawMax -= comp.maxMarks;
      allAB = false;
    } else {
      allAB = false;
      rawObtained += Number(v);
    }
  }
  return {
    obtained: round2(rawObtained),
    maxMarks: rawMax > 0 ? rawMax : components.reduce((s, c) => s + c.maxMarks, 0),
    rawObtained: round2(rawObtained),
    rawMax,
    isAbsent: allAB && components.length > 0 && !anyMissing,
    isIncomplete: anyMissing,
  };
}

export function buildStudentExamReport(
  student: Student,
  classSection: SchoolClassSection,
  exam: Examination,
  allSubjects: Subject[],
  markEntries: MarkEntry[],
  gradingConfig: GradingConfig
): StudentExamReport {
  const relevantSubjects = allSubjects.filter(
    (sub) =>
      student.subjectIds.includes(sub.id) &&
      exam.subjectIds.includes(sub.id) &&
      sub.applicableClasses.includes(student.classLevel)
  );

  const subjectResults: SubjectExamResult[] = relevantSubjects.map((subject) => {
    const comps = getExamComponentsForSubject(exam, subject);
    const entry = markEntries.find(
      (m) => m.examId === exam.id && m.classSectionId === classSection.id && m.subjectId === subject.id && m.studentId === student.id
    );
    const vals = entry?.values;
    const calc = calculateComponentTotal(vals, comps);
    const percentage = calc.maxMarks > 0 ? round2((calc.obtained / calc.maxMarks) * 100) : 0;
    const grade = calc.isIncomplete
      ? '—'
      : getGradeForPercentage(percentage, classSection.classGroup, gradingConfig, classSection.classGroup === 'XI-XII');

    const theoryComp = comps.find((c) => c.key === 'theory');
    const practComp = comps.find((c) => c.key === 'practical');
    const theoryObt = typeof vals?.theory === 'number' ? vals.theory : vals?.theory === 'AB' ? 0 : null;
    const practicalObt = typeof vals?.practical === 'number' ? vals.practical : vals?.practical === 'AB' ? 0 : null;
    const theoryMax = theoryComp?.maxMarks || 0;
    const practicalMax = practComp?.maxMarks || 0;

    const minPct = gradingConfig.minPassPercentage || 33;
  const t1WtRatio = (gradingConfig.assessmentRules?.term1WeightPct ?? 40) / 100;
  const t2WtRatio = (gradingConfig.assessmentRules?.term2WeightPct ?? 60) / 100;
  const useBestTwo = gradingConfig.assessmentRules?.useBestOfTwoTests ?? true;
    const theoryPass =
      !gradingConfig.separatePassForTheoryPractical || theoryMax === 0 || calc.isIncomplete
        ? percentage >= minPct
        : ((theoryObt ?? 0) / theoryMax) * 100 >= minPct;
    const practicalPass =
      !gradingConfig.separatePassForTheoryPractical || practicalMax === 0 || calc.isIncomplete
        ? true
        : ((practicalObt ?? 0) / practicalMax) * 100 >= minPct;
    const passed = !calc.isIncomplete && !calc.isAbsent && percentage >= minPct && theoryPass && practicalPass;

    let statusText: SubjectExamResult['statusText'] = 'PASS';
    if (calc.isIncomplete) statusText = 'INC';
    else if (calc.isAbsent) statusText = 'AB';
    else if (!passed) statusText = 'FAIL';

    return {
      subject,
      theoryObt,
      theoryMax,
      practicalObt,
      practicalMax,
      projectObt: typeof vals?.project === 'number' ? vals.project : null,
      projectMax: comps.find((c) => c.key === 'project')?.maxMarks || 0,
      internalObt: typeof vals?.internal === 'number' ? vals.internal : null,
      internalMax: comps.find((c) => c.key === 'internal')?.maxMarks || 0,
      maObt: typeof vals?.ma === 'number' ? vals.ma : null,
      portfolioObt: typeof vals?.portfolio === 'number' ? vals.portfolio : null,
      seObt: typeof vals?.se === 'number' ? vals.se : null,
      activityNotebookObt: typeof vals?.activityNotebook === 'number' ? vals.activityNotebook : null,
      skillDemoObt: typeof vals?.skillDemo === 'number' ? vals.skillDemo : null,
      oralVivaObt: typeof vals?.oralViva === 'number' ? vals.oralViva : null,
      obtained: calc.obtained,
      maxMarks: calc.maxMarks,
      percentage,
      grade,
      theoryPass,
      practicalPass,
      passed,
      statusText,
      isAbsent: calc.isAbsent,
      isIncomplete: calc.isIncomplete,
    };
  });

  const totalObtained = round2(subjectResults.reduce((s, r) => s + r.obtained, 0));
  const totalMax = subjectResults.reduce((s, r) => s + r.maxMarks, 0);
  const percentage = totalMax > 0 ? round2((totalObtained / totalMax) * 100) : 0;
  const incompleteCount = subjectResults.filter((r) => r.isIncomplete).length;
  const failedSubjects = subjectResults.filter((r) => !r.passed && !r.isIncomplete).map((r) => r.subject.name);
  const overallGrade =
    incompleteCount === subjectResults.length && subjectResults.length > 0
      ? '—'
      : getGradeForPercentage(percentage, classSection.classGroup, gradingConfig, classSection.classGroup === 'XI-XII');

  let resultStatus: StudentExamReport['resultStatus'] = 'PASS';
  if (incompleteCount > 0) resultStatus = 'INCOMPLETE';
  else if (failedSubjects.length === 0) resultStatus = 'PASS';
  else if (failedSubjects.length === 1) resultStatus = 'COMPARTMENT';
  else resultStatus = classSection.classGroup === 'XI-XII' ? 'ESSENTIAL REPEAT' : 'FAIL';

  return {
    student,
    classSection,
    exam,
    subjects: subjectResults,
    totalObtained,
    totalMax,
    percentage,
    overallGrade,
    passedAll: failedSubjects.length === 0 && incompleteCount === 0,
    resultStatus,
    failedSubjects,
    incompleteCount,
  };
}

export function pickBestTwoTests(tests: { label: string; score: number | null; max: number }[]): {
  pickedLabels: string[];
  avgPct: number;
  sumPicked: number;
  maxPicked: number;
  hasAny: boolean;
} {
  const valid = tests.filter((t) => typeof t.score === 'number' && t.max > 0) as {
    label: string;
    score: number;
    max: number;
  }[];
  if (valid.length === 0) return { pickedLabels: [], avgPct: 0, sumPicked: 0, maxPicked: 0, hasAny: false };
  const sorted = [...valid].sort((a, b) => b.score / b.max - a.score / a.max);
  const top2 = sorted.slice(0, Math.min(2, sorted.length));
  const sumPicked = top2.reduce((s, t) => s + t.score, 0);
  const maxPicked = top2.reduce((s, t) => s + t.max, 0);
  return {
    pickedLabels: top2.map((t) => t.label),
    avgPct: maxPicked > 0 ? round2((sumPicked / maxPicked) * 100) : 0,
    sumPicked: round2(sumPicked),
    maxPicked,
    hasAny: true,
  };
}

export function buildConsolidatedStudentReport(
  student: Student,
  classSection: SchoolClassSection,
  allSubjects: Subject[],
  sessionExams: Examination[],
  markEntries: MarkEntry[],
  gradingConfig: GradingConfig
): StudentConsolidatedReport {
  const cg = classSection.classGroup;
  const studentSubjects = allSubjects.filter(
    (s) => student.subjectIds.includes(s.id) && s.applicableClasses.includes(student.classLevel) && s.category !== 'VOCATIONAL_ART_PE'
  );
  const vocSubjects = allSubjects.filter(
    (s) => student.subjectIds.includes(s.id) && s.applicableClasses.includes(student.classLevel) && s.category === 'VOCATIONAL_ART_PE'
  );

  const findScore = (examCat: string, subjectId: string, key: keyof MarkComponentValues = 'theory'): number | null => {
    const ex = sessionExams.find((e) => e.category === examCat && e.classSectionIds.includes(classSection.id));
    if (!ex) return null;
    const me = markEntries.find(
      (m) => m.examId === ex.id && m.classSectionId === classSection.id && m.subjectId === subjectId && m.studentId === student.id
    );
    const val = me?.values[key];
    return typeof val === 'number' ? val : val === 'AB' ? 0 : null;
  };

  const minPct = gradingConfig.minPassPercentage || 33;
  const t1WtRatio = (gradingConfig.assessmentRules?.term1WeightPct ?? 40) / 100;
  const t2WtRatio = (gradingConfig.assessmentRules?.term2WeightPct ?? 60) / 100;
  const useBestTwo = gradingConfig.assessmentRules?.useBestOfTwoTests ?? true;

  const computeSubject = (subject: Subject): ConsolidatedSubjectResult => {
    if (subject.category === 'VOCATIONAL_ART_PE') {
      const hyTest = findScore('HALF_YEARLY', subject.id, 'theory') ?? 0;
      const hyNB = findScore('HALF_YEARLY', subject.id, 'activityNotebook') ?? 0;
      const hyDemo = findScore('HALF_YEARLY', subject.id, 'skillDemo') ?? 0;
      const hyViva = findScore('HALF_YEARLY', subject.id, 'oralViva') ?? 0;
      const annTest = findScore('ANNUAL', subject.id, 'theory');
      const annNB = findScore('ANNUAL', subject.id, 'activityNotebook') ?? 0;
      const annDemo = findScore('ANNUAL', subject.id, 'skillDemo') ?? 0;
      const annViva = findScore('ANNUAL', subject.id, 'oralViva') ?? 0;
      const t1Total = round2(hyTest + hyNB + hyDemo + hyViva);
      const t2Total = annTest !== null ? round2(annTest + annNB + annDemo + annViva) : null;
      const finalObt = t2Total !== null ? round2(t1Total * 0.4 + t2Total * 0.6) : t1Total;
      return {
        subject,
        pwt1: null, pwt2: null, pwt3: null, pwt4: null,
        bestTerm1Tests: [], bestTerm2Tests: [],
        term1TestWeighted: null, term2TestWeighted: null,
        term1ExamScore: hyTest, term1ExamWeighted: hyTest,
        term2ExamScore: annTest, term2ExamWeighted: annTest,
        t1MA: hyDemo, t1Portfolio: hyNB, t1SE: hyViva,
        t2MA: annTest !== null ? annDemo : null, t2Portfolio: annTest !== null ? annNB : null, t2SE: annTest !== null ? annViva : null,
        term1InternalSum: round2(hyNB + hyDemo + hyViva),
        term2InternalSum: t2Total !== null ? round2(annNB + annDemo + annViva) : 0,
        term1Total: t1Total, term1Weighted40: round2(t1Total * 0.4),
        term2Total: t2Total, term2Weighted60: t2Total !== null ? round2(t2Total * 0.6) : null,
        preBoard1: null, preBoard2: null,
        theoryObt: round2(hyTest), theoryMax: 30,
        practicalObt: round2(hyNB + hyDemo + hyViva), practicalMax: 70,
        finalObtained: finalObt, finalMax: 100,
        percentage: finalObt,
        grade: getGradeForPercentage(finalObt, cg, gradingConfig),
        theoryPass: finalObt >= minPct, practicalPass: true,
        passed: finalObt >= minPct, isIncomplete: false,
        statusText: finalObt >= minPct ? 'PASS' : 'FAIL',
        formulaSummary: `Art/PE/Voc: Test ${hyTest}/30 + Notebook ${hyNB}/20 + Skill Demo ${hyDemo}/30 + Viva ${hyViva}/20`,
      };
    }

    if (cg === 'VI-VIII') {
      const pwt1 = findScore('PWT_1', subject.id);
      const pwt2 = findScore('PWT_2', subject.id);
      const pwt3 = findScore('PWT_3', subject.id);
      const pwt4 = findScore('PWT_4', subject.id);
      const hy = findScore('HALF_YEARLY', subject.id, 'theory');
      const t1MA = findScore('HALF_YEARLY', subject.id, 'ma');
      const t1Port = findScore('HALF_YEARLY', subject.id, 'portfolio');
      const t1SE = findScore('HALF_YEARLY', subject.id, 'se');
      const ann = findScore('ANNUAL', subject.id, 'theory');
      const t2MA = findScore('ANNUAL', subject.id, 'ma');
      const t2Port = findScore('ANNUAL', subject.id, 'portfolio');
      const t2SE = findScore('ANNUAL', subject.id, 'se');

      const bestT1 = pickBestTwoTests([
        { label: 'PWT-1', score: pwt1, max: 40 },
        { label: 'PWT-2', score: pwt2, max: 40 },
      ]);
      const bestT2 = pickBestTwoTests([
        { label: 'PWT-3', score: pwt3, max: 40 },
        { label: 'PWT-4', score: pwt4, max: 40 },
      ]);

      const t1TestPct = useBestTwo
        ? bestT1.avgPct
        : round2(([pwt1, pwt2].filter((v): v is number => v !== null).reduce((a, b) => a + b, 0) / Math.max(1, [pwt1, pwt2].filter((v) => v !== null).length * 40)) * 100);
      const t2TestPct = useBestTwo
        ? bestT2.avgPct
        : round2(([pwt3, pwt4].filter((v): v is number => v !== null).reduce((a, b) => a + b, 0) / Math.max(1, [pwt3, pwt4].filter((v) => v !== null).length * 40)) * 100);
      const t1TestWt = bestT1.hasAny ? round2((t1TestPct / 100) * 20) : null;
      const t2TestWt = bestT2.hasAny ? round2((t2TestPct / 100) * 20) : null;
      const t1ExamWt = hy !== null ? round2((hy / 100) * 50) : null;
      const t2ExamWt = ann !== null ? round2((ann / 100) * 50) : null;
      const t1Int = round2((t1MA ?? 0) + (t1Port ?? 0) + (t1SE ?? 0));
      const t2Int = round2((t2MA ?? 0) + (t2Port ?? 0) + (t2SE ?? 0));

      const hasT1 = hy !== null || bestT1.hasAny;
      const hasT2 = ann !== null;
      const term1Total = hasT1 ? round2((t1TestWt ?? 0) + (t1ExamWt ?? 0) + t1Int) : null;
      const term2Total = hasT2 ? round2((t2TestWt ?? 0) + (t2ExamWt ?? 0) + t2Int) : null;

      const finalObt =
        term1Total !== null && term2Total !== null
          ? round2(term1Total * t1WtRatio + term2Total * t2WtRatio)
          : term1Total !== null
            ? term1Total
            : 0;
      const isIncomplete = term1Total === null && term2Total === null;
      const passed = !isIncomplete && finalObt >= minPct;

      return {
        subject,
        pwt1, pwt2, pwt3, pwt4,
        bestTerm1Tests: bestT1.pickedLabels,
        bestTerm2Tests: bestT2.pickedLabels,
        term1TestWeighted: t1TestWt,
        term2TestWeighted: t2TestWt,
        term1ExamScore: hy,
        term1ExamWeighted: t1ExamWt,
        term2ExamScore: ann,
        term2ExamWeighted: t2ExamWt,
        t1MA, t1Portfolio: t1Port, t1SE,
        t2MA, t2Portfolio: t2Port, t2SE,
        term1InternalSum: t1Int,
        term2InternalSum: t2Int,
        term1Total,
        term1Weighted40: term1Total !== null ? round2(term1Total * 0.4) : null,
        term2Total,
        term2Weighted60: term2Total !== null ? round2(term2Total * 0.6) : null,
        preBoard1: null,
        preBoard2: null,
        theoryObt: round2((t1ExamWt ?? 0) + (t2ExamWt ?? 0)),
        theoryMax: term2Total !== null ? 100 : 50,
        practicalObt: round2(t1Int + (term2Total !== null ? t2Int : 0)),
        practicalMax: term2Total !== null ? 60 : 30,
        finalObtained: finalObt,
        finalMax: 100,
        percentage: finalObt,
        grade: isIncomplete ? '—' : getGradeForPercentage(finalObt, cg, gradingConfig),
        theoryPass: passed,
        practicalPass: true,
        passed,
        isIncomplete,
        statusText: isIncomplete ? 'INC' : passed ? 'PASS' : 'FAIL',
        formulaSummary:
          term1Total !== null && term2Total !== null
            ? `Term I (${term1Total}×40%=${round2(term1Total * 0.4)}) + Term II (${term2Total}×60%=${round2(term2Total * 0.6)})`
            : `Term I Total (${term1Total ?? '—'}/100) · Term II Annual Pending`,
      };
    }

    if (cg === 'IX-X') {
      const ut1 = findScore('UT_1', subject.id);
      const ut2 = findScore('UT_2', subject.id);
      const ut3 = findScore('UT_3', subject.id);
      const hy = findScore('HALF_YEARLY', subject.id, 'theory');
      const hyMA = findScore('HALF_YEARLY', subject.id, 'ma');
      const hyPort = findScore('HALF_YEARLY', subject.id, 'portfolio');
      const hySE = findScore('HALF_YEARLY', subject.id, 'se');
      const pb1 = student.classLevel === 'X' ? findScore('PRE_BOARD_1', subject.id, 'theory') : null;
      const pb2 = student.classLevel === 'X' ? findScore('PRE_BOARD_2', subject.id, 'theory') : null;
      const ann = findScore('ANNUAL', subject.id, 'theory');
      const annPract = findScore('ANNUAL', subject.id, 'practical');
      const pb1Pract = student.classLevel === 'X' ? findScore('PRE_BOARD_1', subject.id, 'practical') : null;
      const hyPract = findScore('HALF_YEARLY', subject.id, 'practical');

      const bestPT = pickBestTwoTests([
        { label: 'PT-I', score: ut1, max: 40 },
        { label: 'PT-II', score: ut2, max: 40 },
        { label: 'PT-III', score: ut3, max: 40 },
      ]);
      const isSkill50 = subject.category === 'CLASS_X_SKILL_50_50' || subject.isSkill;
      const mainExamScore = ann ?? pb2 ?? pb1 ?? hy;
      const ptWt5 = bestPT.hasAny ? round2((bestPT.avgPct / 100) * 5) : 0;
      const realPASum = round2(ptWt5 + (hyMA ?? 0) + (hyPort ?? 0) + (hySE ?? 0));

      const theoryMax = isSkill50 ? 50 : 80;
      const practicalMax = isSkill50 ? 50 : 20;
      const isIncomplete = mainExamScore === null;

      const theoryObt = mainExamScore !== null ? round2(Math.min(mainExamScore, theoryMax)) : 0;
      const skillPractReal = annPract ?? pb1Pract ?? hyPract;
      const practicalObt = isSkill50
        ? round2(skillPractReal ?? 0)
        : round2(Math.min(realPASum, 20));
      const finalObt = isIncomplete ? 0 : round2(theoryObt + practicalObt);
      const theoryPass = !isIncomplete && (theoryObt / theoryMax) * 100 >= minPct;
      const practicalPass = !isIncomplete && (practicalObt / practicalMax) * 100 >= minPct;
      const passed = !isIncomplete && finalObt >= minPct && (!gradingConfig.separatePassForTheoryPractical || (theoryPass && practicalPass));

      return {
        subject,
        pwt1: ut1, pwt2: ut2, pwt3: ut3, pwt4: null,
        bestTerm1Tests: bestPT.pickedLabels, bestTerm2Tests: [],
        term1TestWeighted: bestPT.hasAny ? ptWt5 : null,
        term2TestWeighted: null,
        term1ExamScore: hy, term1ExamWeighted: hy,
        term2ExamScore: mainExamScore, term2ExamWeighted: theoryObt,
        t1MA: hyMA, t1Portfolio: hyPort, t1SE: hySE,
        t2MA: null, t2Portfolio: null, t2SE: null,
        term1InternalSum: realPASum, term2InternalSum: practicalObt,
        term1Total: hy, term1Weighted40: hy !== null ? round2(hy * 0.4) : null,
        term2Total: isIncomplete ? null : finalObt, term2Weighted60: isIncomplete ? null : round2(finalObt * 0.6),
        preBoard1: pb1, preBoard2: pb2,
        theoryObt, theoryMax, practicalObt, practicalMax,
        finalObtained: finalObt, finalMax: 100,
        percentage: finalObt,
        grade: isIncomplete ? '—' : getGradeForPercentage(finalObt, cg, gradingConfig),
        theoryPass, practicalPass, passed, isIncomplete,
        statusText: isIncomplete ? 'INC' : passed ? 'PASS' : 'FAIL',
        formulaSummary: isSkill50
          ? `6th Skill (50/50): Theory ${theoryObt}/50 + Practical ${practicalObt}/50`
          : `Board (80+20): Theory ${theoryObt}/80 + PA ${practicalObt}/20 (PT ${ptWt5} + MA ${hyMA ?? 0} + Port ${hyPort ?? 0} + SE ${hySE ?? 0})`,
      };
    }

    // XI-XII (Cat 1: 80/20, Cat 2: 70/30, Cat 3: 60/40)
    const ut1 = findScore('UT_1', subject.id);
    const ut2 = findScore('UT_2', subject.id);
    const ut3 = findScore('UT_3', subject.id);
    const hyTh = findScore('HALF_YEARLY', subject.id, 'theory');
    const hyPr = findScore('HALF_YEARLY', subject.id, 'practical');
    const pb1Th = student.classLevel === 'XII' ? findScore('PRE_BOARD_1', subject.id, 'theory') : null;
    const pb1Pr = student.classLevel === 'XII' ? findScore('PRE_BOARD_1', subject.id, 'practical') : null;
    const pb2Th = student.classLevel === 'XII' ? findScore('PRE_BOARD_2', subject.id, 'theory') : null;
    const pb2Pr = student.classLevel === 'XII' ? findScore('PRE_BOARD_2', subject.id, 'practical') : null;
    const annTh = findScore('ANNUAL', subject.id, 'theory');
    const annPr = findScore('ANNUAL', subject.id, 'practical');

    const bestUT = pickBestTwoTests([
      { label: 'UT-I', score: ut1, max: 40 },
      { label: 'UT-II', score: ut2, max: 40 },
      { label: 'UT-III', score: ut3, max: 40 },
    ]);

    const tMax = subject.theoryMax;
    const pMax = subject.practicalMax + subject.projectMax + subject.internalMax || 20;
    const hasT1 = hyTh !== null;
    const t2ThRaw = annTh ?? pb2Th ?? pb1Th;
    const t2PrRaw = annPr ?? pb2Pr ?? pb1Pr;
    const hasT2 = t2ThRaw !== null;
    const isIncomplete = !hasT1 && !hasT2;

    const t1Th = hyTh ?? 0;
    const t1Pr = hyPr ?? 0;
    const t2Th = t2ThRaw ?? t1Th;
    const t2Pr = t2PrRaw ?? t1Pr;

    const term1Total = hasT1 ? round2(t1Th + t1Pr) : null;
    const term2Total = hasT2 ? round2(t2Th + t2Pr) : null;
    const finalTh = hasT1 && hasT2 ? round2(t1Th * t1WtRatio + t2Th * t2WtRatio) : hasT1 ? t1Th : t2Th;
    const finalPr = hasT1 && hasT2 ? round2(t1Pr * t1WtRatio + t2Pr * t2WtRatio) : hasT1 ? t1Pr : t2Pr;
    const finalObt = isIncomplete ? 0 : round2(finalTh + finalPr);
    const theoryPass = !isIncomplete && (finalTh / tMax) * 100 >= minPct;
    const practicalPass = !isIncomplete && (finalPr / pMax) * 100 >= minPct;
    const passed = !isIncomplete && finalObt >= minPct && (!gradingConfig.separatePassForTheoryPractical || (theoryPass && practicalPass));

    return {
      subject,
      pwt1: ut1, pwt2: ut2, pwt3: ut3, pwt4: null,
      bestTerm1Tests: bestUT.pickedLabels, bestTerm2Tests: [],
      term1TestWeighted: bestUT.hasAny ? bestUT.avgPct : null,
      term2TestWeighted: null,
      term1ExamScore: hyTh, term1ExamWeighted: term1Total !== null ? round2(term1Total * 0.4) : null,
      term2ExamScore: t2ThRaw, term2ExamWeighted: term2Total !== null ? round2(term2Total * 0.6) : null,
      t1MA: null, t1Portfolio: null, t1SE: null,
      t2MA: null, t2Portfolio: null, t2SE: null,
      term1InternalSum: t1Pr, term2InternalSum: t2Pr,
      term1Total, term1Weighted40: term1Total !== null ? round2(term1Total * 0.4) : null,
      term2Total, term2Weighted60: term2Total !== null ? round2(term2Total * 0.6) : null,
      preBoard1: pb1Th, preBoard2: pb2Th,
      theoryObt: finalTh, theoryMax: tMax, practicalObt: finalPr, practicalMax: pMax,
      finalObtained: finalObt, finalMax: 100,
      percentage: finalObt,
      grade: isIncomplete ? '—' : getGradeForPercentage(finalObt, cg, gradingConfig, true),
      theoryPass, practicalPass, passed, isIncomplete,
      statusText: isIncomplete ? 'INC' : passed ? 'PASS' : 'ER',
      formulaSummary: hasT1 && hasT2
        ? `Term I (${term1Total}×40%) + Term II (${term2Total}×60%) | Th ${finalTh}/${tMax} · Pr ${finalPr}/${pMax}`
        : `Single Term (${finalObt}/100) | Th ${finalTh}/${tMax} · Pr ${finalPr}/${pMax}`,
    };
  };

  const results = studentSubjects.map(computeSubject);
  const vocationalResults = vocSubjects.map(computeSubject);

  const totalTerm1 = round2(results.reduce((s, r) => s + (r.term1Total ?? 0), 0));
  const totalTerm2 = round2(results.reduce((s, r) => s + (r.term2Total ?? 0), 0));
  const totalObtained = round2(results.reduce((s, r) => s + r.finalObtained, 0));
  const totalMax = results.reduce((s, r) => s + r.finalMax, 0);
  const percentage = totalMax > 0 ? round2((totalObtained / totalMax) * 100) : 0;
  const incompleteCount = results.filter((r) => r.isIncomplete).length;
  const failedSubjects = results.filter((r) => !r.passed && !r.isIncomplete).map((r) => r.subject.name);
  const overallGrade =
    incompleteCount === results.length ? '—' : getGradeForPercentage(percentage, cg, gradingConfig, cg === 'XI-XII');

  let resultStatus: StudentConsolidatedReport['resultStatus'] = 'PASS';
  if (results.length > 0 && incompleteCount === results.length) resultStatus = 'INCOMPLETE';
  else if (failedSubjects.length === 0) resultStatus = 'PASS';
  else if (failedSubjects.length === 1) resultStatus = 'COMPARTMENT';
  else resultStatus = cg === 'XI-XII' ? 'ESSENTIAL REPEAT' : 'FAIL';

  return {
    student,
    classSection,
    classGroup: cg,
    subjects: results,
    vocationalSubjects: vocationalResults,
    totalTerm1,
    totalTerm2,
    totalObtained,
    totalMax,
    percentage,
    overallGrade,
    passedAll: failedSubjects.length === 0 && incompleteCount === 0,
    resultStatus,
    failedSubjects,
    incompleteCount,
  };
}
