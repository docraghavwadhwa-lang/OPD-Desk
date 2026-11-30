-- OPD-Desk Database Schema for Supabase
-- Enables cloud sync for Doctor profiles, Patients, and Visit Records

-- 1. Doctor / Clinic Profiles Table
CREATE TABLE IF NOT EXISTS doctor_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_name TEXT NOT NULL,
    qualifications TEXT,
    registration_number TEXT NOT NULL,
    clinic_name TEXT NOT NULL,
    clinic_address TEXT,
    contact_number TEXT,
    opd_timings TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Patients Table
CREATE TABLE IF NOT EXISTS patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    age TEXT,
    sex TEXT,
    phone_number TEXT NOT NULL,
    address TEXT,
    known_allergies TEXT DEFAULT 'NKDA',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone_number);

-- 3. OPD Visits Table
CREATE TABLE IF NOT EXISTS opd_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    visit_date DATE DEFAULT CURRENT_DATE NOT NULL,
    visit_type TEXT DEFAULT 'New' CHECK (visit_type IN ('New', 'Follow-up')),
    clinical_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    prescription_data JSONB NOT NULL DEFAULT '[]'::jsonb,
    lab_orders_data JSONB NOT NULL DEFAULT '[]'::jsonb,
    advice_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_opd_visits_patient ON opd_visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_opd_visits_date ON opd_visits(visit_date);
