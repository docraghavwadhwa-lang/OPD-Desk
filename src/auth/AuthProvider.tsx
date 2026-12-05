import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';
import { getPlatform } from '../utils/platform';
import { DoctorHeader } from '../types/doctor';
import { applyRegionalFont } from '../data/regionalLanguages';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  clinic_name: string | null;
  city: string | null;
  state: string | null;
  doctor_header: DoctorHeader | null;
  status: 'pending' | 'active' | 'suspended' | 'rejected';
  submitted_at?: string | null;
  review_note?: string | null;
  created_at: string;
}

interface AuthState {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const DOCTOR_HEADER_KEY = 'opd_doctor_header';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const loadAccount = useCallback(async (s: Session | null) => {
    if (!supabase || !s) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    const [{ data: prof }, { data: roles }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', s.user.id),
    ]);
    const p = (prof as Profile) || null;
    setProfile(p);
    setIsAdmin(Boolean(roles?.some((r: { role: string }) => r.role === 'admin')));
    // The clinic letterhead follows the doctor's account across devices
    if (p?.doctor_header) {
      localStorage.setItem(DOCTOR_HEADER_KEY, JSON.stringify(p.doctor_header));
      applyRegionalFont(p.doctor_header.regionalLanguage);
    }
    supabase.rpc('touch_last_active', { _platform: getPlatform() }).then(() => undefined);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    // Listener first, then read the existing session
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // defer DB calls out of the auth callback
      setTimeout(() => {
        loadAccount(s).finally(() => setLoading(false));
      }, 0);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadAccount(data.session).finally(() => setLoading(false));
    });
    return () => sub.subscription.unsubscribe();
  }, [loadAccount]);

  const refreshProfile = useCallback(() => loadAccount(session), [loadAccount, session]);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem(DOCTOR_HEADER_KEY);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{ loading, session, user: session?.user ?? null, profile, isAdmin, refreshProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
