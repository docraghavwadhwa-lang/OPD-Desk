import React, { useState } from 'react';
import { Clock3, Loader2, LogOut, RefreshCw, ShieldAlert, ShieldCheck, Pencil } from 'lucide-react';
import { Lockup } from '../brand/Logo';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../utils/supabase';
import {
  DoctorDetailsFields,
  DoctorDetails,
  detailsToHeader,
  headerToDetails,
  validateDetails,
} from '../components/DoctorDetailsFields';

export const PENDING_SIGNUP_KEY = 'opd_pending_signup';

const Shell: React.FC<{ children: React.ReactNode; wide?: boolean }> = ({ children, wide }) => {
  const { signOut, user } = useAuth();
  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="bg-white border-b border-slate-200/80 pt-[var(--safe-top)]">
        <div className="h-16 px-4 sm:px-6 max-w-5xl mx-auto flex items-center justify-between gap-3">
          <Lockup size="sm" />
          <div className="flex items-center gap-3 min-w-0">
            <span className="hidden sm:block text-xs text-slate-500 truncate">{user?.email}</span>
            <button onClick={signOut} className="btn-outline h-9 px-3 text-xs">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 py-6 sm:py-10 pb-[calc(var(--safe-bottom)+1.5rem)]">
        <div className={`card w-full ${wide ? 'max-w-2xl' : 'max-w-md'} p-6 sm:p-8`}>{children}</div>
      </main>
    </div>
  );
};

/** Shown after Google sign-in (or a rejection) until the doctor has submitted every detail the admin verifies. */
export const CompleteRegistration: React.FC<{ onCancel?: () => void; onDone?: () => void }> = ({ onCancel, onDone }) => {
  const { profile, user, refreshProfile } = useAuth();
  const [details, setDetails] = useState<DoctorDetails>(() => {
    try {
      const stashed = localStorage.getItem(PENDING_SIGNUP_KEY);
      if (stashed) return JSON.parse(stashed) as DoctorDetails;
    } catch {
      /* ignore */
    }
    const d = headerToDetails(profile?.doctor_header, profile?.city || '', profile?.state || '');
    if (!d.doctorName) d.doctorName = profile?.full_name || (user?.user_metadata?.full_name as string) || '';
    return d;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateDetails(details);
    if (problem) return setError(problem);
    if (!supabase || !user) return;
    setBusy(true);
    setError(null);
    const header = detailsToHeader(details);
    const { error } = await supabase
      .from('profiles')
      .update({
        doctor_header: header,
        full_name: header.doctorName,
        clinic_name: header.clinicName,
        city: details.city.trim(),
        state: details.state,
      })
      .eq('id', user.id);
    setBusy(false);
    if (error) return setError(error.message);
    localStorage.removeItem(PENDING_SIGNUP_KEY);
    await refreshProfile();
    onDone?.();
  };

  return (
    <Shell wide>
      <h1 className="text-2xl font-bold text-slate-900">Complete your registration</h1>
      <p className="mt-1 text-sm text-slate-500">
        OPD Desk verifies every doctor before the account is activated. Fill in your details and we’ll review them.
      </p>
      {profile?.status === 'rejected' && profile.review_note && (
        <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <b>Note from OPD Desk:</b> {profile.review_note}
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
        <DoctorDetailsFields value={details} onChange={setDetails} />
        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end pt-1">
          {onCancel && (
            <button type="button" onClick={onCancel} className="btn-outline h-12 sm:w-auto">
              Cancel
            </button>
          )}
          <button type="submit" disabled={busy} className="btn-primary h-12 sm:px-8">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            Submit for verification
          </button>
        </div>
      </form>
    </Shell>
  );
};

const Row: React.FC<{ label: string; value?: string | null }> = ({ label, value }) => (
  <div className="flex gap-3 py-2 text-sm">
    <dt className="w-28 shrink-0 text-slate-500">{label}</dt>
    <dd className="flex-1 min-w-0 font-medium text-slate-900 break-words">{value || '—'}</dd>
  </div>
);

export const PendingApproval: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const [checking, setChecking] = useState(false);
  const [editing, setEditing] = useState(false);
  const h = profile?.doctor_header;
  if (editing) return <CompleteRegistration onCancel={() => setEditing(false)} onDone={() => setEditing(false)} />;

  const check = async () => {
    setChecking(true);
    await refreshProfile();
    setChecking(false);
  };

  return (
    <Shell>
      <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
        <Clock3 className="w-6 h-6" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-slate-900">Your account is under verification</h1>
      <p className="mt-1 text-sm text-slate-500">
        We’re checking your licence and clinic details. You’ll be able to use OPD Desk as soon as the admin approves your
        account, usually within one working day.
      </p>
      <dl className="mt-5 divide-y divide-slate-100 border-y border-slate-100">
        <Row label="Name" value={h?.doctorName} />
        <Row label="Qualifications" value={h?.qualifications} />
        <Row label="Licence no." value={h?.registrationNumber} />
        <Row label="Clinic" value={h?.clinicName} />
        <Row label="Address" value={h?.clinicAddress} />
        <Row label="Contact" value={h?.contactNumber} />
        <Row label="OPD timings" value={h?.opdTimings} />
      </dl>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button onClick={() => setEditing(true)} className="btn-outline h-11">
          <Pencil className="w-4 h-4" /> Edit details
        </button>
        <button onClick={check} disabled={checking} className="btn-primary h-11">
          {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Check status
        </button>
      </div>
      <p className="mt-4 text-xs text-slate-400 flex items-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5" /> Questions? Write to niramayacare01@gmail.com
      </p>
    </Shell>
  );
};

export const Rejected: React.FC = () => {
  const { profile } = useAuth();
  const [editing, setEditing] = useState(false);
  if (editing) return <CompleteRegistration onCancel={() => setEditing(false)} />;
  return (
    <Shell>
      <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-slate-900">We couldn’t verify your details</h1>
      <p className="mt-1 text-sm text-slate-500">
        {profile?.review_note || 'Please check your licence number and clinic details and submit them again.'}
      </p>
      <button onClick={() => setEditing(true)} className="btn-primary w-full h-11 mt-6">
        <Pencil className="w-4 h-4" /> Correct and resubmit
      </button>
      <p className="mt-4 text-xs text-slate-400">Questions? Write to niramayacare01@gmail.com</p>
    </Shell>
  );
};
