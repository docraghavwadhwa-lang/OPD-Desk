import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts';
import { Loader2, Search, MoreVertical, ShieldCheck, Check, X, Clock3, BadgeCheck } from 'lucide-react';
import { DoctorHeader } from '../types/doctor';
import { supabase } from '../utils/supabase';

interface DoctorRow {
  id: string;
  full_name: string | null;
  email: string | null;
  clinic_name: string | null;
  city: string | null;
  state: string | null;
  status: 'pending' | 'active' | 'suspended' | 'rejected';
  created_at: string;
  last_active_at: string | null;
  last_platform: string | null;
  is_admin: boolean;
  visits: number;
}
interface PendingDoctor {
  id: string;
  email: string | null;
  full_name: string | null;
  city: string | null;
  state: string | null;
  doctor_header: DoctorHeader | null;
  created_at: string;
  submitted_at: string | null;
  provider: string;
}

interface Overview {
  registered: number;
  new_signups: number;
  active_week: number;
  visits: number;
  pdfs: number;
  monthly: { month: string; signups: number; active: number }[];
  signup_methods: Record<string, number>;
  platforms: Record<string, number>;
  states: { state: string; count: number }[];
  doctors: DoctorRow[];
}

const COLORS = ['#3730a3', '#6366f1', '#a5b4fc', '#c7d2fe'];
const RANGES = [7, 30, 90, 365];

