-- Cloud copies of clinic header and patients, private to each signed-in doctor
CREATE TABLE IF NOT EXISTS public.doctor_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_name text, qualifications text, registration_number text,
  clinic_name text, clinic_address text, contact_number text, opd_timings text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.doctor_profiles ADD COLUMN IF NOT EXISTS doctor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.doctor_profiles ALTER COLUMN doctor_name DROP NOT NULL;
ALTER TABLE public.doctor_profiles ALTER COLUMN registration_number DROP NOT NULL;
ALTER TABLE public.doctor_profiles ALTER COLUMN clinic_name DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_doctor_profiles_doctor ON public.doctor_profiles(doctor_id);
ALTER TABLE public.doctor_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own clinic header" ON public.doctor_profiles;
CREATE POLICY "own clinic header" ON public.doctor_profiles FOR ALL TO authenticated
  USING (doctor_id = auth.uid()) WITH CHECK (doctor_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL, age text, sex text, phone_number text NOT NULL, address text,
  known_allergies text DEFAULT 'NKDA',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS doctor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS uhid text;
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS occupation text;
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS dob text;
CREATE UNIQUE INDEX IF NOT EXISTS uq_patients_doctor_phone ON public.patients(doctor_id, phone_number);
CREATE INDEX IF NOT EXISTS idx_patients_phone ON public.patients(phone_number);
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own patients" ON public.patients;
CREATE POLICY "own patients" ON public.patients FOR ALL TO authenticated
  USING (doctor_id = auth.uid()) WITH CHECK (doctor_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.opd_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES public.patients(id) ON DELETE CASCADE,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  visit_type text DEFAULT 'New',
  clinical_data jsonb NOT NULL DEFAULT '{}'::jsonb, prescription_data jsonb NOT NULL DEFAULT '[]'::jsonb,
  lab_orders_data jsonb NOT NULL DEFAULT '[]'::jsonb, advice_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.opd_visits ADD COLUMN IF NOT EXISTS doctor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.opd_visits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own visits" ON public.opd_visits;
CREATE POLICY "own visits" ON public.opd_visits FOR ALL TO authenticated
  USING (doctor_id = auth.uid()) WITH CHECK (doctor_id = auth.uid());

-- Access grants
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patients, public.doctor_profiles, public.opd_visits TO authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles, public.doctor_visits TO authenticated;
REVOKE ALL ON public.patients, public.doctor_profiles, public.opd_visits, public.profiles, public.user_roles, public.doctor_visits FROM anon;
GRANT EXECUTE ON FUNCTION public.record_visit, public.touch_last_active, public.admin_overview, public.admin_set_status, public.has_role TO authenticated;
REVOKE EXECUTE ON FUNCTION public.record_visit, public.touch_last_active, public.admin_overview, public.admin_set_status FROM anon, public;
