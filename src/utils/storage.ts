import { normalizeTime24WithSeconds } from './age';
import { DoctorHeader, DEFAULT_DOCTOR_HEADER } from '../types/doctor';
import { PatientDetails, PatientRecord } from '../types/patient';
import { supabase, isSupabaseConfigured } from './supabase';
import { recordVisit } from './visits';

const DOCTOR_HEADER_KEY = 'opd_doctor_header';
const PATIENTS_KEY = 'opd_patients_cache';
const UHID_COUNTER_KEY = 'opd_uhid_counter';

export const loadDoctorHeader = (): DoctorHeader => {
  try {
    const saved = localStorage.getItem(DOCTOR_HEADER_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...parsed,
        showRegistrationOnPdf: parsed.showRegistrationOnPdf !== false,
        regionalLanguage: parsed.regionalLanguage || DEFAULT_DOCTOR_HEADER.regionalLanguage,
      };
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
      }, { onConflict: 'doctor_id' });
    }
  } catch (e) {
    console.error('Error saving doctor header:', e);
  }
};

/** Saves the letterhead locally, to the clinic table and to the doctor's account (follows them to every device). */
export const persistDoctorHeader = async (header: DoctorHeader, userId?: string | null): Promise<void> => {
  await saveDoctorHeader(header);
  if (isSupabaseConfigured && supabase && userId) {
    const { error } = await supabase
      .from('profiles')
      .update({ doctor_header: header, clinic_name: header.clinicName })
      .eq('id', userId);
    if (error) console.error('Error saving doctor header to account:', error);
  }
};

/**
 * Generates the next sequential UHID for a new patient, e.g. UHID-2026-0001
 */
export const generateNextUhid = (): string => {
  const currentYear = new Date().getFullYear();
  let counter = 1;
  try {
    const saved = localStorage.getItem(UHID_COUNTER_KEY);
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed > 0) {
        counter = parsed + 1;
      }
    }
  } catch (e) {
    console.error('Error reading UHID counter:', e);
  }
  localStorage.setItem(UHID_COUNTER_KEY, counter.toString());
  const padded = String(counter).padStart(4, '0');
  return `UHID-${currentYear}-${padded}`;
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
  const match = localPatients.find(p => {
    const pClean = (p.phoneNumber || '').replace(/\D/g, '');
    return (pClean.length >= 4 && cleanPhone.length >= 4 && (pClean.endsWith(cleanPhone) || cleanPhone.endsWith(pClean)));
  });

  if (match) {
    // Ensure the returning patient has a valid UHID
    if (!match.uhid) {
      match.uhid = generateNextUhid();
      savePatientToCache(match);
    }
    return match;
  }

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
          uhid: row.uhid || generateNextUhid(),
          fullName: row.full_name,
          dob: row.dob || undefined,
          age: row.age,
          sex: row.sex,
          occupation: row.occupation || '',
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
    const existingIndex = patients.findIndex(p => (p.phoneNumber || '').replace(/\D/g, '') === cleanPhone);

    const preservedUhid = patient.uhid || (existingIndex >= 0 ? patients[existingIndex].uhid : generateNextUhid());

    const record: PatientRecord = {
      ...patient,
      visitTime: normalizeTime24WithSeconds(patient.visitTime),
      uhid: preservedUhid,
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

    // Anonymised analytics row for the signed-in doctor (no name/phone/address)
    recordVisit(record);

    if (isSupabaseConfigured && supabase) {
      await supabase.from('patients').upsert({
        uhid: record.uhid,
        full_name: patient.fullName,
        age: patient.age,
        sex: patient.sex,
        occupation: patient.occupation,
        phone_number: patient.phoneNumber,
        address: patient.address,
        known_allergies: patient.knownAllergies,
        dob: patient.dob || null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'doctor_id,phone_number' });
    }
  } catch (e) {
    console.error('Error saving patient record:', e);
  }
};
