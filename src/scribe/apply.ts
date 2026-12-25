import type { PatientDetails } from '../types/patient';
import type { ClinicalWorkflowState, MicroHopi } from '../types/clinical';
import type { MedicationItem } from '../types/prescription';
import type { LabOrderItem } from '../types/labs';
import type { AdviceDetails } from '../types';
import { COMMON_COMPLAINTS } from '../data/clinicalPresets';
import { LAB_CATALOGUE } from '../data/labCatalogue';
import { BILINGUAL_ADVICE_PRESETS } from '../data/bilingualAdvice';
import type { ScribeVisit } from './types';

export interface VisitForm {
  patient: PatientDetails;
  clinical: ClinicalWorkflowState;
  medications: MedicationItem[];
  labOrders: LabOrderItem[];
  advice: AdviceDetails;
}

export const DEFAULT_FOLLOW_UP = 'Review after 3 days, or SOS if symptoms worsen';

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const same = (a: string, b: string) => norm(a) === norm(b);
const blank = (s?: string | null) => !s || !s.trim();
const uid = (p: string) => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Merges what the AI heard into the visit sheet without ever overwriting the doctor:
 * - only empty fields are filled and only missing list items are added;
 * - every item is applied once (`applied` remembers it), so anything the doctor
 *   deletes or edits stays that way when the live scribe refreshes.
 */
