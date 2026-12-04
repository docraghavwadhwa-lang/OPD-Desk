import { supabase, isSupabaseConfigured } from './supabase';
import { getPlatform, todayISO } from './platform';
import { PatientDetails } from '../types/patient';
import { ClinicalWorkflowState } from '../types/clinical';
import { MedicationItem } from '../types/prescription';
import { LabOrderItem } from '../types/labs';

/**
 * The workspace keeps this snapshot up to date so that when a PDF is generated
 * (the moment a visit is "done"), we can log an anonymised analytics row.
 * No patient name, phone or address ever leaves the device through here.
 */
interface VisitSnapshot {
  clinical: ClinicalWorkflowState;
  medications: MedicationItem[];
  labOrders: LabOrderItem[];
}
let snapshot: VisitSnapshot | null = null;
export const setVisitSnapshot = (s: VisitSnapshot) => {
  snapshot = s;
};

export const VISITS_CHANGED_EVENT = 'opd:visits-changed';

const parseAgeYears = (age: string): number | null => {
  const m = (age || '').match(/(\d+)\s*(y|yr|yrs|year|years)?/i);
  if (!m) return null;
  if (/m(on)?th|d(ay)?s?\b|w(ee)?k/i.test(age) && !/y/i.test(age)) return 0;
  return parseInt(m[1], 10);
};

export const recordVisit = async (patient: PatientDetails): Promise<void> => {
  if (!isSupabaseConfigured || !supabase) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  const s = snapshot;
  const diagnoses = s
    ? [...s.clinical.workingDiagnosis.selected, ...(s.clinical.workingDiagnosis.others ? [s.clinical.workingDiagnosis.others] : [])]
        .map((d) => d.trim())
        .filter(Boolean)
    : [];
  const medicines = s ? s.medications.map((m) => (m.genericName || '').trim().toUpperCase()).filter(Boolean) : [];
  const labDepartments = s ? Array.from(new Set(s.labOrders.map((l) => String(l.department)))) : [];
  try {
    await supabase.rpc('record_visit', {
      _patient_key: patient.uhid || patient.phoneNumber || `anon_${Date.now()}`,
      _visit_date: patient.visitDate || todayISO(),
      _visit_type: patient.visitType,
      _sex: patient.sex || null,
      _age_years: parseAgeYears(patient.age),
      _diagnoses: diagnoses,
      _medicines: medicines,
      _lab_departments: labDepartments,
      _platform: getPlatform(),
    });
    window.dispatchEvent(new Event(VISITS_CHANGED_EVENT));
  } catch (e) {
    console.warn('Could not record visit analytics:', e);
  }
};

export interface VisitRow {
  patient_key: string;
  visit_date: string;
  visit_type: string | null;
  sex: string | null;
  age_years: number | null;
  diagnoses: string[];
  medicines: string[];
  lab_departments: string[];
  pdf_count: number;
}

export const fetchVisits = async (sinceISO: string): Promise<VisitRow[]> => {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('doctor_visits')
    .select('patient_key,visit_date,visit_type,sex,age_years,diagnoses,medicines,lab_departments,pdf_count')
    .gte('visit_date', sinceISO)
    .order('visit_date', { ascending: false })
    .limit(5000);
  if (error) throw error;
  return (data || []) as VisitRow[];
};

export const fetchTodayCount = async (): Promise<number> => {
  if (!supabase) return 0;
  const { count } = await supabase
    .from('doctor_visits')
    .select('id', { count: 'exact', head: true })
    .eq('visit_date', todayISO());
  return count || 0;
};
