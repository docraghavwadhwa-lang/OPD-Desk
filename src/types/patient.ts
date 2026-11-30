export interface PatientDetails {
  id?: string;
  fullName: string;
  age: string;
  sex: 'Male' | 'Female' | 'Other' | '';
  phoneNumber: string;
  address: string;
  visitDate: string;
  visitType: 'New' | 'Follow-up';
  knownAllergies: string;
}

export interface PatientRecord extends PatientDetails {
  id: string;
  lastVisitDate: string;
  visitCount: number;
}
