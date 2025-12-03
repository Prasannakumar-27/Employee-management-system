import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Attendance from './pages/Attendance';
import Leaves from './pages/Leaves';
import Departments from './pages/Departments';

const PrivateRoute = ({ children }: { children?: React.ReactNode }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="h-screen w-full flex items-center justify-center">Loading...</div>;
  return user ? <>{children}</> : <Navigate to="/login" />;
};

const RoleRoute = ({ children, allowed }: { children?: React.ReactNode, allowed: string[] }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (!allowed.includes(user.role)) return <Navigate to="/attendance" />;
  return <>{children}</>;
};

const AppRoutes = () => {
  const { user } = useAuth();
  const defaultRoute = user?.role === 'ADMIN' || user?.role === 'HR' ? '/dashboard' : '/attendance';

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route path="/" element={<Navigate to={defaultRoute} replace />} />

        {/* Protected Dashboard */}
        <Route path="/dashboard" element={
          <RoleRoute allowed={['ADMIN', 'HR']}>
            <Dashboard />
          </RoleRoute>
        } />

        {/* Features */}
        <Route path="/employees" element={<RoleRoute allowed={['ADMIN', 'HR']}><Employees /></RoleRoute>} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/leaves" element={<Leaves />} />
        <Route path="/leaves/manage" element={<RoleRoute allowed={['ADMIN', 'HR']}><Leaves /></RoleRoute>} />
        <Route path="/departments" element={<RoleRoute allowed={['ADMIN', 'HR']}><Departments /></RoleRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AuthProvider>
  );
};

export default App;