import type { ClassGroup, ClassLevel, ExamCategory, SubjectCategory } from '../types/ems';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function getClassGroup(classLevel: ClassLevel): ClassGroup {
  if (classLevel === 'VI' || classLevel === 'VII' || classLevel === 'VIII') return 'VI-VIII';
  if (classLevel === 'IX' || classLevel === 'X') return 'IX-X';
  return 'XI-XII';
}

export function isPreBoardAllowed(classLevel: ClassLevel): boolean {
  return classLevel === 'X' || classLevel === 'XII';
}

export function isPreBoardCategory(category: ExamCategory): boolean {
  return category === 'PRE_BOARD_1' || category === 'PRE_BOARD_2';
}

export const ALL_CLASS_LEVELS: ClassLevel[] = ['VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export const CLASS_GROUP_LEVELS: Record<ClassGroup, ClassLevel[]> = {
  'VI-VIII': ['VI', 'VII', 'VIII'],
  'IX-X': ['IX', 'X'],
  'XI-XII': ['XI', 'XII'],
};

export const SUBJECT_CATEGORY_META: Record<
  SubjectCategory,
  { label: string; shortLabel: string; theory: number; practical: number; total: number; color: string }
> = {
  CAT1_LANG_HUM_COM: {
    label: 'Category 1 – Language / Humanities / Commerce',
    shortLabel: 'Cat 1 (80/20)',
    theory: 80,
    practical: 20,
    total: 100,
    color: 'bg-[#F1EDFF] text-[#5B38E5]',
  },
  CAT2_SCIENCE: {
    label: 'Category 2 – Science Stream',
    shortLabel: 'Cat 2 (70/30)',
    theory: 70,
    practical: 30,
    total: 100,
    color: 'bg-[#E8F8F4] text-[#1A8873]',
  },
  CAT3_SKILL: {
    label: 'Category 3 – Skill Subjects',
    shortLabel: 'Cat 3 (60/40)',
    theory: 60,
    practical: 40,
    total: 100,
    color: 'bg-[#FEF5E6] text-[#B77412]',
  },
  CLASS_X_SKILL_50_50: {
    label: 'Class X 6th Skill / Additional (50/50)',
    shortLabel: 'Skill (50/50)',
    theory: 50,
    practical: 50,
    total: 100,
    color: 'bg-[#FDEFE6] text-[#B6561D]',
  },
  SCHOLASTIC_VI_VIII: {
    label: 'Scholastic (VI–VIII Term Structure)',
    shortLabel: 'Scholastic',
    theory: 80,
    practical: 20,
    total: 100,
    color: 'bg-[#EFF3FF] text-[#3559B8]',
  },
  VOCATIONAL_ART_PE: {
    label: 'Art / Physical / Vocational Education',
    shortLabel: 'Art/PE/Voc',
    theory: 30,
    practical: 70,
    total: 100,
    color: 'bg-[#FDECEF] text-[#B72C4B]',
  },
};

export const EXAM_CATEGORY_LABELS: Record<ExamCategory, string> = {
  PWT_1: 'Periodic Written Test 1 (PWT-1)',
  PWT_2: 'Periodic Written Test 2 (PWT-2)',
  PWT_3: 'Periodic Written Test 3 (PWT-3)',
  PWT_4: 'Periodic Written Test 4 (PWT-4)',
  UT_1: 'Unit Test / Periodic Test I',
  UT_2: 'Unit Test / Periodic Test II',
  UT_3: 'Unit Test / Periodic Test III',
  UT_4: 'Unit Test / Periodic Test IV',
  HALF_YEARLY: 'Term I / Half-Yearly Examination',
  ANNUAL: 'Term II / Annual Examination',
  PRE_BOARD_1: 'Pre-Board I Examination',
  PRE_BOARD_2: 'Pre-Board II Examination',
  CONSOLIDATED_FINAL: 'Consolidated Annual Final Result',
};

