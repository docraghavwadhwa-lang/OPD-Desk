export interface ChiefComplaintItem {
  id: string;
  name: string;
  isCustom?: boolean;
}

export interface MicroHopi {
  complaintName: string;
  duration: string;
  onsetCourse: string;
  aggravating: string;
  relieving: string;
  others: string;
}

export interface PertinentHistoryItem {
  id: string;
  label: string;
  status: 'yes' | 'no' | 'unspecified';
}

export interface VitalsAndExam {
  bp: string;
  pulse: string;
  temp: string;
  tempUnit?: '°F' | '°C';
  spo2: string;
  rr: string;
  weight: string;
  height: string;
  bmi: string;
  generalExamStatus: 'Normal' | 'Abnormal' | 'Unspecified';
  generalExamNotes: string;
  cvs: string;
  rs: string;
  pa: string;
  cns: string;
  examOthers: string;
}

export type RemarksPlacement =
  | 'after_complaints'
  | 'after_history'
  | 'after_vitals'
  | 'after_diagnosis'
  | 'after_medications'
  | 'after_labs'
  | 'after_advice';

export interface DoctorRemarks {
  title: string;
  content: string;
  placement: RemarksPlacement;
}

export interface ClinicalWorkflowState {
  chiefComplaints: ChiefComplaintItem[];
  customComplaintInput: string;
  microHopi: Record<string, MicroHopi>;
  pertinentHistory: Record<string, 'yes' | 'no' | 'unspecified'>;
  customPertinentItems: string[];
  pastHistory: {
    selected: string[];
    others: string;
  };
  familyHistory: {
    selected: string[];
    note: string;
    others: string;
  };
  vitalsAndExam: VitalsAndExam;
  workingDiagnosis: {
    selected: string[];
    others: string;
  };
  remarks?: DoctorRemarks;
}