export function applyScribeVisit(form: VisitForm, v: ScribeVisit, applied: Set<string>): { form: VisitForm; changes: string[] } {
  const changes: string[] = [];
  const once = (key: string, label: string, fn: () => boolean | void) => {
    if (applied.has(key)) return;
    if (fn() !== false) {
      applied.add(key);
      changes.push(label);
    }
  };

  // ---------- Patient ----------
  const patient = { ...form.patient };
  const p = v.patient;
  if (!blank(p.fullName)) once('pt:name', 'Patient name', () => (blank(patient.fullName) ? void (patient.fullName = p.fullName.trim()) : false));
  if (!blank(p.ageYears))
    once('pt:age', 'Age', () => {
      if (!blank(patient.age) || !blank(patient.dob)) return false;
      patient.age = /^\d+$/.test(p.ageYears.trim()) ? `${p.ageYears.trim()} Y` : p.ageYears.trim();
    });
  if (p.sex) once('pt:sex', 'Sex', () => (patient.sex ? false : void (patient.sex = p.sex)));
  if (!blank(p.occupation)) once('pt:occ', 'Occupation', () => (blank(patient.occupation) ? void (patient.occupation = p.occupation.trim()) : false));
  if (!blank(p.address)) once('pt:addr', 'Address', () => (blank(patient.address) ? void (patient.address = p.address.trim()) : false));
  if (!blank(p.knownAllergies))
    once('pt:allergy', 'Allergies', () => {
      const cur = (patient.knownAllergies || '').trim();
      if (cur && cur.toUpperCase() !== 'NKDA') return false;
      if (same(cur, p.knownAllergies)) return false;
      patient.knownAllergies = p.knownAllergies.trim();
    });
  if (p.isPregnant === 'Yes' && patient.sex !== 'Male')
    once('pt:preg', 'Pregnancy', () => (patient.isPregnant === 'Yes' || patient.isPregnant === true ? false : void (patient.isPregnant = 'Yes')));

  // ---------- Complaints + micro-HOPI ----------
  let clinical: ClinicalWorkflowState = {
    ...form.clinical,
    chiefComplaints: [...form.clinical.chiefComplaints],
    microHopi: { ...form.clinical.microHopi },
    pertinentHistory: { ...form.clinical.pertinentHistory },
    customPertinentItems: [...form.clinical.customPertinentItems],
    pastHistory: { ...form.clinical.pastHistory, selected: [...form.clinical.pastHistory.selected] },
    familyHistory: { ...form.clinical.familyHistory, selected: [...form.clinical.familyHistory.selected] },
    vitalsAndExam: { ...form.clinical.vitalsAndExam },
    workingDiagnosis: { ...form.clinical.workingDiagnosis, selected: [...form.clinical.workingDiagnosis.selected] },
  };

  for (const c of v.chiefComplaints) {
    if (blank(c.name)) continue;
    const preset = COMMON_COMPLAINTS.find((x) => same(x.name, c.name));
    const name = preset?.name || c.name.trim();
    once(`cc:${norm(name)}`, `Complaint: ${name}`, () => {
      if (clinical.chiefComplaints.some((x) => same(x.name, name))) return false;
      clinical.chiefComplaints.push({ id: uid('cc'), name, isCustom: !preset });
    });
    const existing = clinical.chiefComplaints.find((x) => same(x.name, name));
    if (!existing) continue;
    const key = existing.name;
    const prev = clinical.microHopi[key] as MicroHopi | undefined;
    const hopi: MicroHopi = prev
      ? { ...prev }
      : { complaintName: key, duration: '', onsetCourse: '', aggravating: '', relieving: '', others: '' };
    (['duration', 'onsetCourse', 'aggravating', 'relieving', 'others'] as const).forEach((f) => {
      if (blank(c[f])) return;
      once(`hopi:${norm(key)}:${f}`, `${key}: ${f === 'onsetCourse' ? 'onset' : f}`, () =>
        blank(hopi[f]) ? void (hopi[f] = c[f].trim()) : false
      );
    });
    clinical.microHopi[key] = hopi;
  }

  // ---------- Pertinent +/- history ----------
  const suggested = clinical.chiefComplaints.flatMap(
    (c) => COMMON_COMPLAINTS.find((x) => same(x.name, c.name))?.suggestedPertinent || []
  );
  for (const h of v.pertinentHistory) {
    if (blank(h.label)) continue;
    const label = suggested.find((s) => same(s, h.label)) || clinical.customPertinentItems.find((s) => same(s, h.label)) || h.label.trim();
    once(`ph:${norm(label)}`, `History: ${label} (${h.status === 'yes' ? '+' : '−'})`, () => {
      const cur = clinical.pertinentHistory[label];
      if (cur === 'yes' || cur === 'no') return false;
      if (!suggested.includes(label) && !clinical.customPertinentItems.includes(label)) clinical.customPertinentItems.push(label);
      clinical.pertinentHistory[label] = h.status;
    });
  }

  // ---------- Past / family history, diagnosis ----------
  const mergeList = (
    target: { selected: string[]; others: string },
    incoming: { selected: string[]; others: string },
    prefix: string,
    label: string
  ) => {
    incoming.selected.forEach((s) => {
      if (blank(s)) return;
      once(`${prefix}:${norm(s)}`, `${label}: ${s}`, () =>
        target.selected.some((x) => same(x, s)) ? false : void target.selected.push(s.trim())
      );
    });
    if (!blank(incoming.others))
      once(`${prefix}:others:${norm(incoming.others)}`, `${label}: ${incoming.others}`, () => {
        if (norm(target.others).includes(norm(incoming.others))) return false;
        target.others = blank(target.others) ? incoming.others.trim() : `${target.others.trim()}; ${incoming.others.trim()}`;
      });
  };
  mergeList(clinical.pastHistory, v.pastHistory, 'past', 'Past history');
  mergeList(clinical.familyHistory, v.familyHistory, 'fam', 'Family history');
  mergeList(clinical.workingDiagnosis, v.diagnosis, 'dx', 'Diagnosis');

  // ---------- Vitals + exam ----------
  const ve = clinical.vitalsAndExam;
  const vit: [keyof typeof ve, string, string][] = [
    ['bp', v.vitals.bp, 'BP'],
    ['pulse', v.vitals.pulse, 'Pulse'],
    ['temp', v.vitals.temp, 'Temperature'],
    ['spo2', v.vitals.spo2, 'SpO₂'],
    ['rr', v.vitals.rr, 'Resp. rate'],
    ['weight', v.vitals.weightKg, 'Weight'],
    ['height', v.vitals.heightCm, 'Height'],
    ['generalExamNotes', v.exam.generalExamNotes, 'General exam'],
    ['cvs', v.exam.cvs, 'CVS'],
    ['rs', v.exam.rs, 'RS'],
    ['pa', v.exam.pa, 'P/A'],
    ['cns', v.exam.cns, 'CNS'],
    ['examOthers', v.exam.examOthers, 'Other exam'],
  ];
  vit.forEach(([field, value, label]) => {
    if (blank(value)) return;
    once(`ve:${field}`, label, () => (blank(ve[field] as string) ? void ((ve as any)[field] = value.trim()) : false));
  });
  if (v.vitals.tempUnit && !blank(v.vitals.temp)) ve.tempUnit = v.vitals.tempUnit;
  if (v.exam.generalExamStatus === 'Abnormal')
    once('ve:status', 'General exam: abnormal', () => (ve.generalExamStatus === 'Abnormal' ? false : void (ve.generalExamStatus = 'Abnormal')));
  const wt = parseFloat(ve.weight);
  const ht = parseFloat(ve.height) / 100;
  if (wt > 0 && ht > 0 && blank(ve.bmi)) ve.bmi = (wt / (ht * ht)).toFixed(1);

  // ---------- Remarks ----------
  if (!blank(v.remarks) && clinical.remarks)
    once('remarks', "Doctor's remarks", () =>
      blank(clinical.remarks!.content) ? void (clinical.remarks = { ...clinical.remarks!, content: v.remarks.trim() }) : false
    );

  // ---------- Medicines ----------
  const medications = [...form.medications];
  for (const m of v.medications) {
    if (blank(m.genericName)) continue;
    const generic = m.genericName.trim().toUpperCase();
    once(`med:${generic}`, `Medicine: ${generic}`, () => {
      if (medications.some((x) => same(x.genericName, generic))) return false;
      medications.push({
        id: uid('med'),
        genericName: generic,
        brandName: m.brandName.trim() || undefined,
        dosageForm: m.dosageForm || 'Tab',
        strength: m.strength.trim(),
        dose: m.dose.trim(),
        frequency: m.frequency.trim(),
        timing: m.timing.trim(),
        duration: m.duration.trim(),
        totalQuantity: m.totalQuantity.trim(),
        instructions: m.instructions.trim() || undefined,
      });
    });
  }

  // ---------- Lab orders ----------
  const labOrders = [...form.labOrders];
  for (const t of v.labTests) {
    if (blank(t.testName)) continue;
    let dept = t.department;
    let category = 'Others';
    let name = t.testName.trim();
    for (const d of LAB_CATALOGUE)
      for (const c of d.categories) {
        const hit = c.tests.find((x) => same(x, name));
        if (hit) {
          dept = d.department;
          category = c.name;
          name = hit;
        }
      }
    once(`lab:${norm(name)}`, `Lab: ${name}`, () => {
      if (labOrders.some((x) => same(x.testName, name))) return false;
      labOrders.push({ id: uid('lab'), department: dept, category, testName: name });
    });
  }

  // ---------- Advice + follow-up ----------
  const advice = { ...form.advice, generalAdvice: [...form.advice.generalAdvice], redFlags: [...form.advice.redFlags] };
  const ids = new Set(BILINGUAL_ADVICE_PRESETS.map((a) => a.id));
  const textOf = (id: string) => BILINGUAL_ADVICE_PRESETS.find((a) => a.id === id)?.english || id;
  v.advice.generalAdviceIds.forEach((id) => {
    if (!ids.has(id)) return;
    once(`adv:${id}`, `Advice: ${textOf(id)}`, () => (advice.generalAdvice.includes(id) ? false : void advice.generalAdvice.push(id)));
  });
  v.advice.redFlagIds.forEach((id) => {
    if (!ids.has(id)) return;
    once(`rf:${id}`, `Red flag: ${textOf(id)}`, () => (advice.redFlags.includes(id) ? false : void advice.redFlags.push(id)));
  });
  if (!blank(v.advice.customAdvice))
    once(`adv:custom:${norm(v.advice.customAdvice)}`, 'Advice (custom)', () => {
      if (norm(advice.customAdvice).includes(norm(v.advice.customAdvice))) return false;
      advice.customAdvice = blank(advice.customAdvice) ? v.advice.customAdvice.trim() : `${advice.customAdvice.trim()}\n${v.advice.customAdvice.trim()}`;
    });
  if (!blank(v.advice.followUp))
    once('followup', `Follow-up: ${v.advice.followUp}`, () => {
      if (!blank(advice.followUp) && advice.followUp !== DEFAULT_FOLLOW_UP) return false;
      advice.followUp = v.advice.followUp.trim();
    });

  return { form: { patient, clinical, medications, labOrders, advice }, changes };
}
