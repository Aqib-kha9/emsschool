import React from 'react';
import { EMSProvider, useEMS } from './context/EMSContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './components/pages/DashboardPage';
import { ExaminationsPage } from './components/pages/ExaminationsPage';
import { TimetablePage } from './components/pages/TimetablePage';
import { MarksEntryPage } from './components/pages/MarksEntryPage';
import { CoScholasticPage } from './components/pages/CoScholasticPage';
import { StudentsPage } from './components/pages/StudentsPage';
import { AcademicClassesPage } from './components/pages/AcademicClassesPage';
import { SubjectsGradingPage } from './components/pages/SubjectsGradingPage';
import { ResultApprovalPage } from './components/pages/ResultApprovalPage';
import { ReportCardsPage } from './components/pages/ReportCardsPage';
import { ReportsSheetsPage } from './components/pages/ReportsSheetsPage';
import { TemplatesLibraryPage } from './components/pages/TemplatesLibraryPage';
import { StudentPortalPage } from './components/pages/StudentPortalPage';
import { UsersRolesPage } from './components/pages/UsersRolesPage';
import { SchoolProfilePage } from './components/pages/SchoolProfilePage';

const ActiveView: React.FC = () => {
  const { activeRoute } = useEMS();
  switch (activeRoute) {
    case 'dashboard':
      return <DashboardPage />;
    case 'exams':
      return <ExaminationsPage />;
    case 'timetable':
      return <TimetablePage />;
    case 'marks':
      return <MarksEntryPage />;
    case 'coscholastic':
      return <CoScholasticPage />;
    case 'students':
      return <StudentsPage />;
    case 'academic':
      return <AcademicClassesPage />;
    case 'subjects':
      return <SubjectsGradingPage />;
    case 'approvals':
      return <ResultApprovalPage />;
    case 'report-cards':
      return <ReportCardsPage />;
    case 'reports':
      return <ReportsSheetsPage />;
    case 'templates':
      return <TemplatesLibraryPage />;
    case 'student-portal':
      return <StudentPortalPage />;
    case 'users':
      return <UsersRolesPage />;
    case 'school-profile':
      return <SchoolProfilePage />;
    default:
      return <DashboardPage />;
  }
};

export function App() {
  return (
    <EMSProvider>
      <AppShell>
        <ActiveView />
      </AppShell>
    </EMSProvider>
  );
}

export default App;
