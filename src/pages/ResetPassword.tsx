import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Lockup } from '../brand/Logo';
import { supabase } from '../utils/supabase';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (pw.length < 8) return setError('Use at least 8 characters.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setError(error.message);
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <form onSubmit={submit} className="card p-8 w-full max-w-md space-y-4">
        <Lockup />
        <h1 className="text-xl font-bold text-slate-900 pt-2">Set a new password</h1>
        <input className="field" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 8 characters" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full h-11" disabled={busy}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Save password
        </button>
      </form>
    </div>
  );
}
