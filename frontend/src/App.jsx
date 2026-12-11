import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';

import StudentDashboardPage from './pages/StudentDashboardPage';
import StudentCoursesPage from './pages/StudentCoursesPage';
import StudentScanPage from './pages/StudentScanPage';
import StudentAttendancePage from './pages/StudentAttendancePage';

import TeacherDashboardPage from './pages/TeacherDashboardPage';
import TeacherCoursesPage from './pages/TeacherCoursesPage';
import TeacherSessionsPage from './pages/TeacherSessionsPage';
import TeacherQRCodePage from './pages/TeacherQRCodePage';
import TeacherAttendanceStatsPage from './pages/TeacherAttendanceStatsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Pages publiques */}
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Profil (étudiant ou enseignant) */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['student', 'teacher']}>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Espace Étudiant */}
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/courses"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentCoursesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/scan"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentScanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/attendance"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentAttendancePage />
                  </ProtectedRoute>
                }
              />

              {/* Espace Enseignant */}
              <Route
                path="/teacher/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <TeacherDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/courses"
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <TeacherCoursesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/sessions"
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <TeacherSessionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/qrcode"
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <TeacherQRCodePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/statistics"
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <TeacherAttendanceStatsPage />
                  </ProtectedRoute>
                }
              />

              {/* Redirection par défaut */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}