import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { LoginPage, ChangePasswordPage } from './pages/AuthPages';
import { DashboardPage, ProblemsListPage, TopicsListPage, RoadmapPage } from './pages/StudentPages';
import { ProblemSolvePage, SubmissionsPage, ContestsListPage, ContestDetailPage } from './pages/SolveAndContestPages';
import { AdminPortalPage } from './pages/AdminPages';

function RequireAuthGuard({ children, adminOnly = false, fullWidth = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300 text-sm">
        Đang khởi tạo phiên làm việc THPT Phong Điền OJ...
      </div>
    );
  }

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password?first=1" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <Layout fullWidth={fullWidth}>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/change-password"
            element={
              <RequireAuthGuard>
                <ChangePasswordPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/"
            element={
              <RequireAuthGuard>
                <DashboardPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/roadmap"
            element={
              <RequireAuthGuard>
                <RoadmapPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/problems"
            element={
              <RequireAuthGuard>
                <ProblemsListPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/problems/:slug"
            element={
              <RequireAuthGuard fullWidth>
                <ProblemSolvePage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/topics"
            element={
              <RequireAuthGuard>
                <TopicsListPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/topics/:slug"
            element={
              <RequireAuthGuard>
                <TopicsListPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/contests"
            element={
              <RequireAuthGuard>
                <ContestsListPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/contests/:slug"
            element={
              <RequireAuthGuard>
                <ContestDetailPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/submissions"
            element={
              <RequireAuthGuard>
                <SubmissionsPage />
              </RequireAuthGuard>
            }
          />
          <Route
            path="/admin/*"
            element={
              <RequireAuthGuard adminOnly>
                <AdminPortalPage />
              </RequireAuthGuard>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
