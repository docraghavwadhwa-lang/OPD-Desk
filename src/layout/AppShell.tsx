import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Stethoscope,
  Users,
  BarChart3,
  Settings,
  ShieldCheck,
  LogOut,
  CalendarDays,
  UserRound,
  Building2,
  Plus,
} from 'lucide-react';
import { Lockup, LogoTile } from '../brand/Logo';
import { useAuth } from '../auth/AuthProvider';
import { fetchTodayCount, VISITS_CHANGED_EVENT } from '../utils/visits';
import { formatLongDate } from '../utils/platform';
import { loadDoctorHeader } from '../utils/storage';

const NAV = [
  { to: '/', label: 'Workspace', icon: Stethoscope, end: true },
  { to: '/patients', label: 'Patients', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const TITLES: Record<string, string> = {
  '/': 'OPD Workspace',
  '/patients': 'Patients',
  '/analytics': 'Patient Analytics',
  '/settings': 'Settings',
  '/admin': 'Business Overview',
};

const initials = (name?: string | null) =>
  (name || 'Dr')
    .replace(/^dr\.?\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'DR';

export const useTodayCount = () => {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const load = () => fetchTodayCount().then(setCount).catch(() => setCount(null));
    load();
    window.addEventListener(VISITS_CHANGED_EVENT, load);
    const t = setInterval(load, 60_000);
    return () => {
      window.removeEventListener(VISITS_CHANGED_EVENT, load);
      clearInterval(t);
    };
  }, []);
  return count;
};

export const AppShell: React.FC = () => {
  const { profile, user, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const todayCount = useTodayCount();
  const [menuOpen, setMenuOpen] = useState(false);

  const doctorName = profile?.full_name || loadDoctorHeader().doctorName || user?.email || 'Doctor';
  const clinicName = profile?.doctor_header?.clinicName || profile?.clinic_name || loadDoctorHeader().clinicName;
  const title = TITLES[location.pathname] || 'OPD Desk';
  const isWorkspace = location.pathname === '/';

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const newVisit = () => {
    if (!isWorkspace) navigate('/');
    setTimeout(() => window.dispatchEvent(new Event('opd:new-visit')), isWorkspace ? 0 : 150);
  };

  const InfoChips = ({ compact }: { compact?: boolean }) => (
    <>
      <span className={`inline-flex items-center gap-1.5 ${compact ? 'px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-sm' : ''}`}>
        <CalendarDays className="w-4 h-4 text-brand-600" />
        <span className="font-semibold text-slate-700">{formatLongDate()}</span>
      </span>
      <span className={`inline-flex items-center gap-1.5 ${compact ? 'px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-sm' : ''}`}>
        <UserRound className="w-4 h-4 text-brand-600" />
        <span className="text-slate-500">Patients today:</span>
        <span className="font-bold text-brand-700">{todayCount ?? '–'}</span>
      </span>
    </>
  );

  return (
    <div className="min-h-screen bg-canvas">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="no-print hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center border-b border-slate-100">
          <Lockup size="md" />
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px]" />
              {label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `mt-4 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive ? 'bg-brand-700 text-white' : 'text-brand-700 bg-brand-50/60 hover:bg-brand-50'
                }`
              }
            >
              <ShieldCheck className="w-[18px] h-[18px]" />
              Admin
            </NavLink>
          )}
        </nav>
        <div className="p-3 border-t border-slate-100">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50">
            <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
              {initials(doctorName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 truncate">{doctorName}</p>
              <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
            </div>
            <button onClick={signOut} className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-slate-900" title="Sign out">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ---------- Desktop top bar + info strip ---------- */}
      <div className="no-print hidden lg:block sticky top-0 z-30 ml-64">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">{title}</h1>
          <button onClick={newVisit} className="btn-primary h-10 py-0">
            <Plus className="w-4 h-4" /> New Visit
          </button>
        </header>
        <div className="h-10 bg-brand-50/70 border-b border-brand-100 px-8 flex items-center gap-6 text-[13px]">
          <InfoChips />
          {clinicName && (
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-brand-600" />
              <span className="font-semibold text-slate-700">{clinicName}</span>
            </span>
          )}
        </div>
      </div>

      {/* ---------- Mobile / app fixed top bar ---------- */}
      <header className="no-print lg:hidden fixed top-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 pt-[var(--safe-top)]">
        <div className="h-[var(--topbar-h)] px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LogoTile size="sm" />
            <span className="font-brand font-extrabold text-base tracking-tight text-slate-900">OPD Desk</span>
          </div>
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold"
              aria-label="Account menu"
            >
              {initials(doctorName)}
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 card p-2 animate-fade-in">
                <p className="px-2.5 pt-1.5 text-sm font-semibold text-slate-900 truncate">{doctorName}</p>
                <p className="px-2.5 pb-2 text-xs text-slate-500 truncate">{user?.email}</p>
                {isAdmin && (
                  <button
                    onClick={() => navigate('/admin')}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold text-brand-700 hover:bg-brand-50"
                  >
                    <ShieldCheck className="w-4 h-4" /> Admin
                  </button>
                )}
                <button
                  onClick={signOut}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ---------- Content ---------- */}
      <main className="lg:ml-64 pt-[calc(var(--topbar-h)+var(--safe-top))] lg:pt-0 pb-[calc(var(--tabbar-h)+var(--safe-bottom))] lg:pb-0">
        {/* Date + patients today chips on phones */}
        <div className="no-print lg:hidden px-4 pt-3 flex items-center gap-2 text-xs overflow-x-auto scrollbar-none [&>*]:shrink-0">
          <InfoChips compact />
        </div>
        <Outlet />
      </main>

      {/* ---------- Mobile / app fixed bottom tab bar ---------- */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 pb-[var(--safe-bottom)]">
        <div className="h-[var(--tabbar-h)] grid grid-cols-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                  isActive ? 'text-brand-700' : 'text-slate-500'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`px-4 py-1 rounded-full ${isActive ? 'bg-brand-50' : ''}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};
