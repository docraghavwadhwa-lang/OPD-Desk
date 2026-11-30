import { DoctorHeader, DEFAULT_DOCTOR_HEADER } from '../types/doctor';
import { PatientDetails, PatientRecord } from '../types/patient';
import { supabase, isSupabaseConfigured } from './supabase';

const DOCTOR_HEADER_KEY = 'opd_doctor_header';
const PATIENTS_KEY = 'opd_patients_cache';

export const loadDoctorHeader = (): DoctorHeader => {
  try {
    const saved = localStorage.getItem(DOCTOR_HEADER_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error loading doctor header from storage:', e);
  }
  return DEFAULT_DOCTOR_HEADER;
};

export const saveDoctorHeader = async (header: DoctorHeader): Promise<void> => {
  try {
    localStorage.setItem(DOCTOR_HEADER_KEY, JSON.stringify(header));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('doctor_profiles').upsert({
        doctor_name: header.doctorName,
        qualifications: header.qualifications,
        registration_number: header.registrationNumber,
        clinic_name: header.clinicName,
        clinic_address: header.clinicAddress,
        contact_number: header.contactNumber,
        opd_timings: header.opdTimings,
        updated_at: new Date().toISOString()
      });
    }
  } catch (e) {
    console.error('Error saving doctor header:', e);
  }
};

export const getStoredPatients = (): PatientRecord[] => {
  try {
    const saved = localStorage.getItem(PATIENTS_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error loading patients from storage:', e);
  }
  return [];
};

export const lookupPatientByPhone = async (phone: string): Promise<PatientRecord | null> => {
  if (!phone || phone.trim().length < 4) return null;
  const cleanPhone = phone.trim().replace(/\D/g, '');

  // 1. Check local cache first
  const localPatients = getStoredPatients();
  const match = localPatients.find(p => p.phoneNumber.replace(/\D/g, '').endsWith(cleanPhone) || cleanPhone.endsWith(p.phoneNumber.replace(/\D/g, '')));
  if (match) return match;

  // 2. Query Supabase if configured
  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase
        .from('patients')
        .select('*')
        .ilike('phone_number', `%${cleanPhone}%`)
        .limit(1);

      if (data && data.length > 0) {
        const row = data[0];
        const record: PatientRecord = {
          id: row.id,
          fullName: row.full_name,
          age: row.age,
          sex: row.sex,
          phoneNumber: row.phone_number,
          address: row.address,
          visitDate: new Date().toISOString().split('T')[0],
          visitType: 'Follow-up',
          knownAllergies: row.known_allergies || 'NKDA',
          lastVisitDate: row.updated_at ? row.updated_at.split('T')[0] : '',
          visitCount: 1
        };
        savePatientToCache(record);
        return record;
      }
    } catch (e) {
      console.warn('Supabase lookup failed:', e);
    }
  }

  return null;
};

export const savePatientToCache = async (patient: PatientDetails): Promise<void> => {
  if (!patient.fullName || !patient.phoneNumber) return;
  try {
    const patients = getStoredPatients();
    const cleanPhone = patient.phoneNumber.trim().replace(/\D/g, '');
    const existingIndex = patients.findIndex(p => p.phoneNumber.replace(/\D/g, '') === cleanPhone);

    const record: PatientRecord = {
      ...patient,
      id: patient.id || (existingIndex >= 0 ? patients[existingIndex].id : `pat_${Date.now()}`),
      lastVisitDate: patient.visitDate,
      visitCount: existingIndex >= 0 ? (patients[existingIndex].visitCount || 1) + 1 : 1
    };

    if (existingIndex >= 0) {
      patients[existingIndex] = record;
    } else {
      patients.unshift(record);
    }

    localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients.slice(0, 100)));

    if (isSupabaseConfigured && supabase) {
      await supabase.from('patients').upsert({
        full_name: patient.fullName,
        age: patient.age,
        sex: patient.sex,
        phone_number: patient.phoneNumber,
        address: patient.address,
        known_allergies: patient.knownAllergies,
        updated_at: new Date().toISOString()
      });
    }
  } catch (e) {
    console.error('Error saving patient record:', e);
  }
};