const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const ago = (s?: string | null) => {
  if (!s) return '—';
  const d = Math.floor((Date.now() - new Date(s).getTime()) / 86400000);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`;
};

const Split: React.FC<{ title: string; data: Record<string, number>; labels?: Record<string, string> }> = ({ title, data, labels }) => {
  const items = Object.entries(data).map(([k, v]) => ({ name: labels?.[k] || k[0].toUpperCase() + k.slice(1), value: v }));
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  return (
    <section className="card p-5">
      <h3 className="text-sm font-bold text-slate-900 mb-3">{title}</h3>
      <div className="flex items-center gap-5">
        <div className="w-28 h-28 shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={items} dataKey="value" innerRadius={34} outerRadius={52} stroke="none" paddingAngle={2}>
                {items.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="space-y-1.5 text-sm">
          {items.map((it, i) => (
            <li key={it.name} className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="text-slate-700 font-medium">{it.name}</span>
              <span className="text-slate-500">{Math.round((it.value / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default function Admin() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState<string | null>(null);
  const [queue, setQueue] = useState<PendingDoctor[] | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_verification_queue');
    if (!error) setQueue((data as PendingDoctor[]) || []);
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const review = async (d: PendingDoctor, approve: boolean) => {
    if (!supabase) return;
    let note: string | null = null;
    if (!approve) {
      note = window.prompt(
        `Reason for not approving ${d.doctor_header?.doctorName || d.email}? The doctor will see this.`,
        'We could not verify your licence number. Please check it and resubmit.'
      );
      if (note === null) return;
    }
    setReviewing(d.id);
    const { error } = await supabase.rpc('admin_review_doctor', { _user_id: d.id, _approve: approve, _note: note });
    setReviewing(null);
    if (error) alert(error.message);
    loadQueue();
    load();
  };

  const load = useCallback(async () => {
    if (!supabase) return;
    setError(null);
    const { data, error } = await supabase.rpc('admin_overview', { _days: days });
    if (error) setError(error.message);
    else setData(data as Overview);
  }, [days]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const setStatus = async (id: string, status: 'active' | 'suspended') => {
    if (!supabase) return;
    setMenu(null);
    const { error } = await supabase.rpc('admin_set_status', { _user_id: id, _status: status });
    if (error) alert(error.message);
    load();
    loadQueue();
  };

  const doctors = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data?.doctors || []).filter(
      (d) => !t || [d.full_name, d.email, d.clinic_name, d.city].some((x) => (x || '').toLowerCase().includes(t))
    );
  }, [data, q]);

  const monthly = (data?.monthly || []).map((m) => ({
    ...m,
    label: new Date(m.month + '-01').toLocaleDateString('en-IN', { month: 'short' }),
  }));

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 lg:py-6 max-w-[1400px] mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-brand-700" />
          <h2 className="text-xl font-bold text-slate-900 lg:hidden">Business Overview</h2>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-700 text-white">Admin</span>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-sm sm:ml-auto">
          {RANGES.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 h-8 rounded-lg text-xs font-semibold ${days === d ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {d === 365 ? '12 months' : `${d} days`}
            </button>
          ))}
        </div>
      </div>


      {/* Verification requests */}
      <section className="card overflow-hidden">
        <div className="px-5 py-4 flex items-center gap-2 border-b border-slate-100">
          <Clock3 className="w-4 h-4 text-amber-600" />
          <h3 className="text-sm font-bold text-slate-900">Verification requests</h3>
          {queue && queue.length > 0 && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">{queue.length}</span>
          )}
          <p className="ml-auto text-xs text-slate-500 hidden sm:block">Check the licence no. with the NMC / state council register before approving</p>
        </div>
        {!queue ? (
          <div className="p-6 text-sm text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
        ) : queue.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 flex items-center gap-2"><BadgeCheck className="w-4 h-4 text-emerald-600" /> No doctors waiting for verification.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {queue.map((d) => {
              const h = d.doctor_header;
              return (
                <li key={d.id} className="p-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <p className="font-bold text-slate-900">{h?.doctorName || d.full_name || 'Details not submitted yet'}</p>
                      <p className="text-sm text-slate-500">{h?.qualifications}</p>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {d.email} · {d.provider === 'google' ? 'Google' : 'Email'} sign-up · {fmtDate(d.submitted_at || d.created_at)}
                    </p>
                    {h ? (
                      <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-1.5 text-sm">
                        <div className="flex gap-2"><dt className="text-slate-500 shrink-0">Licence no.</dt><dd className="font-semibold text-brand-800 break-all">{h.registrationNumber}</dd></div>
                        <div className="flex gap-2"><dt className="text-slate-500 shrink-0">Clinic</dt><dd className="font-medium text-slate-800">{h.clinicName}</dd></div>
                        <div className="flex gap-2"><dt className="text-slate-500 shrink-0">Contact</dt><dd className="font-medium text-slate-800">{h.contactNumber}</dd></div>
                        <div className="flex gap-2 sm:col-span-2"><dt className="text-slate-500 shrink-0">Address</dt><dd className="text-slate-800">{h.clinicAddress}{d.state ? ` · ${d.state}` : ''}</dd></div>
                        <div className="flex gap-2"><dt className="text-slate-500 shrink-0">OPD</dt><dd className="text-slate-800">{h.opdTimings}</dd></div>
                      </dl>
                    ) : (
                      <p className="mt-2 text-sm text-amber-700">Signed in with Google but hasn’t filled in their details yet.</p>
                    )}
                  </div>
                  <div className="flex gap-2 lg:flex-col xl:flex-row">
                    <button
                      onClick={() => review(d, true)}
                      disabled={!h || reviewing === d.id}
                      className="btn-primary h-10 flex-1 lg:flex-none"
                    >
                      {reviewing === d.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Approve
                    </button>
                    <button
                      onClick={() => review(d, false)}
                      disabled={reviewing === d.id}
                      className="btn-outline h-10 flex-1 lg:flex-none text-red-700"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {error && <div className="card p-4 text-sm text-red-700">{error}</div>}
      {!data && !error && (
        <div className="card p-16 flex items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading business overview…
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Registered doctors', value: data.registered, focal: true },
              { label: 'Active this week', value: data.active_week },
              { label: 'New sign-ups', value: data.new_signups },
              { label: 'OPD visits', value: data.visits.toLocaleString('en-IN') },
              { label: 'PDFs generated', value: Number(data.pdfs).toLocaleString('en-IN') },
            ].map((k) => (
              <div key={k.label} className={`rounded-card p-4 ${k.focal ? 'bg-brand-700 text-white shadow-md shadow-brand-700/20' : 'card'}`}>
                <p className={`text-xs font-semibold ${k.focal ? 'text-brand-100' : 'text-slate-500'}`}>{k.label}</p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">{k.value}</p>
              </div>
            ))}
          </div>

          <section className="card p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Sign-ups vs active doctors (12 months)</h3>
            <div className="h-64 -ml-3">
              <ResponsiveContainer>
                <LineChart data={monthly}>
                  <CartesianGrid stroke="#eef2ff" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={32} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e0e7ff', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="signups" name="Sign-ups" stroke="#3730a3" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="active" name="Active doctors" stroke="#818cf8" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid lg:grid-cols-3 gap-4">
            <Split title="Sign-up method" data={data.signup_methods} labels={{ email: 'Email', google: 'Google' }} />
            <section className="card p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Doctors by state</h3>
              <ul className="space-y-2.5">
                {data.states.map((s) => (
                  <li key={s.state}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700">{s.state}</span>
                      <span className="text-slate-500">{s.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-brand-50">
                      <div className="h-2 rounded-full bg-brand-600" style={{ width: `${(s.count / (data.states[0]?.count || 1)) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <Split title="Platform" data={data.platforms} labels={{ web: 'Web', android: 'Android', ios: 'iOS' }} />
          </div>

          <section className="card overflow-hidden">
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Doctors</h3>
              <div className="relative sm:ml-auto sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input className="field pl-10 py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find doctor or clinic" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[820px]">
                <thead className="bg-slate-50/70">
                  <tr className="text-left text-xs text-slate-500">
                    {['Doctor', 'Clinic', 'City', 'Joined', 'Last active', `Visits (${days === 365 ? '12m' : days + 'd'})`, 'Status', ''].map((h) => (
                      <th key={h} className="font-semibold py-2.5 px-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {doctors.map((d) => (
                    <tr key={d.id} className="hover:bg-brand-50/30">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {d.full_name || '—'} {d.is_admin && <span className="ml-1 text-[10px] font-bold text-brand-700">ADMIN</span>}
                        </p>
                        <p className="text-xs text-slate-500">{d.email}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{d.clinic_name || '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{[d.city, d.state].filter(Boolean).join(', ') || '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{fmtDate(d.created_at)}</td>
                      <td className="py-3 px-4 text-slate-600">{ago(d.last_active_at)}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{d.visits}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            d.status === 'suspended' || d.status === 'rejected'
                              ? 'bg-red-50 text-red-700'
                              : d.status === 'pending'
                                ? 'bg-amber-50 text-amber-800'
                              : d.last_active_at && Date.now() - new Date(d.last_active_at).getTime() < 7 * 86400000
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {d.status === 'suspended'
                            ? 'Suspended'
                            : d.status === 'pending'
                              ? 'Awaiting verification'
                              : d.status === 'rejected'
                                ? 'Not approved'
                            : d.last_active_at && Date.now() - new Date(d.last_active_at).getTime() < 7 * 86400000
                              ? 'Active'
                              : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 relative">
                        {!d.is_admin && (
                          <>
                            <button onClick={() => setMenu(menu === d.id ? null : d.id)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                            {menu === d.id && (
                              <div className="absolute right-4 top-11 z-10 card p-1.5 w-40">
                                {d.status !== 'active' ? (
                                  <button onClick={() => setStatus(d.id, 'active')} className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                    {d.status === 'suspended' ? 'Reactivate' : 'Approve'}
                                  </button>
                                ) : (
                                  <button onClick={() => setStatus(d.id, 'suspended')} className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-red-700 hover:bg-red-50">
                                    Suspend
                                  </button>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {doctors.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">No doctors found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <p className="text-xs text-slate-400">Patient names, phone numbers and prescriptions are never visible here, only counts per doctor.</p>
        </>
      )}
    </div>
  );
}
