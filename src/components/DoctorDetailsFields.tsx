import React from 'react';
import { BadgeCheck, Building2, Stethoscope } from 'lucide-react';
import { DoctorHeader } from '../types/doctor';
import { DEFAULT_REGIONAL_LANGUAGE } from '../data/regionalLanguages';

export const INDIAN_STATES = [
  'Andaman & Nicobar', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra & Nagar Haveli and Daman & Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export interface DoctorDetails {
  doctorName: string;
  degrees: string;
  specialty: string;
  registrationNumber: string;
  showRegistrationOnPdf: boolean;
  clinicName: string;
  clinicAddress: string;
  contactNumber: string;
  opdTimings: string;
  city: string;
  state: string;
}

export const EMPTY_DETAILS: DoctorDetails = {
  doctorName: '',
  degrees: '',
  specialty: '',
  registrationNumber: '',
  showRegistrationOnPdf: true,
  clinicName: '',
  clinicAddress: '',
  contactNumber: '',
  opdTimings: '',
  city: '',
  state: '',
};

/** "MBBS, MD" + "General Medicine" => "MBBS, MD (General Medicine)" */
export const detailsToHeader = (d: DoctorDetails, regionalLanguage = DEFAULT_REGIONAL_LANGUAGE): DoctorHeader => {
  const name = d.doctorName.trim();
  return {
    doctorName: /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`,
    qualifications: `${d.degrees.trim()} (${d.specialty.trim()})`,
    registrationNumber: d.registrationNumber.trim(),
    showRegistrationOnPdf: d.showRegistrationOnPdf,
    clinicName: d.clinicName.trim(),
    clinicAddress: d.clinicAddress.trim(),
    contactNumber: d.contactNumber.trim(),
    opdTimings: d.opdTimings.trim(),
    regionalLanguage,
  };
};

export const headerToDetails = (h: Partial<DoctorHeader> | null | undefined, city = '', state = ''): DoctorDetails => {
  if (!h) return { ...EMPTY_DETAILS, city, state };
  const m = (h.qualifications || '').match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  return {
    doctorName: h.doctorName || '',
    degrees: m ? m[1] : h.qualifications || '',
    specialty: m ? m[2] : '',
    registrationNumber: h.registrationNumber || '',
    showRegistrationOnPdf: h.showRegistrationOnPdf !== false,
    clinicName: h.clinicName || '',
    clinicAddress: h.clinicAddress || '',
    contactNumber: h.contactNumber || '',
    opdTimings: h.opdTimings || '',
    city,
    state,
  };
};

/** True when every detail the admin verifies is present */
export const isHeaderComplete = (h: Partial<DoctorHeader> | null | undefined) =>
  Boolean(
    h &&
      [h.doctorName, h.qualifications, h.registrationNumber, h.clinicName, h.clinicAddress, h.contactNumber, h.opdTimings].every(
        (v) => typeof v === 'string' && v.trim() !== ''
      )
  );

export const validateDetails = (d: DoctorDetails): string | null => {
  const missing: string[] = [];
  if (!d.doctorName.trim()) missing.push('full name');
  if (!d.degrees.trim()) missing.push('qualifications');
  if (!d.specialty.trim()) missing.push('subject / specialty');
  if (!d.registrationNumber.trim()) missing.push('licence (registration) number');
  if (!d.clinicName.trim()) missing.push('clinic name');
  if (!d.clinicAddress.trim()) missing.push('clinic address');
  if (!d.contactNumber.trim()) missing.push('contact number');
  if (!d.opdTimings.trim()) missing.push('OPD timings');
  if (!d.state) missing.push('state');
  if (missing.length) return `Please add your ${missing.join(', ')}.`;
  const digits = d.contactNumber.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) return 'Enter a valid contact number (10-digit mobile or landline with STD code).';
  if (d.registrationNumber.trim().length < 4) return 'Enter your full licence / registration number as issued by your medical council.';
  return null;
};

const Label: React.FC<{ children: React.ReactNode; hint?: string; optional?: boolean }> = ({ children, hint, optional }) => (
  <label className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
    <span>
      {children} {!optional && <span className="text-red-500">*</span>}
    </span>
    {hint && <span className="font-normal text-slate-400">{hint}</span>}
  </label>
);

const Heading: React.FC<{ icon: React.ReactNode; title: string; sub: string }> = ({ icon, title, sub }) => (
  <div className="flex items-center gap-3 pt-1">
    <span className="w-9 h-9 shrink-0 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">{icon}</span>
    <div className="min-w-0">
      <p className="text-sm font-bold text-slate-900 leading-tight">{title}</p>
      <p className="text-xs text-slate-500 leading-tight mt-0.5">{sub}</p>
    </div>
  </div>
);

export const DoctorDetailsFields: React.FC<{
  value: DoctorDetails;
  onChange: (d: DoctorDetails) => void;
  lockLicence?: boolean;
}> = ({ value, onChange, lockLicence }) => {
  const set = <K extends keyof DoctorDetails>(k: K, v: DoctorDetails[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-5">
      <Heading icon={<Stethoscope className="w-[18px] h-[18px]" />} title="Doctor details" sub="Exactly as on your medical council registration" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="sm:col-span-2">
          <Label>Full name</Label>
          <input className="field" value={value.doctorName} onChange={(e) => set('doctorName', e.target.value)} placeholder="Dr. Raghav Wadhwa" autoComplete="name" />
        </div>
        <div>
          <Label>Qualifications</Label>
          <input className="field" value={value.degrees} onChange={(e) => set('degrees', e.target.value)} placeholder="MBBS, MD" />
        </div>
        <div>
          <Label>Subject / specialty</Label>
          <input className="field" value={value.specialty} onChange={(e) => set('specialty', e.target.value)} placeholder="General Medicine" />
        </div>
        <div className="sm:col-span-2">
          <Label hint={lockLicence ? 'Verified · contact admin to change' : 'NMC / State Medical Council'}>Licence (registration) no.</Label>
          <input
            className="field disabled:bg-slate-50 disabled:text-slate-500"
            value={value.registrationNumber}
            onChange={(e) => set('registrationNumber', e.target.value)}
            placeholder="e.g. DMC/R/12345"
            disabled={lockLicence}
          />
          <button
            type="button"
            role="switch"
            aria-checked={value.showRegistrationOnPdf}
            onClick={() => set('showRegistrationOnPdf', !value.showRegistrationOnPdf)}
            className="mt-2.5 w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left"
          >
            <span className="flex items-center gap-2 text-sm text-slate-700">
              <BadgeCheck className="w-4 h-4 text-brand-600 shrink-0" />
              Show licence no. on PDFs
            </span>
            <span className={`relative w-10 h-6 shrink-0 rounded-full transition-colors ${value.showRegistrationOnPdf ? 'bg-brand-700' : 'bg-slate-300'}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value.showRegistrationOnPdf ? 'translate-x-4' : ''}`} />
            </span>
          </button>
        </div>
      </div>

      <Heading icon={<Building2 className="w-[18px] h-[18px]" />} title="Clinic details" sub="Printed on the header of every OPD sheet" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="sm:col-span-2">
          <Label>Clinic / hospital name</Label>
          <input className="field" value={value.clinicName} onChange={(e) => set('clinicName', e.target.value)} placeholder="Wadhwa Clinic" />
        </div>
        <div className="sm:col-span-2">
          <Label>Clinic address</Label>
          <textarea
            className="field !h-auto py-2.5 resize-none"
            rows={2}
            value={value.clinicAddress}
            onChange={(e) => set('clinicAddress', e.target.value)}
            placeholder="Shop 12, Sector 15 Market, Rohini, New Delhi - 110085"
          />
        </div>
        <div>
          <Label optional hint="Optional">City</Label>
          <input className="field" value={value.city} onChange={(e) => set('city', e.target.value)} placeholder="New Delhi" />
        </div>
        <div>
          <Label>State</Label>
          <select className="field" value={value.state} onChange={(e) => set('state', e.target.value)}>
            <option value="">Select state</option>
            {INDIAN_STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <Label>Contact no.</Label>
          <input className="field" type="tel" inputMode="tel" value={value.contactNumber} onChange={(e) => set('contactNumber', e.target.value)} placeholder="+91 98765 43210" autoComplete="tel" />
        </div>
        <div>
          <Label>OPD timings</Label>
          <input className="field" value={value.opdTimings} onChange={(e) => set('opdTimings', e.target.value)} placeholder="Mon–Sat 9 AM–1 PM, 5–8 PM" />
        </div>
      </div>
    </div>
  );
};
