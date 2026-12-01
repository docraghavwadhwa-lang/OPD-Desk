export interface PatientDetails {
  id?: string;
  uhid?: string;
  fullName: string;
  dob?: string;
  age: string;
  sex: 'Male' | 'Female' | 'Other' | '';
  lmp?: string;
  isPregnant?: 'Yes' | 'No' | boolean;
  llmp?: string;
  edd?: string;
  sedd?: string;
  occupation?: string;
  phoneNumber: string;
  address: string;
  visitDate: string;
  visitTime?: string;
  visitType: 'New' | 'Follow-up';
  knownAllergies: string;
}

export interface PatientRecord extends PatientDetails {
  id: string;
  lastVisitDate: string;
  visitCount: number;
}
