import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState } from 'react';
import { AuthProvider } from './store/AuthContext.jsx';
import { ToastProvider } from './store/ToastContext.jsx';
import { AppLayout } from './layouts/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorFallback, useErrorHandler } from './components/ErrorBoundary';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { NewEvent } from './pages/NewEvent';
import { ERCForm } from './pages/ERCForm';
import { Support } from './pages/Support';
import { EventFeedback } from './pages/EventFeedback';
import { MyRequests } from './pages/MyRequests';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminRequests } from './pages/AdminRequests';
import { AdminSupport } from './pages/AdminSupport';
import { AdminReports } from './pages/AdminReports';
import { AdminSettings } from './pages/AdminSettings';

function App() {
  const { error, reset } = useErrorHandler();

  if (error) {
    return <ErrorFallback error={error} reset={reset} />;
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            {/* Protected routes - require authentication */}
            <Route 
              path="/" 
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/team" replace />} />
              
              {/* Team Routes */}
              <Route path="team">
                <Route index element={<Dashboard />} />
                <Route path="new-event" element={<NewEvent />} />
                <Route path="erc" element={<ERCForm />} />
                <Route path="requests" element={<MyRequests />} />
                <Route path="support" element={<Support />} />
                <Route path="feedback" element={<EventFeedback />} />
              </Route>

              {/* Admin Routes */}
              <Route path="admin">
                <Route index element={<AdminDashboard />} />
                <Route path="requests" element={
                  <ProtectedRoute requireAdminId={true}>
                    <AdminRequests />
                  </ProtectedRoute>
                } />
                <Route path="support" element={<AdminSupport />} />
                <Route path="reports" element={<AdminReports />} />
                <Route path="settings" element={
                  <ProtectedRoute requireAdminId={true}>
                    <AdminSettings />
                  </ProtectedRoute>
                } />
              </Route>
            </Route>
            
            {/* Catch-all: redirect unknown routes to login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
