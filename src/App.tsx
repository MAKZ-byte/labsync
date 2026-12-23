import { Layout } from './components/Layout';
import { LabSyncProvider, useLabSync } from './context/LabSyncContext';
import { AttendancePage } from './pages/AttendancePage';
import { DashboardPage } from './pages/DashboardPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { LoginPage } from './pages/LoginPage';
import { ReportsPage } from './pages/ReportsPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { TimetablePage } from './pages/TimetablePage';
import { UsersPage } from './pages/UsersPage';

function LabSyncRouter() {
  const { currentUser, activePage } = useLabSync();

  if (!currentUser) {
    return <LoginPage />;
  }

  return (
    <Layout>
      {activePage === 'dashboard' && <DashboardPage />}
      {activePage === 'timetable' && <TimetablePage />}
      {activePage === 'reservations' && <ReservationsPage />}
      {activePage === 'attendance' && <AttendancePage />}
      {activePage === 'equipment' && <EquipmentPage />}
      {activePage === 'reports' && <ReportsPage />}
      {activePage === 'users' && <UsersPage />}
    </Layout>
  );
}

export default function App() {
  return (
    <LabSyncProvider>
      <LabSyncRouter />
    </LabSyncProvider>
  );
}
