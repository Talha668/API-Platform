import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/layout/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { APIKeysPage } from './pages/APIKeysPage';
import { LogsPage } from './pages/LogsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { WebhooksPage } from './pages/WebhooksPage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminProjectsPage } from './pages/admin/AdminProjectsPage';
import { AdminLogsPage } from './pages/admin/AdminLogsPage';
import { AdminAPIsPage } from './pages/admin/AdminAPIsPage';
import { PrivateRoute } from './routes/PrivateRoute';
import { AdminRoute } from './routes/AdminRoute';

const page = (element: React.ReactNode) => (
  <PrivateRoute>
    <Layout>{element}</Layout>
  </PrivateRoute>
);

const adminPage = (element: React.ReactNode) => (
  <AdminRoute>
    <Layout>{element}</Layout>
  </AdminRoute>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <ThemeProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/" element={<Navigate to="/dashboard" />} />
              <Route path="/dashboard" element={page(<DashboardPage />)} />
              <Route path="/projects" element={page(<ProjectsPage />)} />
              <Route path="/projects/:id" element={page(<ProjectDetailPage />)} />
              <Route path="/projects/:id/keys" element={page(<APIKeysPage />)} />
              <Route path="/projects/:id/logs" element={page(<LogsPage />)} />
              <Route path="/projects/:id/analytics" element={page(<AnalyticsPage />)} />
              <Route path="/projects/:id/webhooks" element={page(<WebhooksPage />)} />
              <Route path="/settings" element={page(<SettingsPage />)} />

              {/* Admin-only routes */}
              <Route path="/admin" element={adminPage(<AdminDashboardPage />)} />
              <Route path="/admin/users" element={adminPage(<AdminUsersPage />)} />
              <Route path="/admin/projects" element={adminPage(<AdminProjectsPage />)} />
              <Route path="/admin/logs" element={adminPage(<AdminLogsPage />)} />
              <Route path="/admin/apis" element={adminPage(<AdminAPIsPage />)} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/dashboard" />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </Router>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
