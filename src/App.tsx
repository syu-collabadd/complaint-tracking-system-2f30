import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth, useIsConfigured } from './lib/auth';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ComplaintsListPage from './pages/ComplaintsListPage';
import NewComplaintPage from './pages/NewComplaintPage';
import ComplaintDetailPage from './pages/ComplaintDetailPage';
import AdminPage from './pages/AdminPage';
import SetupGuide from './pages/SetupGuide';
import { ReactNode } from 'react';

function PrivateRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="p-10 text-center text-slate-500">Loading…</div>;
  if (!session) return <Navigate to="/login" state={{ from: loc }} replace />;
  return <>{children}</>;
}

export default function App() {
  const { configured } = useIsConfigured();
  const { session, loading } = useAuth();

  if (!configured) {
    return (
      <Routes>
        <Route path="*" element={<SetupGuide />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/signup" element={session ? <Navigate to="/" replace /> : <SignupPage />} />
      <Route path="/" element={<PrivateRoute><ComplaintsListPage /></PrivateRoute>} />
      <Route path="/new" element={<PrivateRoute><NewComplaintPage /></PrivateRoute>} />
      <Route path="/complaints/:id" element={<PrivateRoute><ComplaintDetailPage /></PrivateRoute>} />
      <Route path="/admin" element={<PrivateRoute><AdminPage /></PrivateRoute>} />
      <Route path="*" element={<Navigate to={loading ? '/login' : '/'} replace />} />
    </Routes>
  );
}
