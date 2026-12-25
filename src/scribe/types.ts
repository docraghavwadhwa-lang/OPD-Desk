import type { DosageForm } from '../types/prescription';
import type { LabDepartment } from '../types/labs';

export type ScribeLanguage = 'en' | 'hi';

/** What the AI returns: exactly the shape of the OPD visit sheet. "" or [] = not mentioned. */
export interface ScribeVisit {
  patient: {
    fullName: string;
    ageYears: string;
    sex: 'Male' | 'Female' | 'Other' | '';
    occupation: string;
    address: string;
    knownAllergies: string;
    isPregnant: 'Yes' | 'No' | '';
  };
  chiefComplaints: {
    name: string;
    duration: string;
    onsetCourse: string;
    aggravating: string;
    relieving: string;
    others: string;
  }[];
  pertinentHistory: { label: string; status: 'yes' | 'no' }[];
  pastHistory: { selected: string[]; others: string };
  familyHistory: { selected: string[]; others: string };
  vitals: { bp: string; pulse: string; temp: string; tempUnit: '°F' | '°C' | ''; spo2: string; rr: string; weightKg: string; heightCm: string };
  exam: {
    generalExamStatus: 'Normal' | 'Abnormal' | '';
    generalExamNotes: string;
    cvs: string;
    rs: string;
    pa: string;
    cns: string;
    examOthers: string;
  };
  diagnosis: { selected: string[]; others: string };
  medications: {
    genericName: string;
    brandName: string;
    dosageForm: DosageForm;
    strength: string;
    dose: string;
    frequency: string;
    timing: string;
    duration: string;
    totalQuantity: string;
    instructions: string;
  }[];
  labTests: { testName: string; department: LabDepartment }[];
  advice: { generalAdviceIds: string[]; redFlagIds: string[]; customAdvice: string; followUp: string };
  remarks: string;
}
