-- =====================================================================
-- OPD Desk: admin verification of new doctor accounts
-- Run after accounts_schema.sql and secure_tables.sql.
-- New sign-ups start as 'pending' and cannot use OPD Desk (or touch any
-- patient data) until the admin approves their licence and clinic details.
-- Accounts that already exist keep their current status.
-- =====================================================================

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_status_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_status_check
  CHECK (status IN ('pending', 'active', 'suspended', 'rejected'));
ALTER TABLE public.profiles ALTER COLUMN status SET DEFAULT 'pending';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS review_note text;

CREATE OR REPLACE FUNCTION public.is_active_doctor(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND status = 'active')
$$;

-- New sign-up => pending profile with the details the doctor submitted
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  hdr jsonb := NEW.raw_user_meta_data->'doctor_header';
  is_admin_email boolean := lower(NEW.email) = 'niramayacare01@gmail.com';
BEGIN
  INSERT INTO public.profiles (id, email, full_name, clinic_name, city, state, doctor_header, status, submitted_at)
  VALUES (
    NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'clinic_name',
    NEW.raw_user_meta_data->>'city',
    NEW.raw_user_meta_data->>'state',
    hdr,
    CASE WHEN is_admin_email THEN 'active' ELSE 'pending' END,
    CASE WHEN hdr IS NOT NULL THEN now() END
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'doctor') ON CONFLICT DO NOTHING;
  IF is_admin_email THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

-- What a doctor may change on their own profile
CREATE OR REPLACE FUNCTION public.protect_profile_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  -- status and review fields are admin-only
  NEW.status := OLD.status;
  NEW.reviewed_at := OLD.reviewed_at;
  NEW.review_note := OLD.review_note;
  NEW.submitted_at := OLD.submitted_at;

  IF NEW.doctor_header IS NOT NULL THEN
    -- The verified licence number is locked once approved
    IF OLD.status IN ('active', 'suspended') AND OLD.doctor_header ? 'registrationNumber' THEN
      NEW.doctor_header := jsonb_set(NEW.doctor_header, '{registrationNumber}', OLD.doctor_header->'registrationNumber');
    END IF;
    -- First submission (e.g. after Google sign-in) or a resubmission after rejection
    IF OLD.status = 'pending' AND (OLD.submitted_at IS NULL OR NEW.doctor_header IS DISTINCT FROM OLD.doctor_header) THEN
      NEW.submitted_at := now();
    ELSIF OLD.status = 'rejected' AND NEW.doctor_header IS DISTINCT FROM OLD.doctor_header THEN
      NEW.status := 'pending';
      NEW.submitted_at := now();
      NEW.review_note := NULL;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_profile_status ON public.profiles;
CREATE TRIGGER protect_profile_status BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_status();

-- Patient data only for approved, active doctors
DROP POLICY IF EXISTS "own patients" ON public.patients;
CREATE POLICY "own patients" ON public.patients FOR ALL TO authenticated
  USING (doctor_id = auth.uid() AND public.is_active_doctor(auth.uid()))
  WITH CHECK (doctor_id = auth.uid() AND public.is_active_doctor(auth.uid()));
DROP POLICY IF EXISTS "own clinic header" ON public.doctor_profiles;
CREATE POLICY "own clinic header" ON public.doctor_profiles FOR ALL TO authenticated
  USING (doctor_id = auth.uid() AND public.is_active_doctor(auth.uid()))
  WITH CHECK (doctor_id = auth.uid() AND public.is_active_doctor(auth.uid()));
DROP POLICY IF EXISTS "own visits" ON public.opd_visits;
CREATE POLICY "own visits" ON public.opd_visits FOR ALL TO authenticated
  USING (doctor_id = auth.uid() AND public.is_active_doctor(auth.uid()))
  WITH CHECK (doctor_id = auth.uid() AND public.is_active_doctor(auth.uid()));
DROP POLICY IF EXISTS "doctor reads own visits" ON public.doctor_visits;
CREATE POLICY "doctor reads own visits" ON public.doctor_visits FOR SELECT TO authenticated
  USING (doctor_id = auth.uid() AND public.is_active_doctor(auth.uid()));

CREATE OR REPLACE FUNCTION public.record_visit(
  _patient_key text, _visit_date date, _visit_type text, _sex text, _age_years int,
  _diagnoses text[], _medicines text[], _lab_departments text[], _platform text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  IF NOT public.is_active_doctor(auth.uid()) THEN RAISE EXCEPTION 'account not approved'; END IF;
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

-- Admin: verification queue
CREATE OR REPLACE FUNCTION public.admin_verification_queue()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  RETURN (
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', p.id, 'email', p.email, 'full_name', p.full_name, 'city', p.city, 'state', p.state,
      'doctor_header', p.doctor_header, 'status', p.status, 'created_at', p.created_at,
      'submitted_at', p.submitted_at, 'review_note', p.review_note,
      'provider', COALESCE(u.raw_app_meta_data->>'provider', 'email')
    ) ORDER BY p.submitted_at NULLS LAST, p.created_at), '[]'::jsonb)
    FROM public.profiles p JOIN auth.users u ON u.id = p.id
    WHERE p.status = 'pending'
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_review_doctor(_user_id uuid, _approve boolean, _note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  UPDATE public.profiles
     SET status = CASE WHEN _approve THEN 'active' ELSE 'rejected' END,
         reviewed_at = now(),
         review_note = CASE WHEN _approve THEN NULL ELSE NULLIF(trim(_note), '') END
   WHERE id = _user_id;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_status(_user_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  IF _status NOT IN ('active', 'suspended', 'rejected', 'pending') THEN RAISE EXCEPTION 'bad status'; END IF;
  IF _user_id = auth.uid() THEN RAISE EXCEPTION 'cannot change your own status'; END IF;
  UPDATE public.profiles SET status = _status, reviewed_at = now() WHERE id = _user_id;
END $$;

REVOKE ALL ON FUNCTION public.admin_verification_queue() FROM anon, public;
REVOKE ALL ON FUNCTION public.admin_review_doctor(uuid, boolean, text) FROM anon, public;
REVOKE ALL ON FUNCTION public.is_active_doctor(uuid) FROM anon, public;
REVOKE ALL ON FUNCTION public.record_visit(text, date, text, text, int, text[], text[], text[], text) FROM anon, public;
REVOKE ALL ON FUNCTION public.admin_set_status(uuid, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_verification_queue(), public.admin_review_doctor(uuid, boolean, text),
  public.is_active_doctor(uuid), public.record_visit(text, date, text, text, int, text[], text[], text[], text),
  public.admin_set_status(uuid, text) TO authenticated;

-- Make sure the admin account is active
UPDATE public.profiles SET status = 'active' WHERE lower(email) = 'niramayacare01@gmail.com';
