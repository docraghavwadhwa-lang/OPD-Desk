-- =====================================================================
-- OPD Desk: doctor accounts, admin role and patient analytics
-- Run this ONCE in Supabase > SQL Editor (after schema.sql).
-- Patient names / phone numbers are NEVER stored in the cloud by this
-- schema: analytics rows only hold the UHID, age, sex, diagnoses,
-- medicine names and lab departments, and each doctor can only read
-- their own rows. The admin only sees aggregate counts per doctor.
-- =====================================================================

-- 1. Roles ------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'doctor');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

DROP POLICY IF EXISTS "read own roles" ON public.user_roles;
CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- 2. Doctor profiles ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  clinic_name text,
  city text,
  state text,
  doctor_header jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  last_platform text,
  last_active_at timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read own profile" ON public.profiles;
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid());
DROP POLICY IF EXISTS "update own profile" ON public.profiles;
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Doctors may not change their own status (only the admin can suspend)
CREATE OR REPLACE FUNCTION public.protect_profile_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.status := OLD.status;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_profile_status ON public.profiles;
CREATE TRIGGER protect_profile_status BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_status();

-- New sign-up => profile + role. niramayacare01@gmail.com becomes admin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, clinic_name, city, state)
  VALUES (
    NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'clinic_name',
    NEW.raw_user_meta_data->>'city',
    NEW.raw_user_meta_data->>'state'
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'doctor')
  ON CONFLICT DO NOTHING;
  IF lower(NEW.email) = 'niramayacare01@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- In case the admin account already exists
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE lower(email) = 'niramayacare01@gmail.com'
ON CONFLICT DO NOTHING;

-- 3. Visit analytics (one row per patient per day per doctor) -----------
CREATE TABLE IF NOT EXISTS public.doctor_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_key text NOT NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  visit_type text,
  sex text,
  age_years int,
  diagnoses text[] NOT NULL DEFAULT '{}',
  medicines text[] NOT NULL DEFAULT '{}',
  lab_departments text[] NOT NULL DEFAULT '{}',
  pdf_count int NOT NULL DEFAULT 1,
  platform text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doctor_id, patient_key, visit_date)
);
CREATE INDEX IF NOT EXISTS idx_doctor_visits_doctor_date ON public.doctor_visits(doctor_id, visit_date);
ALTER TABLE public.doctor_visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor reads own visits" ON public.doctor_visits;
CREATE POLICY "doctor reads own visits" ON public.doctor_visits FOR SELECT TO authenticated
  USING (doctor_id = auth.uid());

-- Writes go through this function so a PDF re-download only bumps a counter
CREATE OR REPLACE FUNCTION public.record_visit(
  _patient_key text, _visit_date date, _visit_type text, _sex text, _age_years int,
  _diagnoses text[], _medicines text[], _lab_departments text[], _platform text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND status = 'suspended') THEN
    RAISE EXCEPTION 'account suspended';
  END IF;
  INSERT INTO public.doctor_visits AS v
    (doctor_id, patient_key, visit_date, visit_type, sex, age_years, diagnoses, medicines, lab_departments, platform)
  VALUES (auth.uid(), _patient_key, _visit_date, _visit_type, _sex, _age_years,
    COALESCE(_diagnoses, '{}'), COALESCE(_medicines, '{}'), COALESCE(_lab_departments, '{}'), _platform)
  ON CONFLICT (doctor_id, patient_key, visit_date) DO UPDATE SET
    visit_type = EXCLUDED.visit_type, sex = EXCLUDED.sex, age_years = EXCLUDED.age_years,
    diagnoses = EXCLUDED.diagnoses, medicines = EXCLUDED.medicines,
    lab_departments = EXCLUDED.lab_departments, platform = EXCLUDED.platform,
    pdf_count = v.pdf_count + 1;
  UPDATE public.profiles SET last_active_at = now(), last_platform = _platform WHERE id = auth.uid();
END $$;

CREATE OR REPLACE FUNCTION public.touch_last_active(_platform text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.profiles SET last_active_at = now(), last_platform = _platform WHERE id = auth.uid();
$$;

-- 4. Admin: business overview (aggregates only) -------------------------
CREATE OR REPLACE FUNCTION public.admin_overview(_days int DEFAULT 30)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  since date := CURRENT_DATE - _days;
  result jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;

  SELECT jsonb_build_object(
    'registered', (SELECT count(*) FROM public.profiles),
    'new_signups', (SELECT count(*) FROM public.profiles WHERE created_at >= since),
    'active_week', (SELECT count(*) FROM public.profiles WHERE last_active_at >= now() - interval '7 days'),
    'visits', (SELECT count(*) FROM public.doctor_visits WHERE visit_date >= since),
    'pdfs', (SELECT COALESCE(sum(pdf_count), 0) FROM public.doctor_visits WHERE visit_date >= since),
    'monthly', (
      SELECT COALESCE(jsonb_agg(m ORDER BY m->>'month'), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
          'month', to_char(gs, 'YYYY-MM'),
          'signups', (SELECT count(*) FROM public.profiles p WHERE date_trunc('month', p.created_at) = gs),
          'active', (SELECT count(DISTINCT doctor_id) FROM public.doctor_visits v WHERE date_trunc('month', v.visit_date) = gs)
        ) m
        FROM generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') gs
      ) x),
    'signup_methods', (
      SELECT COALESCE(jsonb_object_agg(provider, n), '{}'::jsonb) FROM (
        SELECT COALESCE(u.raw_app_meta_data->>'provider', 'email') provider, count(*) n
        FROM auth.users u JOIN public.profiles p ON p.id = u.id GROUP BY 1) s),
    'platforms', (
      SELECT COALESCE(jsonb_object_agg(platform, n), '{}'::jsonb) FROM (
        SELECT COALESCE(last_platform, 'web') platform, count(*) n FROM public.profiles GROUP BY 1) s),
    'states', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('state', state, 'count', n) ORDER BY n DESC), '[]'::jsonb) FROM (
        SELECT COALESCE(NULLIF(state, ''), 'Not set') state, count(*) n FROM public.profiles GROUP BY 1 LIMIT 8) s),
    'doctors', (
      SELECT COALESCE(jsonb_agg(d ORDER BY d->>'created_at' DESC), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
          'id', p.id, 'full_name', p.full_name, 'email', p.email, 'clinic_name', p.clinic_name,
          'city', p.city, 'state', p.state, 'status', p.status, 'created_at', p.created_at,
          'last_active_at', p.last_active_at, 'last_platform', p.last_platform,
          'is_admin', public.has_role(p.id, 'admin'),
          'visits', (SELECT count(*) FROM public.doctor_visits v WHERE v.doctor_id = p.id AND v.visit_date >= since)
        ) d FROM public.profiles p) s)
  ) INTO result;
  RETURN result;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_status(_user_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  IF _status NOT IN ('active', 'suspended') THEN RAISE EXCEPTION 'bad status'; END IF;
  IF _user_id = auth.uid() THEN RAISE EXCEPTION 'cannot change your own status'; END IF;
  UPDATE public.profiles SET status = _status WHERE id = _user_id;
END $$;

REVOKE ALL ON FUNCTION public.admin_overview(int) FROM anon;
REVOKE ALL ON FUNCTION public.admin_set_status(uuid, text) FROM anon;
REVOKE ALL ON FUNCTION public.record_visit(text, date, text, text, int, text[], text[], text[], text) FROM anon;
REVOKE ALL ON FUNCTION public.touch_last_active(text) FROM anon;
