import React, { useMemo, useState } from 'react';
import {
  Home,
  ClipboardList,
  BarChart2,
  Users,
  Settings,
  Plus,
  Search,
  SlidersHorizontal,
  Filter,
  LogOut,
  FileBadge2,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  BookOpen,
  CalendarRange,
  Zap,
  GraduationCap,
  Layers,
  Menu,
  X,
  ArrowRight,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
  CalendarDays,
  UserCircle2,
  Palette,
} from 'lucide-react';
import { useEMS } from '../../context/EMSContext';
import type { NavRoute } from '../../types/ems';
import { generateAvatarSvgDataUrl, getRoleLabel } from '../../utils/helpers';
import { ToastStack } from '../ui/Common';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    currentUser,
    currentRole,
    activeSession,
    activeRoute,
    setActiveRoute,
    globalSearchOpen,
    setGlobalSearchOpen,
    switchUser,
    switchSession,
    resetDemoData,
    toasts,
    dismissToast,
    setReportCardFocus,
    notify,
  } = useEMS();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPopover, setFilterPopover] = useState(false);

  const primaryNav: { id: NavRoute; label: string; icon: React.ReactNode }[] = useMemo(() => {
    if (currentRole === 'teacher') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: <Home className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
        { id: 'marks', label: 'Marks Entry', icon: <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
        { id: 'coscholastic', label: 'Co-Scholastic', icon: <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
        { id: 'report-cards', label: 'Report Cards', icon: <FileBadge2 className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      ];
    }
    return [
      { id: 'dashboard', label: 'Dashboard', icon: <Home className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'exams', label: 'Examinations', icon: <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'timetable', label: 'Timetable', icon: <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'marks', label: 'Marks Entry', icon: <BarChart2 className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'students', label: 'Students', icon: <Users className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'approvals', label: 'Approvals', icon: <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'report-cards', label: 'Report Cards', icon: <FileBadge2 className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'reports', label: 'Sheets & PDF', icon: <FileSpreadsheet className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'templates', label: 'Templates', icon: <Palette className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'academic', label: 'Classes', icon: <CalendarRange className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'subjects', label: 'Subjects', icon: <BookOpen className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'student-portal', label: 'Student Portal', icon: <UserCircle2 className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
      { id: 'school-profile', label: 'Settings', icon: <Settings className="h-[18px] w-[18px]" strokeWidth={1.7} /> },
    ];
  }, [currentRole]);

  const staffList = useMemo(() => state.users.slice(0, 3), [state.users]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.students
      .filter((s) => s.sessionId === activeSession.id)
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          s.admissionNo.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, state.students, activeSession.id]);

  const handleNav = (id: NavRoute) => {
    setActiveRoute(id);
    setMobileOpen(false);
  };

  const renderSidebar = (isMobile = false) => {
    const mini = collapsed && !isMobile;
    return (
      <div className={`no-scrollbar flex h-full flex-col justify-between overflow-y-auto bg-[#1A120F] py-6 text-white ${mini ? 'px-2.5' : 'px-5'}`}>
        <div>
          {/* Brand Wordmark + Minimize/Maximize Toggle */}
          <div className={`mb-7 flex items-center ${mini ? 'flex-col gap-3' : 'justify-between'}`}>
            <button
              onClick={() => handleNav('dashboard')}
              title="EduPulse Dashboard"
              className="text-left font-semibold tracking-[-0.03em] text-white"
            >
              {mini ? (
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[18px] font-bold text-[#6DB6F4]">
                  E
                </span>
              ) : (
                <span className="text-[24px]">EduPulse</span>
              )}
            </button>
            {!isMobile && (
              <button
                onClick={() => setCollapsed((v) => !v)}
                title={mini ? 'Maximize sidebar' : 'Minimize sidebar'}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/10 hover:text-white"
              >
                {mini ? <PanelLeftOpen className="h-4.5 w-4.5" /> : <PanelLeftClose className="h-4.5 w-4.5" />}
              </button>
            )}
            {isMobile && (
              <button onClick={() => setMobileOpen(false)} className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Clean Primary Navigation */}
          <nav className="space-y-1">
            {primaryNav.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  title={mini ? item.label : undefined}
                  className={`flex w-full items-center rounded-xl py-2 text-[13.5px] transition ${
                    mini ? 'justify-center px-0' : 'gap-3 px-2.5'
                  } ${
                    active
                      ? 'bg-white/10 font-medium text-white'
                      : 'font-normal text-white/65 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className={active ? 'text-[#6DB6F4]' : 'text-white/55'}>{item.icon}</span>
                  {!mini && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Members Section — click to live-switch RBAC role! */}
          <div className="mt-7">
            {!mini && (
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="text-[11.5px] font-medium text-white/40">Staff Members</span>
                {currentRole === 'super_admin' && (
                  <button
                    onClick={() => handleNav('users')}
                    className="rounded-full p-0.5 text-white/50 transition hover:bg-white/10 hover:text-white"
                    title="Manage Staff & Roles"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
            <div className="space-y-2.5">
              {staffList.map((u) => {
                const active = u.id === currentUser.id;
                return (
                  <button
                    key={u.id}
                    onClick={() => switchUser(u.id)}
                    title={`Switch to ${u.name} (${getRoleLabel(u.role)})`}
                    className={`flex w-full items-center rounded-xl py-1 text-left transition ${
                      mini ? 'justify-center px-0' : 'gap-2.5 px-1.5'
                    } ${active ? 'bg-white/10' : 'hover:bg-white/5'}`}
                  >
                    <img
                      src={generateAvatarSvgDataUrl(u.name, active ? '#6DB6F4' : u.avatarColor)}
                      alt={u.name}
                      className={`h-8 w-8 shrink-0 rounded-full ${active ? 'ring-2 ring-[#6DB6F4]' : ''}`}
                    />
                    {!mini && (
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-white/95">{u.name.replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s*/, '')}</p>
                        <p className="truncate text-[10.5px] text-white/40">{getRoleLabel(u.role)}</p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Class Groups / Streams */}
          {!mini && (
            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="text-[11.5px] font-medium text-white/40">Class Groups</span>
                <button
                  onClick={() => handleNav('exams')}
                  className="rounded-full p-0.5 text-white/50 transition hover:bg-white/10 hover:text-white"
                  title="Open Examinations"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-2">
                {[
                  { label: 'Classes VI–VIII', icon: <Layers className="h-3.5 w-3.5" />, route: 'exams' as NavRoute },
                  { label: 'Classes IX–X', icon: <Zap className="h-3.5 w-3.5" />, route: 'report-cards' as NavRoute },
                  { label: 'Classes XI–XII', icon: <GraduationCap className="h-3.5 w-3.5" />, route: 'reports' as NavRoute },
                ].map((grp) => (
                  <button
                    key={grp.label}
                    onClick={() => handleNav(grp.route)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1 text-left text-[12.5px] font-medium text-white/75 transition hover:bg-white/5 hover:text-white"
                  >
                    <span className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/70">
                      {grp.icon}
                    </span>
                    <span className="truncate">{grp.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom User Profile & Reset */}
        <div className={`mt-7 flex items-center border-t border-white/10 pt-4 ${mini ? 'flex-col gap-2.5' : 'justify-between gap-2'}`}>
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={generateAvatarSvgDataUrl(currentUser.name, '#6DB6F4')}
              alt={currentUser.name}
              title={mini ? `${currentUser.name} (${getRoleLabel(currentRole)})` : undefined}
              className="h-8 w-8 shrink-0 rounded-full"
            />
            {!mini && (
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-medium text-white">{currentUser.name.replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s*/, '')}</p>
                <p className="truncate text-[10.5px] text-white/40">{getRoleLabel(currentRole)}</p>
              </div>
            )}
          </div>
          <button
            onClick={() => {
              resetDemoData();
              notify('Demo data reset to original SOW seed.');
            }}
            title="Reset Demo Mock Data"
            className="rounded-lg p-1.5 text-white/45 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#1A120F] print-sheet">
      {/* Desktop Fixed Espresso Sidebar — Toggleable Minimize/Maximize */}
      <aside className={`no-print hidden h-screen shrink-0 overflow-hidden transition-all duration-200 lg:block ${collapsed ? 'w-[76px]' : 'w-[238px]'}`}>
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-[258px] bg-[#1A120F] shadow-2xl">{renderSidebar(true)}</aside>
        </div>
      )}

      {/* Locked Espresso Frame — bottom-right corner 0 radius, ONLY inner <main> scrolls! */}
      <div className="flex h-screen min-w-0 flex-1 overflow-hidden lg:py-3 lg:pr-3 print-sheet">
        <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[#F5F4F2] lg:rounded-tl-[26px] lg:rounded-tr-[26px] lg:rounded-bl-[26px] lg:rounded-br-none print-sheet">
          {/* Pinned Pill Top Bar Inside Rounded Frame */}
          <header className="no-print z-30 flex shrink-0 items-center gap-3 bg-[#F5F4F2] px-5 py-4 sm:px-8 lg:rounded-t-[26px]">
          <button
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1A120F] shadow-xs lg:hidden"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>

          {/* Wide Pill Search Input */}
          <button
            onClick={() => setGlobalSearchOpen(true)}
            className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full bg-white px-4.5 text-left text-[13.5px] text-[#7D7570] shadow-[0_1px_2px_rgba(26,18,15,0.03)] transition hover:ring-2 hover:ring-[#6DB6F4]/35"
          >
            <Search className="h-4.5 w-4.5 shrink-0 text-[#1A120F]" strokeWidth={1.8} />
            <span className="truncate">Search students, roll numbers, admission no, exams...</span>
          </button>

          {/* Session / Filter circular icon button */}
          <div className="relative">
            <button
              onClick={() => setFilterPopover((v) => !v)}
              title={`Session ${activeSession.name}`}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1A120F] shadow-[0_1px_2px_rgba(26,18,15,0.03)] transition hover:bg-[#EBF5FE]"
            >
              <SlidersHorizontal className="h-4.5 w-4.5" strokeWidth={1.7} />
            </button>
            {filterPopover && <div className="fixed inset-0 z-30" onClick={() => setFilterPopover(false)} />}
            {filterPopover && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-60 rounded-2xl border border-[#E9E7E3] bg-white p-3 shadow-xl">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#7D7570]">Academic Session</p>
                <div className="space-y-1">
                  {state.sessions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        switchSession(s.id);
                        setFilterPopover(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                        s.id === activeSession.id ? 'bg-[#1A120F] text-white' : 'hover:bg-[#F5F4F2]'
                      }`}
                    >
                      <span>AY {s.name}</span>
                      <span className="text-[11px] opacity-70">{s.isActive ? 'Active' : 'Archive'}</span>
                    </button>
                  ))}
                </div>
                <p className="mb-2 mt-3 border-t border-[#EFECE8] pt-3 text-[11px] font-semibold uppercase tracking-wider text-[#7D7570]">
                  Switch Role
                </p>
                <div className="max-h-52 space-y-1 overflow-y-auto">
                  {state.users.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => {
                        switchUser(u.id);
                        setFilterPopover(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-[12px] font-medium transition ${
                        u.id === currentUser.id ? 'bg-[#EBF5FE] text-[#1A120F]' : 'hover:bg-[#F5F4F2]'
                      }`}
                    >
                      <span className="truncate">{u.name.replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s*/, '')}</span>
                      <span className="text-[10.5px] text-[#6B6460]">{getRoleLabel(u.role)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => handleNav('coscholastic')}
            title="Co-Scholastic Assessment"
            className="hidden h-11 w-11 items-center justify-center rounded-full bg-white text-[#1A120F] shadow-[0_1px_2px_rgba(26,18,15,0.03)] transition hover:bg-[#EBF5FE] sm:flex"
          >
            <Filter className="h-4.5 w-4.5" strokeWidth={1.7} />
          </button>

          {/* Primary Solid Espresso Pill CTA */}
          <button
            onClick={() => handleNav(currentRole === 'teacher' ? 'marks' : 'students')}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#1A120F] px-5 text-[13px] font-medium text-white transition hover:bg-[#312520]"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{currentRole === 'teacher' ? 'Enter marks' : 'Add new student'}</span>
          </button>
        </header>

          {/* ONLY This Inner Container Scrolls */}
          <main className="flex-1 overflow-y-auto px-5 pb-8 pt-1 sm:px-8 print-sheet">{children}</main>
        </div>
      </div>

      {/* Global Search Modal */}
      {globalSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#1A120F]/50 p-4 pt-20 backdrop-blur-[2px] no-print"
          onClick={() => setGlobalSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-[22px] border border-[#E9E7E3] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#EFECE8] px-5 py-4">
              <Search className="h-4.5 w-4.5 text-[#2E86E5]" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Name, Roll Number or Admission No..."
                className="flex-1 text-[14px] text-[#1A120F] outline-none placeholder:text-[#9A938D]"
              />
              <button
                onClick={() => setGlobalSearchOpen(false)}
                className="rounded-full bg-[#F3F2EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B6460]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-[55vh] space-y-1 overflow-y-auto p-3">
              {searchResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6B6460]">No matching students in Session {activeSession.name}</p>
              ) : (
                searchResults.map((stu) => (
                  <button
                    key={stu.id}
                    onClick={() => {
                      setReportCardFocus({ studentId: stu.id, classSectionId: stu.classSectionId });
                      setActiveRoute('report-cards');
                      setGlobalSearchOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition hover:bg-[#EBF5FE]"
                  >
                    <div className="flex items-center gap-3">
                      <img src={stu.photoDataUrl} alt={stu.name} className="h-9 w-9 rounded-full" />
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#1A120F]">{stu.name}</p>
                        <p className="text-[11.5px] text-[#6B6460]">
                          Class {stu.classLevel}-{stu.section} · Roll {stu.rollNo} · {stu.admissionNo}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1A120F] px-3 py-1 text-[11px] font-semibold text-white">
                      Report <ArrowRight className="h-3 w-3" />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
