export interface DoctorHeader {
  doctorName: string;
  qualifications: string;
  registrationNumber: string;
  clinicName: string;
  clinicAddress: string;
  contactNumber: string;
  opdTimings: string;
  /** Show "Reg. No" (licence number) on the PDFs. Defaults to true. */
  showRegistrationOnPdf?: boolean;
  /** Regional language printed under English on the OPD card. 'none' = English only. Defaults to 'hi'. */
  regionalLanguage?: string;
}

export const DEFAULT_DOCTOR_HEADER: DoctorHeader = {
  doctorName: "Dr. Raghav Wadhwa",
  qualifications: "MBBS, MD",
  registrationNumber: "NMC/DMC-12345",
  clinicName: "OPD Healthcare Clinic",
  clinicAddress: "123 Healthcare Boulevard, Medical District, New Delhi, India",
  contactNumber: "+91 98765 43210",
  opdTimings: "Mon - Sat: 09:00 AM - 01:00 PM, 05:00 PM - 08:00 PM",
  showRegistrationOnPdf: true,
  regionalLanguage: "hi",
};
