import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, ShieldCheck, Languages, FileStack, BadgeCheck, KeyRound } from 'lucide-react';
import { Lockup } from '../brand/Logo';
import { supabase } from '../utils/supabase';
import { signInWithGoogle } from '../native';
import { isNative } from '../utils/platform';
import {
  DoctorDetailsFields,
  DoctorDetails,
  EMPTY_DETAILS,
  detailsToHeader,
  validateDetails,
} from '../components/DoctorDetailsFields';
import { PENDING_SIGNUP_KEY } from './Verification';

type Mode = 'signin' | 'signup' | 'forgot';

const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);


export default function Login() {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [details, setDetails] = useState<DoctorDetails>(EMPTY_DETAILS);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else if (mode === 'signup') {
        const problem = validateDetails(details);
        if (problem) throw new Error(problem);
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.');
        const header = detailsToHeader(details);
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: header.doctorName,
              clinic_name: header.clinicName,
              city: details.city.trim(),
              state: details.state,
              doctor_header: header,
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice(
            'Details submitted for verification. Confirm your email, then sign in to check your status. Your account becomes active once the OPD Desk admin approves it.'
          );
          setMode('signin');
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice('If an account exists for this email, a reset link is on its way.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    try {
      if (mode === 'signup') {
        // Google can't carry the form, so keep it until the doctor returns signed in
        const problem = validateDetails(details);
        if (problem) throw new Error(problem);
        localStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify(details));
      }
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const heading = mode === 'signin' ? 'Welcome back, Doctor' : mode === 'signup' ? 'Create your OPD Desk' : 'Reset your password';
  const sub =
    mode === 'signin'
      ? 'Sign in to your OPD Desk'
      : mode === 'signup'
        ? 'Every doctor is verified before the account is activated'
        : 'We’ll email you a secure reset link';

  const signup = mode === 'signup';

  return (
    <div className="min-h-screen lg:h-screen lg:grid lg:grid-cols-[45%_55%] bg-canvas lg:overflow-hidden">
      {/* Brand panel (desktop / tablet landscape) */}
      <section className="hidden lg:flex flex-col justify-between bg-brand-700 text-white p-12 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute -left-16 bottom-10 w-72 h-72 rounded-full bg-brand-500/30 blur-2xl" />
        <Lockup size="lg" inverted />
        <div className="relative">
          <h2 className="font-brand text-4xl font-extrabold leading-tight max-w-md">
            Your OPD, prescriptions and case sheets in seconds.
          </h2>
          <ul className="mt-8 space-y-4 text-brand-100 max-w-md">
            <li className="flex items-start gap-3"><FileStack className="w-5 h-5 mt-0.5 shrink-0 text-brand-300" /> Give a premium OPD visit sheet, lab orders sheet and prescription sheet to your patient</li>
            <li className="flex items-start gap-3"><Languages className="w-5 h-5 mt-0.5 shrink-0 text-brand-300" /> English + your patient’s language, all 22 Indian languages</li>
            <li className="flex items-start gap-3"><ShieldCheck className="w-5 h-5 mt-0.5 shrink-0 text-brand-300" /> NMC / IMC compliant prescriptions</li>
            <li className="flex items-start gap-3"><BadgeCheck className="w-5 h-5 mt-0.5 shrink-0 text-brand-300" /> Every doctor on OPD Desk is licence-verified</li>
          </ul>
        </div>
        <p className="relative text-xs text-brand-200">© {new Date().getFullYear()} OPD Desk</p>
      </section>

      {/* Form side: scrolls on its own, card sits centred */}
      <section className="flex flex-col min-h-screen lg:min-h-0 lg:h-screen lg:overflow-y-auto">
        {/* Phone / tablet portrait brand top */}
        <div className="lg:hidden bg-gradient-to-b from-brand-700 to-brand-500 text-white px-6 pb-14 pt-[calc(var(--safe-top)+2.5rem)]">
          <div className={`mx-auto w-full ${signup ? 'max-w-2xl' : 'max-w-md'}`}>
            <Lockup size="md" inverted />
            <p className="mt-3 text-sm text-brand-100">Premium OPD visit, lab orders and prescription sheets for your patients</p>
          </div>
        </div>

        <div className="flex-1 flex flex-col -mt-8 lg:mt-0 bg-white md:bg-transparent rounded-t-3xl md:rounded-none px-6 md:px-8 lg:px-10 pt-8 md:pt-0 lg:py-10 pb-[calc(var(--safe-bottom)+2rem)]">
          <div className={`w-full mx-auto md:my-auto md:card md:p-8 ${signup ? 'max-w-2xl' : 'max-w-md'}`}>
            <h1 className="text-2xl font-bold text-slate-900">{heading}</h1>
            <p className="mt-1 text-sm text-slate-500">{sub}</p>

            {!supabase && (
              <div className="mt-5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Sign-in isn’t connected yet. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> and run{' '}
                <code>supabase/accounts_schema.sql</code> (see README).
              </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-4" noValidate={signup}>
              {signup && (
                <>
                  <DoctorDetailsFields value={details} onChange={setDetails} />
                  <div className="flex items-center gap-3 pt-1">
                    <span className="w-9 h-9 shrink-0 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                      <KeyRound className="w-[18px] h-[18px]" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900 leading-tight">Sign-in details</p>
                      <p className="text-xs text-slate-500 leading-tight mt-0.5">Your user ID is your email</p>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">User ID (email)</label>
                <input
                  className="field"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="doctor@clinic.com"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Password</label>
                    {mode === 'signin' && (
                      <button type="button" onClick={() => setMode('forgot')} className="text-xs font-semibold text-brand-700 hover:underline">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      className="field pr-11"
                      type={showPw ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-700"
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}
              {notice && <p className="text-sm text-brand-800 bg-brand-50 border border-brand-100 rounded-xl px-3 py-2">{notice}</p>}

              <button type="submit" disabled={busy || !supabase} className="btn-primary w-full h-12">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === 'signin' ? 'Sign in' : signup ? 'Submit for verification' : 'Send reset link'}
              </button>
            </form>

            {mode !== 'forgot' && (
              <>
                <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                  <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
                </div>
                <button type="button" onClick={google} disabled={!supabase} className="btn-outline w-full h-12">
                  <GoogleG /> {signup ? 'Sign up with Google' : 'Continue with Google'}
                </button>
              </>
            )}

            <p className="mt-6 text-center text-sm text-slate-500">
              {mode === 'signin' ? (
                <>
                  New clinic?{' '}
                  <button onClick={() => setMode('signup')} className="font-semibold text-brand-700 hover:underline">
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  {mode === 'signup' ? 'Already have an account? ' : ''}
                  <button onClick={() => setMode('signin')} className="font-semibold text-brand-700 hover:underline">
                    {mode === 'signup' ? 'Sign in' : 'Back to sign in'}
                  </button>
                </>
              )}
            </p>
            {isNative() && <p className="mt-2 text-center text-[11px] text-slate-400">Google sign-in opens in your browser and returns here.</p>}
            <p className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              Patient information:{' '}
              <a
                href={isNative() ? '/pancreatic-adenocarcinoma.html' : '/pancreatic-adenocarcinoma'}
                className="font-semibold text-brand-700 hover:underline"
              >
                Adenocarcinoma of the pancreas
              </a>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
