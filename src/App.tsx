import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2, Ban } from 'lucide-react';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { AppShell } from './layout/AppShell';
import { Lockup } from './brand/Logo';
import Workspace from './pages/Workspace';
import Patients from './pages/Patients';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Admin from './pages/Admin';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import { CompleteRegistration, PendingApproval, Rejected } from './pages/Verification';
import { isHeaderComplete } from './components/DoctorDetailsFields';

const Splash = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-canvas">
    <Lockup size="lg" />
    <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
  </div>
);

const Suspended = () => {
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-canvas">
      <div className="card p-8 max-w-md text-center">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
          <Ban className="w-6 h-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">Your account is paused</h1>
        <p className="mt-1 text-sm text-slate-500">Please contact OPD Desk support at niramayacare01@gmail.com to reactivate it.</p>
        <button onClick={signOut} className="btn-outline mt-6">Sign out</button>
      </div>
    </div>
  );
};

const Gate = () => {
  const { loading, session, profile, isAdmin } = useAuth();
  if (loading) return <Splash />;
  if (!session) {
    return (
      <Routes>
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }
  if (profile?.status === 'suspended') return <Suspended />;
  // New doctors stay locked out until the admin verifies their licence and clinic details
  if (!isAdmin && profile?.status === 'rejected') return <Rejected />;
  if (!isAdmin && profile?.status === 'pending') {
    return isHeaderComplete(profile.doctor_header) ? <PendingApproval /> : <CompleteRegistration />;
  }
  return (
    <Routes>
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<AppShell />}>
        <Route index element={<Workspace />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/admin" element={isAdmin ? <Admin /> : <Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </BrowserRouter>
  );
}
