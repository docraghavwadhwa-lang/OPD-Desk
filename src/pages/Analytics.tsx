import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';
import { Loader2, TrendingUp, BarChart3 } from 'lucide-react';
import { fetchVisits, VisitRow, VISITS_CHANGED_EVENT } from '../utils/visits';
import { getStoredPatients } from '../utils/storage';
import { todayISO } from '../utils/platform';

const RANGES = [
  { key: 'today', label: 'Today', days: 0 },
  { key: '7d', label: '7 days', days: 6 },
  { key: '30d', label: '30 days', days: 29 },
  { key: '12m', label: '12 months', days: 364 },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

const INDIGO = ['#3730a3', '#6366f1', '#a5b4fc', '#c7d2fe'];

const isoDaysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().split('T')[0];
};

const topN = (arrs: string[][], n = 5) => {
  const m = new Map<string, number>();
  arrs.flat().forEach((x) => {
    const k = x.trim();
    if (k) m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, count }));
};

const Card: React.FC<{ title: string; className?: string; children: React.ReactNode }> = ({ title, className, children }) => (
  <section className={`card p-4 sm:p-5 ${className || ''}`}>
    <h3 className="text-sm font-bold text-slate-900 mb-3">{title}</h3>
    {children}
  </section>
);

const Ranked: React.FC<{ items: { name: string; count: number }[]; empty: string }> = ({ items, empty }) => {
  if (!items.length) return <p className="text-sm text-slate-400 py-6 text-center">{empty}</p>;
  const max = Math.max(...items.map((i) => i.count));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.name}>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700 truncate pr-2">{i.name}</span>
            <span className="text-slate-500">{i.count}</span>
          </div>
          <div className="h-2 rounded-full bg-brand-50">
            <div className="h-2 rounded-full bg-brand-600" style={{ width: `${(i.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};

export default function Analytics() {
  const [range, setRange] = useState<RangeKey>('30d');
  const [rows, setRows] = useState<VisitRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const days = RANGES.find((r) => r.key === range)!.days;

  useEffect(() => {
    let alive = true;
    const load = () => {
      setError(null);
      fetchVisits(isoDaysAgo(days))
        .then((r) => alive && setRows(r))
        .catch((e) => alive && setError(e.message || 'Could not load analytics'));
    };
    setRows(null);
    load();
    window.addEventListener(VISITS_CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(VISITS_CHANGED_EVENT, load);
    };
  }, [days]);

  const stats = useMemo(() => {
    const r = rows || [];
    const total = r.length;
    const newCount = r.filter((v) => v.visit_type === 'New').length;
    const follow = total - newCount;
    const spanDays = days + 1;
    const avg = total / spanDays;

    // series
    const monthly = range === '12m';
    const buckets = new Map<string, { label: string; New: number; 'Follow-up': number }>();
    if (monthly) {
      for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        buckets.set(key, { label: d.toLocaleDateString('en-IN', { month: 'short' }), New: 0, 'Follow-up': 0 });
      }
    } else {
      for (let i = days; i >= 0; i--) {
        const key = isoDaysAgo(i);
        const d = new Date(key);
        buckets.set(key, { label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), New: 0, 'Follow-up': 0 });
      }
    }
    r.forEach((v) => {
      const key = monthly ? v.visit_date.slice(0, 7) : v.visit_date;
      const b = buckets.get(key);
      if (b) b[v.visit_type === 'New' ? 'New' : 'Follow-up'] += 1;
    });

    const sex = ['Female', 'Male', 'Other']
      .map((s) => ({ name: s, value: r.filter((v) => v.sex === s).length }))
      .filter((s) => s.value > 0);

    const ageGroups = [
      { name: '0–12', min: 0, max: 12 },
      { name: '13–25', min: 13, max: 25 },
      { name: '26–40', min: 26, max: 40 },
      { name: '41–60', min: 41, max: 60 },
      { name: '60+', min: 61, max: 200 },
    ].map((g) => ({ name: g.name, count: r.filter((v) => v.age_years != null && v.age_years >= g.min && v.age_years <= g.max).length }));

    const names = new Map(getStoredPatients().map((p) => [p.uhid, p.fullName]));
    const recent = r.slice(0, 8).map((v) => ({ ...v, name: names.get(v.patient_key) || '—' }));

    return {
      total, newCount, follow, avg, series: [...buckets.values()], sex, ageGroups, recent,
      diagnoses: topN(r.map((v) => v.diagnoses)),
      medicines: topN(r.map((v) => v.medicines)),
      labs: topN(r.map((v) => v.lab_departments), 3),
    };
  }, [rows, days, range]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 lg:py-6 max-w-[1400px] mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900 lg:hidden">Patient Analytics</h2>
        <div className="flex gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-sm overflow-x-auto scrollbar-none sm:ml-auto">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`shrink-0 px-3.5 h-8 rounded-lg text-xs font-semibold ${range === r.key ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="card p-4 text-sm text-red-700 bg-red-50 border-red-100">{error}</div>}

      {rows === null && !error ? (
        <div className="card p-16 flex items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading analytics…
        </div>
      ) : rows && rows.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <BarChart3 className="w-6 h-6" />
          </div>
          <p className="mt-3 font-semibold text-slate-900">No visits in this period yet</p>
          <p className="text-sm text-slate-500 mt-1">Each visit is counted when you generate its PDF in the Workspace.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Total patients', value: stats.total, focal: true },
              { label: 'New', value: stats.newCount },
              { label: 'Follow-ups', value: stats.follow },
              { label: range === 'today' ? 'Today' : 'Avg per day', value: range === 'today' ? stats.total : stats.avg.toFixed(1) },
            ].map((k) => (
              <div key={k.label} className={`rounded-card p-4 ${k.focal ? 'bg-brand-700 text-white shadow-md shadow-brand-700/20' : 'card'}`}>
                <p className={`text-xs font-semibold ${k.focal ? 'text-brand-100' : 'text-slate-500'}`}>{k.label}</p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">{k.value}</p>
                {k.focal && (
                  <p className="mt-1 text-[11px] text-brand-200 inline-flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> {RANGES.find((r) => r.key === range)!.label}
                  </p>
                )}
              </div>
            ))}
          </div>

          {range !== 'today' && (
            <Card title={range === '12m' ? 'Patients per month' : 'Patients per day'}>
              <div className="h-56 sm:h-72 -ml-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.series}>
                    <defs>
                      <linearGradient id="gNew" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3730a3" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#3730a3" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gFu" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#818cf8" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#eef2ff" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={16} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={32} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e0e7ff', fontSize: 12 }} />
                    <Area type="monotone" dataKey="Follow-up" stackId="1" stroke="#818cf8" fill="url(#gFu)" strokeWidth={2} />
                    <Area type="monotone" dataKey="New" stackId="1" stroke="#3730a3" fill="url(#gNew)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          <div className="grid lg:grid-cols-2 gap-4">
            <Card title="Sex split">
              {stats.sex.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">No sex recorded yet</p>
              ) : (
                <div className="flex items-center gap-6">
                  <div className="w-36 h-36 shrink-0">
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={stats.sex} dataKey="value" innerRadius={42} outerRadius={64} paddingAngle={2} stroke="none">
                          {stats.sex.map((_, i) => (
                            <Cell key={i} fill={INDIGO[i % INDIGO.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {stats.sex.map((s, i) => (
                      <li key={s.name} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: INDIGO[i % INDIGO.length] }} />
                        <span className="text-slate-700 font-medium">{s.name}</span>
                        <span className="text-slate-500">{Math.round((s.value / stats.total) * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
            <Card title="Age groups">
              <div className="h-40 -ml-3">
                <ResponsiveContainer>
                  <BarChart data={stats.ageGroups}>
                    <CartesianGrid stroke="#eef2ff" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={32} />
                    <Tooltip cursor={{ fill: '#eef2ff' }} contentStyle={{ borderRadius: 12, border: '1px solid #e0e7ff', fontSize: 12 }} />
                    <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <Card title="Top diagnoses">
              <Ranked items={stats.diagnoses} empty="No diagnoses recorded yet" />
            </Card>
            <Card title="Most prescribed">
              <Ranked items={stats.medicines} empty="No medicines recorded yet" />
            </Card>
            <Card title="Lab orders by department">
              <Ranked items={stats.labs} empty="No lab orders yet" />
            </Card>
          </div>

          <Card title="Recent visits">
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <table className="w-full text-sm min-w-[560px]">
                <thead>
                  <tr className="text-left text-xs text-slate-500">
                    <th className="font-semibold py-2 px-4 sm:px-2">UHID</th>
                    <th className="font-semibold py-2 px-2">Patient</th>
                    <th className="font-semibold py-2 px-2">Date</th>
                    <th className="font-semibold py-2 px-2">Type</th>
                    <th className="font-semibold py-2 px-2">Diagnosis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recent.map((v) => (
                    <tr key={v.patient_key + v.visit_date}>
                      <td className="py-2.5 px-4 sm:px-2 text-slate-500">{v.patient_key}</td>
                      <td className="py-2.5 px-2 font-semibold text-slate-800">{v.name}</td>
                      <td className="py-2.5 px-2 text-slate-600">{v.visit_date === todayISO() ? 'Today' : v.visit_date}</td>
                      <td className="py-2.5 px-2">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${v.visit_type === 'New' ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-700'}`}>
                          {v.visit_type || '—'}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 truncate max-w-[220px]">{v.diagnoses.join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