export function getInitials(name: string): string {
  return name
    .replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.|Prof\.)\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function getGradeBadgeStyle(grade: string): string {
  switch (grade) {
    case 'A1':
    case 'A':
      return 'bg-[#1A120F] text-white border-[#1A120F]';
    case 'A2':
      return 'bg-[#EBF5FE] text-[#1C64B8] border-[#C8E3FC]';
    case 'B1':
    case 'B':
      return 'bg-[#F0F7FE] text-[#2871C4] border-[#D1E7FD]';
    case 'B2':
      return 'bg-[#EBF8F5] text-[#15846F] border-[#C3EBDF]';
    case 'C1':
    case 'C':
      return 'bg-[#FEF6E8] text-[#A8620B] border-[#F6DFB8]';
    case 'C2':
      return 'bg-[#FFF8EB] text-[#B07118] border-[#F6E4C2]';
    case 'D':
    case 'D1':
    case 'D2':
      return 'bg-[#FDF0E7] text-[#B2541C] border-[#F4D6C1]';
    case 'E':
    default:
      return 'bg-[#FDF0F2] text-[#C4314B] border-[#F5C6CE]';
  }
}

export function getWorkflowBadgeStyle(status: string): string {
  switch (status) {
    case 'Locked':
      return 'bg-[#1A120F] text-white';
    case 'Approved':
      return 'bg-[#EBF5FE] text-[#1C64B8] border border-[#C6E2FC]';
    case 'Submitted':
    case 'Under Review':
      return 'bg-[#1A120F]/8 text-[#1A120F] border border-[#1A120F]/15';
    case 'Marks Entry Open':
      return 'bg-[#FEF6E8] text-[#A8620B] border border-[#F6DFB8]';
    case 'Correction Requested':
      return 'bg-[#FDF0F2] text-[#C4314B] border border-[#F5C6CE]';
    case 'Scheduled':
      return 'bg-[#F2F2EF] text-[#554E49] border border-[#E4E2DD]';
    case 'Draft':
    default:
      return 'bg-[#F4F3F0] text-[#6B6460] border border-[#E6E4DF]';
  }
}

export function generateAvatarSvgDataUrl(name: string, bgColor = '#7451F8'): string {
  const initials = getInitials(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="24" fill="${bgColor}"/>
    <circle cx="76" cy="20" r="24" fill="rgba(255,255,255,0.14)"/>
    <circle cx="20" cy="82" r="20" fill="rgba(255,255,255,0.09)"/>
    <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Inter,Arial,sans-serif" font-size="34" font-weight="700" fill="#FFFFFF">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getSchoolCrestSvg(preset: 'crest-violet' | 'crest-navy' | 'crest-emerald' | 'crest-maroon' = 'crest-violet'): string {
  const palettes = {
    'crest-violet': { main: '#5B38E5', light: '#8A6BFA', gold: '#F0B94B' },
    'crest-navy': { main: '#1B365D', light: '#2D5A9E', gold: '#E5B245' },
    'crest-emerald': { main: '#136B58', light: '#2BB49A', gold: '#EFC050' },
    'crest-maroon': { main: '#7B1E32', light: '#A8324B', gold: '#EBB94E' },
  };
  const p = palettes[preset] || palettes['crest-violet'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.light}"/>
        <stop offset="100%" stop-color="${p.main}"/>
      </linearGradient>
    </defs>
    <path d="M60 8 L104 24 V58 C104 86 84 104 60 113 C36 104 16 86 16 58 V24 Z" fill="url(#g)" stroke="${p.gold}" stroke-width="4"/>
    <path d="M60 18 L94 31 V56 C94 79 78 94 60 102 C42 94 26 79 26 56 V31 Z" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
    <path d="M38 56 L60 44 L82 56 L60 68 Z" fill="#FFFFFF"/>
    <path d="M46 61 V73 C46 77 52 80 60 80 C68 80 74 77 74 73 V61 L60 69 Z" fill="${p.gold}"/>
    <circle cx="60" cy="34" r="5" fill="${p.gold}"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getRoleLabel(role: 'super_admin' | 'exam_incharge' | 'teacher'): string {
  if (role === 'super_admin') return 'Super Admin';
  if (role === 'exam_incharge') return 'Exam In-charge';
  return 'Subject Teacher';
}
