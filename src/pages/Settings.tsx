import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, LogOut, Mail, ShieldCheck, ChevronRight } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { loadDoctorHeader } from '../utils/storage';

export default function Settings() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const header = profile?.doctor_header || loadDoctorHeader();

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 lg:py-6 max-w-3xl mx-auto space-y-4">
      <h2 className="text-xl font-bold text-slate-900 lg:hidden">Settings</h2>

      <section className="card p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Account</h3>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
            {(profile?.full_name || user?.email || 'D').replace(/^dr\.?\s*/i, '').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{profile?.full_name || header.doctorName}</p>
            <p className="text-sm text-slate-500 flex items-center gap-1.5 truncate">
              <Mail className="w-3.5 h-3.5" /> {user?.email}
            </p>
          </div>
        </div>
      </section>

      <section className="card divide-y divide-slate-100 overflow-hidden">
        <button
          onClick={() => navigate('/', { state: { openClinicHeader: true } })}
          className="w-full flex items-center gap-3 p-4 text-left hover:bg-brand-50/40"
        >
          <span className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-slate-900">Clinic header</span>
            <span className="block text-xs text-slate-500 truncate">
              {header.clinicName} · {header.registrationNumber}
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
        {isAdmin && (
          <button onClick={() => navigate('/admin')} className="w-full flex items-center gap-3 p-4 text-left hover:bg-brand-50/40">
            <span className="w-10 h-10 rounded-xl bg-brand-700 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span className="flex-1">
              <span className="block font-semibold text-slate-900">Admin · Business overview</span>
              <span className="block text-xs text-slate-500">Doctors, sign-ups and usage</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        )}
        <button onClick={signOut} className="w-full flex items-center gap-3 p-4 text-left hover:bg-red-50/50">
          <span className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <LogOut className="w-5 h-5" />
          </span>
          <span className="font-semibold text-red-700">Sign out</span>
        </button>
      </section>
    </div>
  );
}
