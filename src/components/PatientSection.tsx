import React, { useState } from 'react';
import { User, Phone, MapPin, AlertCircle, Search, RefreshCw, Briefcase, Hash, Calendar, Baby } from 'lucide-react';
import { PatientDetails } from '../types/patient';
import { lookupPatientByPhone, generateNextUhid } from '../utils/storage';
import { calculateNaegeleEdd, calculateGestationalAge } from '../utils/obstetric';

interface PatientSectionProps {
  patient: PatientDetails;
  onChange: (patient: PatientDetails) => void;
  onClear: () => void;
}

export const PatientSection: React.FC<PatientSectionProps> = ({
  patient,
  onChange,
  onClear,
}) => {
  const [isSearchingPhone, setIsSearchingPhone] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    onChange({
      ...patient,
      [name]: value,
    });
  };

  const handleLmpChange = (val: string) => {
    const calculatedEdd = calculateNaegeleEdd(val);
    onChange({
      ...patient,
      lmp: val,
      // Auto-populate EDD via Naegele's rule if EDD is empty or currently matches previous auto-calc
      edd: calculatedEdd || patient.edd || '',
    });
  };

  const handlePregnancyToggle = (isPreg: 'Yes' | 'No') => {
    onChange({
      ...patient,
      isPregnant: isPreg,
      // If toggled to No, retain or leave fields
    });
  };

  const handlePhoneBlur = async () => {
    if (!patient.phoneNumber || patient.phoneNumber.length < 5) return;
    setIsSearchingPhone(true);
    setLookupMessage(null);
    try {
      const match = await lookupPatientByPhone(patient.phoneNumber);
      if (match) {
        onChange({
          ...patient,
          id: match.id,
          uhid: match.uhid || patient.uhid || generateNextUhid(),
          fullName: match.fullName,
          age: match.age,
          sex: match.sex,
          isPregnant: match.isPregnant || 'No',
          lmp: match.lmp || '',
          llmp: match.llmp || '',
          edd: match.edd || '',
          sedd: match.sedd || '',
          occupation: match.occupation || '',
          address: match.address,
          knownAllergies: match.knownAllergies || 'NKDA',
          visitType: 'Follow-up',
        });
        setLookupMessage(`Returning patient found: ${match.fullName} (${match.uhid || 'UHID Attached'})`);
      }
    } finally {
      setIsSearchingPhone(false);
    }
  };

  const isFemale = patient.sex === 'Female';
  const isPregnant = patient.isPregnant === 'Yes' || patient.isPregnant === true;
  const gestationalAge = patient.lmp ? calculateGestationalAge(patient.lmp, patient.visitDate) : '';

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#f1fbfd] text-[#013c44] flex items-center justify-center font-bold text-xs border border-[#d1f0f4]">
            1
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Patient Particulars & Demographics
            </h2>
            <p className="text-[11px] text-slate-500">
              Indian Medico-Legal standard particulars (UHID, Age/Sex, Occupation, Phone, Address, Allergies)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* UHID Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f1fbfd] border border-[#d1f0f4] text-[#013c44]">
            <Hash className="w-3.5 h-3.5 opacity-70" />
            <span className="text-[11px] font-mono font-bold tracking-wide">
              {patient.uhid || 'UHID-2026-0001'}
            </span>
          </div>

          <button
            onClick={onClear}
            type="button"
            className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            title="Reset patient form and generate new UHID"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>New Patient</span>
          </button>
        </div>
      </div>

      {lookupMessage && (
        <div className="text-xs px-3 py-2 bg-teal-50 text-teal-900 border border-teal-200 rounded-lg flex items-center gap-2 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
          {lookupMessage}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
        {/* Phone Number with lookup */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3 text-[#4ba09f]" /> Phone Number (Auto-Lookup)
            </span>
            {isSearchingPhone && (
              <span className="text-[10px] text-[#013c44] flex items-center gap-1">
                <Search className="w-3 h-3 animate-spin" /> Looking up...
              </span>
            )}
          </label>
          <input
            type="tel"
            name="phoneNumber"
            value={patient.phoneNumber}
            onChange={handleInputChange}
            onBlur={handlePhoneBlur}
            placeholder="e.g. 9876543210"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] font-mono bg-white"
          />
        </div>

        {/* Full Name */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <User className="w-3 h-3 text-[#4ba09f]" /> Patient Full Name *
          </label>
          <input
            type="text"
            name="fullName"
            value={patient.fullName}
            onChange={handleInputChange}
            placeholder="e.g. Rajesh Kumar"
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] font-medium bg-white"
          />
        </div>

        {/* Age */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Age (Years) *
          </label>
          <input
            type="number"
            name="age"
            value={patient.age}
            onChange={handleInputChange}
            placeholder="45"
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] bg-white"
          />
        </div>

        {/* Sex */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Sex *
          </label>
          <select
            name="sex"
            value={patient.sex}
            onChange={(e) => {
              const val = e.target.value as any;
              onChange({
                ...patient,
                sex: val,
                isPregnant: val === 'Female' ? patient.isPregnant || 'No' : 'No',
              });
            }}
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] bg-white"
          >
            <option value="">Select</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Pregnancy Selection (Prompted for Female) */}
        {isFemale && (
          <div className="md:col-span-2 animate-in fade-in duration-200">
            <label className="block text-xs font-semibold text-[#013c44] mb-1 flex items-center gap-1">
              <Baby className="w-3.5 h-3.5 text-[#4ba09f]" />
              <span>Patient is pregnant?</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePregnancyToggle('No')}
                className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                  !isPregnant
                    ? 'bg-[#013c44] text-white border-[#013c44] shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                No
              </button>
              <button
                type="button"
                onClick={() => handlePregnancyToggle('Yes')}
                className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                  isPregnant
                    ? 'bg-[#013c44] text-white border-[#013c44] shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-[#f1fbfd]'
                }`}
              >
                Yes (Antenatal)
              </button>
            </div>
          </div>
        )}

        {/* Occupation */}
        <div className={isFemale ? 'md:col-span-2' : 'md:col-span-2'}>
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <Briefcase className="w-3 h-3 text-[#4ba09f]" /> Occupation
          </label>
          <input
            type="text"
            name="occupation"
            value={patient.occupation || ''}
            onChange={handleInputChange}
            placeholder="e.g. Teacher, Civil Engineer, Homemaker"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] bg-white"
          />
        </div>

        {/* Visit Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Consultation Date
          </label>
          <input
            type="date"
            name="visitDate"
            value={patient.visitDate}
            onChange={handleInputChange}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] bg-white"
          />
        </div>

        {/* Visit Type */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Visit Type
          </label>
          <select
            name="visitType"
            value={patient.visitType}
            onChange={handleInputChange}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] bg-white font-medium"
          >
            <option value="New">New Visit</option>
            <option value="Follow-up">Follow-up</option>
          </select>
        </div>

        {/* Address */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#4ba09f]" /> Patient Address *
          </label>
          <input
            type="text"
            name="address"
            value={patient.address}
            onChange={handleInputChange}
            placeholder="e.g. Sector 15, Rohini, New Delhi"
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] bg-white"
          />
        </div>

        {/* Known Drug Allergies */}
        <div className="md:col-span-6">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-[#013c44]" />
              <span>Known Drug Allergies (NKDA or specific drugs)</span>
            </label>
            <span className="text-[11px] text-slate-500">
              Indian Medico-legal rule: explicitly mention &quot;NKDA&quot; if none
            </span>
          </div>
          <input
            type="text"
            name="knownAllergies"
            value={patient.knownAllergies}
            onChange={handleInputChange}
            placeholder="NKDA (No Known Drug Allergies) or e.g. Penicillin, Sulfa"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] bg-white"
          />
        </div>
      </div>

      {/* Obstetric / Antenatal Details Card (When isPregnant is Yes) */}
      {isPregnant && (
        <div className="p-4 rounded-xl border border-[#d1f0f4] bg-[#f1fbfd]/70 space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-[#d1f0f4] pb-2">
            <div className="flex items-center gap-2">
              <Baby className="w-4 h-4 text-[#013c44]" />
              <span className="text-xs font-bold text-[#013c44] uppercase tracking-wider">
                Obstetric / Antenatal Record (ANC)
              </span>
            </div>
            {gestationalAge && (
              <span className="text-[11px] font-bold text-[#013c44] px-2.5 py-0.5 rounded-full bg-white border border-[#d1f0f4] shadow-2xs">
                POG: {gestationalAge}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {/* LMP with Naegele auto-calc */}
            <div>
              <label className="block text-[11px] font-bold text-[#013c44] uppercase tracking-wider mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#4ba09f]" />
                <span>LMP *</span>
              </label>
              <input
                type="text"
                name="lmp"
                value={patient.lmp || ''}
                onChange={(e) => handleLmpChange(e.target.value)}
                placeholder="e.g. 2026-11-15 or 15/11/2026"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] font-medium bg-white text-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Last Menstrual Period
              </span>
            </div>

            {/* LLMP (Optional) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#4ba09f]" />
                <span>LLMP (Optional)</span>
              </label>
              <input
                type="text"
                name="llmp"
                value={patient.llmp || ''}
                onChange={handleInputChange}
                placeholder="Can be left empty"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] font-medium bg-white text-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Previous Last Period
              </span>
            </div>

            {/* EDD (Auto-calculated via Naegele's rule, editable) */}
            <div>
              <label className="block text-[11px] font-bold text-[#013c44] uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>EDD (Naegele&apos;s)</span>
                <span className="text-[9px] text-[#4ba09f] font-semibold lowercase">Auto-calc</span>
              </label>
              <input
                type="text"
                name="edd"
                value={patient.edd || ''}
                onChange={handleInputChange}
                placeholder="Auto-calculated from LMP"
                className="w-full px-3 py-2 text-xs border border-[#4ba09f]/60 bg-white rounded-lg focus:ring-2 focus:ring-[#4ba09f] font-bold text-[#013c44]"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                LMP + 7d − 3m + 1y (editable)
              </span>
            </div>

            {/* SEDD (Scan EDD) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                SEDD (Scan EDD)
              </label>
              <input
                type="text"
                name="sedd"
                value={patient.sedd || ''}
                onChange={handleInputChange}
                placeholder="e.g. 24 Aug 2027"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4ba09f] font-medium bg-white text-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                USG / Sonographic EDD
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
