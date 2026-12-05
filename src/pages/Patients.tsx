import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Phone, ChevronRight, UserRound } from 'lucide-react';
import { getStoredPatients } from '../utils/storage';
import { PatientRecord } from '../types/patient';

export default function Patients() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const all = useMemo(() => getStoredPatients(), []);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return all;
    return all.filter(
      (p) =>
        p.fullName?.toLowerCase().includes(t) ||
        (p.phoneNumber || '').replace(/\D/g, '').includes(t.replace(/\D/g, '') || '§') ||
        (p.uhid || '').toLowerCase().includes(t)
    );
  }, [q, all]);

  const open = (p: PatientRecord) => navigate('/', { state: { patient: p } });

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 lg:py-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 lg:hidden">Patients</h2>
          <p className="text-sm text-slate-500">{all.length} patients saved on this device</p>
        </div>
        <div className="relative sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input className="field pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or UHID" />
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <UserRound className="w-6 h-6" />
          </div>
          <p className="mt-3 font-semibold text-slate-900">{all.length ? 'No patients match your search' : 'No patients yet'}</p>
          <p className="text-sm text-slate-500 mt-1">Patients appear here once you generate a PDF for their visit.</p>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden">
          {list.map((p) => (
            <button key={p.id} onClick={() => open(p)} className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-brand-50/40">
              <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold shrink-0">
                {(p.fullName || '?').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900 truncate">{p.fullName}</p>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span>{p.uhid}</span>
                  <span>
                    {p.age} {p.sex ? `· ${p.sex}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {p.phoneNumber}
                  </span>
                </p>
              </div>
              <div className="hidden sm:block text-right text-xs text-slate-500">
                <p>Last visit</p>
                <p className="font-semibold text-slate-700">{p.lastVisitDate}</p>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">{p.visitCount || 1}×</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
