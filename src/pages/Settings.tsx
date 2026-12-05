import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, LogOut, Mail, ShieldCheck, ChevronRight, Languages, BadgeCheck, Check } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { loadDoctorHeader, persistDoctorHeader } from '../utils/storage';
import { DoctorHeader } from '../types/doctor';
import {
  REGIONAL_LANGUAGES,
  ENGLISH_ONLY,
  DEFAULT_REGIONAL_LANGUAGE,
  applyRegionalFont,
  loadAllRegionalFonts,
  regionalText,
} from '../data/regionalLanguages';
import { BILINGUAL_ADVICE_PRESETS } from '../data/bilingualAdvice';

export default function Settings() {
  const { user, profile, isAdmin, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [header, setHeader] = useState<DoctorHeader>(() => loadDoctorHeader());
  const [saved, setSaved] = useState(false);
  const lang = header.regionalLanguage || DEFAULT_REGIONAL_LANGUAGE;
  const sample = BILINGUAL_ADVICE_PRESETS.find((p) => p.id === 'take_after_food')!;

  useEffect(() => {
    applyRegionalFont(lang);
  }, [lang]);
  useEffect(() => loadAllRegionalFonts(), []);

  const update = async (patch: Partial<DoctorHeader>) => {
    const next = { ...header, ...patch };
    setHeader(next);
    await persistDoctorHeader(next, user?.id);
    refreshProfile();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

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

      <section className="card p-5">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <Languages className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-slate-900">OPD card language</h3>
            <p className="text-xs text-slate-500">Advice, warning signs, medicine timings and lab instructions print in English with this language below.</p>
          </div>
          {saved && (
            <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 shrink-0">
              <Check className="w-3.5 h-3.5" /> Saved
            </span>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {[{ code: ENGLISH_ONLY, name: 'English only', native: 'English', font: 'Plus Jakarta Sans' }, ...REGIONAL_LANGUAGES].map((l) => {
            const active = lang === l.code;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => update({ regionalLanguage: l.code })}
                className={`text-left rounded-xl border px-3 py-2.5 transition-colors ${
                  active ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span className={`block text-sm font-semibold ${active ? 'text-brand-800' : 'text-slate-900'}`} style={{ fontFamily: `'${l.font}', sans-serif` }} dir="auto">
                  {l.native}
                </span>
                <span className="block text-[11px] text-slate-500">{l.name}</span>
              </button>
            );
          })}
        </div>
        {lang !== ENGLISH_ONLY && (
          <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Preview on the OPD card</p>
            <p className="text-slate-800">{sample.english}</p>
            <p className="text-brand-800 font-regional mt-0.5" dir="auto">{regionalText(lang, sample.id, sample.hindi)}</p>
          </div>
        )}
      </section>

      <section className="card p-5">
        <button
          type="button"
          role="switch"
          aria-checked={header.showRegistrationOnPdf !== false}
          onClick={() => update({ showRegistrationOnPdf: header.showRegistrationOnPdf === false })}
          className="w-full flex items-center gap-3 text-left"
        >
          <span className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <BadgeCheck className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-bold text-slate-900">Show licence no. on PDFs</span>
            <span className="block text-xs text-slate-500 truncate">Reg. No: {header.registrationNumber || '—'}</span>
          </span>
          <span className={`relative w-11 h-6 shrink-0 rounded-full transition-colors ${header.showRegistrationOnPdf !== false ? 'bg-brand-700' : 'bg-slate-300'}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${header.showRegistrationOnPdf !== false ? 'translate-x-5' : ''}`} />
          </span>
        </button>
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
