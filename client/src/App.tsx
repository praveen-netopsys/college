import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { useAuthStore } from './store/authStore';
import { LoginPage } from './features/auth/LoginPage';
import { AdminDashboardPage } from './features/admin-dashboard/AdminDashboardPage';
import { RoleDashboardPage } from './features/faculty-dashboard/RoleDashboardPage';
import { StudentsPage } from './features/students/StudentsPage';
import { FacultyPage } from './features/faculty/FacultyPage';
import { AcademicsPage } from './features/academics/AcademicsPage';
import { FeesPage } from './features/fees/FeesPage';
import { AttendancePage } from './features/attendance/AttendancePage';
import { ExamsPage } from './features/exams/ExamsPage';
import { CommunicationsPage } from './features/communications/CommunicationsPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { UsersPage } from './features/users/UsersPage';
import { OmrScannerPage } from './features/omr/OmrScannerPage';
import { MyProfilePage } from './features/profile/MyProfilePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function DashboardHome() {
  const role = useAuthStore((s) => s.user?.role);
  if (role === 'FACULTY' || role === 'STUDENT') {
    return <RoleDashboardPage />;
  }
  return <AdminDashboardPage />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<DashboardHome />} />

              <Route
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'FINANCE_OFFICER', 'FACULTY']} />
                }
              >
                <Route path="/students" element={<StudentsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']} />}>
                <Route path="/faculty" element={<FacultyPage />} />
                <Route path="/omr" element={<OmrScannerPage />} />
              </Route>

              <Route path="/academics" element={<AcademicsPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/exams" element={<ExamsPage />} />
              <Route path="/communications" element={<CommunicationsPage />} />
              <Route path="/profile" element={<MyProfilePage />} />

              <Route
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'FINANCE_OFFICER', 'STUDENT']} />
                }
              >
                <Route path="/fees" element={<FeesPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="/users" element={<UsersPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
