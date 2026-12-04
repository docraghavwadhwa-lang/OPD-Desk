import React, { useState } from 'react';
import { User, Phone, MapPin, AlertCircle, Search, RefreshCw, Briefcase, Hash, Calendar, Baby, Clock } from 'lucide-react';
import { PatientDetails } from '../types/patient';
import { lookupPatientByPhone, generateNextUhid } from '../utils/storage';
import { calculateNaegeleEdd, calculateGestationalAge } from '../utils/obstetric';
import { calculateExactAge, getCurrentTime24, getApproximateDobFromYears } from '../utils/age';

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
  const [showApproxAgeInput, setShowApproxAgeInput] = useState(false);
  const [approxAgeYears, setApproxAgeYears] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    onChange({
      ...patient,
      [name]: value,
    });
  };

  const handleDobChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dobVal = e.target.value;
    const exactAge = calculateExactAge(dobVal, patient.visitDate);
    onChange({
      ...patient,
      dob: dobVal,
      age: exactAge ? exactAge.formatted : '',
    });
  };

  const handleVisitDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dateVal = e.target.value;
    const exactAge = patient.dob ? calculateExactAge(patient.dob, dateVal) : null;
    onChange({
      ...patient,
      visitDate: dateVal,
      age: exactAge ? exactAge.formatted : patient.age,
    });
  };

  const handleApproxAgeSubmit = () => {
    const yrs = parseInt(approxAgeYears, 10);
    if (!isNaN(yrs) && yrs >= 0) {
      const approxDob = getApproximateDobFromYears(yrs, patient.visitDate);
      const exactAge = calculateExactAge(approxDob, patient.visitDate);
      onChange({
        ...patient,
        dob: approxDob,
        age: exactAge ? exactAge.formatted : `${yrs} Y`,
      });
      setShowApproxAgeInput(false);
      setApproxAgeYears('');
    }
  };

  const handleLmpChange = (val: string) => {
    const calculatedEdd = calculateNaegeleEdd(val);
    onChange({
      ...patient,
      lmp: val,
      edd: calculatedEdd || patient.edd || '',
    });
  };

  const handlePregnancyToggle = (isPreg: 'Yes' | 'No') => {
    onChange({
      ...patient,
      isPregnant: isPreg,
    });
  };

  const handlePhoneBlur = async () => {
    if (!patient.phoneNumber || patient.phoneNumber.length < 5) return;
    setIsSearchingPhone(true);
    setLookupMessage(null);
    try {
      const match = await lookupPatientByPhone(patient.phoneNumber);
      if (match) {
        // If match has dob, calculate exact age relative to current consultation date
        const computedAge = match.dob
          ? calculateExactAge(match.dob, patient.visitDate)?.formatted || match.age
          : match.age;

        onChange({
          ...patient,
          id: match.id,
          uhid: match.uhid || patient.uhid || generateNextUhid(),
          fullName: match.fullName,
          dob: match.dob || '',
          age: computedAge,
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
          visitTime: patient.visitTime || getCurrentTime24(),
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

  // Exact age string to display
  const exactAgeDisplay = (() => {
    if (patient.dob) {
      const calc = calculateExactAge(patient.dob, patient.visitDate);
      if (calc?.formatted) return calc.formatted;
    }
    return patient.age || '';
  })();

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold text-xs border border-[#e0e7ff]">
            1
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Patient Particulars & Demographics
            </h2>
            <p className="text-[11px] text-slate-500">
              Indian Medico-Legal standard particulars (UHID, DOB / Exact Age, Sex, Occupation, Phone, Address, Allergies)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* UHID Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#eef2ff] border border-[#e0e7ff] text-[#3730a3]">
            <Hash className="w-3.5 h-3.5 opacity-70" />
            <span className="text-[11px] font-mono font-bold tracking-wide whitespace-nowrap">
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
            <span className="whitespace-nowrap">New Patient</span>
          </button>
        </div>
      </div>

      {lookupMessage && (
        <div className="text-xs px-3 py-2 bg-teal-50 text-teal-900 border border-teal-200 rounded-lg flex items-center gap-2 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
          {lookupMessage}
        </div>
      )}

      {/* Grid Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 xl:grid-cols-3 2xl:grid-cols-6 gap-3">
        {/* Phone Number with lookup */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3 text-[#818cf8]" /> Phone Number (Auto-Lookup)
            </span>
            {isSearchingPhone && (
              <span className="text-[10px] text-[#3730a3] flex items-center gap-1">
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
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-mono bg-white"
          />
        </div>

        {/* Full Name */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <User className="w-3 h-3 text-[#818cf8]" /> Patient Full Name *
          </label>
          <input
            type="text"
            name="fullName"
            value={patient.fullName}
            onChange={handleInputChange}
            placeholder="e.g. Rajesh Kumar"
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-medium bg-white"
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
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white font-medium"
          >
            <option value="">Select</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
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
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white font-medium"
          >
            <option value="New">New Visit</option>
            <option value="Follow-up">Follow-up</option>
          </select>
        </div>

        {/* Date of Birth (DOB) - Primary Input */}
        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-[#818cf8]" />
              <span>Date of Birth (DOB) *</span>
            </label>
            <button
              type="button"
              onClick={() => setShowApproxAgeInput(!showApproxAgeInput)}
              className="text-[10px] text-[#3730a3] hover:text-[#818cf8] underline"
            >
              {showApproxAgeInput ? 'Hide approx age' : 'Enter approx age'}
            </button>
          </div>

          {showApproxAgeInput ? (
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={approxAgeYears}
                onChange={(e) => setApproxAgeYears(e.target.value)}
                placeholder="Age in years (e.g. 45)"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white"
                onKeyDown={(e) => e.key === 'Enter' && handleApproxAgeSubmit()}
              />
              <button
                type="button"
                onClick={handleApproxAgeSubmit}
                className="px-2.5 py-1.5 text-xs font-bold bg-[#3730a3] text-white rounded-lg hover:bg-[#312e81] whitespace-nowrap"
              >
                Set DOB
              </button>
            </div>
          ) : (
            <input
              type="date"
              name="dob"
              value={patient.dob || ''}
              onChange={handleDobChange}
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-medium bg-white text-slate-900"
            />
          )}
        </div>

        {/* Calculated Exact Age (Years, Months, Days) */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#3730a3] mb-1 flex items-center justify-between">
            <span>Exact Age (Auto-Calculated)</span>
            <span className="text-[9.5px] text-[#818cf8] font-mono uppercase">Y · M · D</span>
          </label>
          <div className="w-full px-3 py-2 text-sm border border-[#e0e7ff] bg-[#eef2ff] rounded-lg font-bold text-[#3730a3] flex items-center justify-between select-text min-h-[38px]">
            <span className="truncate">
              {exactAgeDisplay || <span className="font-normal text-slate-400 text-xs">Pick DOB to calculate</span>}
            </span>
            {exactAgeDisplay && (
              <span className="text-[10px] font-semibold text-[#818cf8] uppercase tracking-wider shrink-0 ml-1">
                exact
              </span>
            )}
          </div>
        </div>

        {/* Consultation Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-[#818cf8]" /> Date
          </label>
          <input
            type="date"
            name="visitDate"
            value={patient.visitDate}
            onChange={handleVisitDateChange}
            className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white font-medium"
          />
        </div>

        {/* Consultation Time */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#818cf8]" /> Time
            </label>
            <button
              type="button"
              onClick={() => onChange({ ...patient, visitTime: getCurrentTime24() })}
              className="text-[10px] text-[#3730a3] font-semibold hover:underline bg-[#eef2ff] px-1.5 py-0.5 rounded border border-[#e0e7ff]"
              title="Set to current live time with seconds"
            >
              Live / Now
            </button>
          </div>
          <input
            type="time"
            step="1"
            name="visitTime"
            value={patient.visitTime || ''}
            onChange={handleInputChange}
            className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white font-medium"
          />
        </div>

        {/* Pregnancy Selection (Prompted for Female) */}
        {isFemale && (
          <div className="md:col-span-2 animate-in fade-in duration-200">
            <label className="block text-xs font-semibold text-[#3730a3] mb-1 flex items-center gap-1">
              <Baby className="w-3.5 h-3.5 text-[#818cf8]" />
              <span>Patient is pregnant?</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePregnancyToggle('No')}
                className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                  !isPregnant
                    ? 'bg-[#3730a3] text-white border-[#3730a3] shadow-xs'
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
                    ? 'bg-[#3730a3] text-white border-[#3730a3] shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-[#eef2ff]'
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
            <Briefcase className="w-3 h-3 text-[#818cf8]" /> Occupation
          </label>
          <input
            type="text"
            name="occupation"
            value={patient.occupation || ''}
            onChange={handleInputChange}
            placeholder="e.g. Teacher, Civil Engineer, Homemaker"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white"
          />
        </div>

        {/* Address */}
        <div className={isFemale ? 'md:col-span-2' : 'md:col-span-4 xl:col-span-full 2xl:col-span-4'}>
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#818cf8]" /> Patient Address *
          </label>
          <input
            type="text"
            name="address"
            value={patient.address}
            onChange={handleInputChange}
            placeholder="e.g. Sector 15, Rohini, New Delhi"
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white"
          />
        </div>

        {/* Known Drug Allergies */}
        <div className="md:col-span-6 xl:col-span-full 2xl:col-span-6">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-[#3730a3]" />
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
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white"
          />
        </div>
      </div>

      {/* Obstetric / Antenatal Details Card (When isPregnant is Yes) */}
      {isPregnant && (
        <div className="p-4 rounded-xl border border-[#e0e7ff] bg-[#eef2ff]/70 space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-[#e0e7ff] pb-2">
            <div className="flex items-center gap-2">
              <Baby className="w-4 h-4 text-[#3730a3]" />
              <span className="text-xs font-bold text-[#3730a3] uppercase tracking-wider">
                Obstetric / Antenatal Record (ANC)
              </span>
            </div>
            {gestationalAge && (
              <span className="text-[11px] font-bold text-[#3730a3] px-2.5 py-0.5 rounded-full bg-white border border-[#e0e7ff] shadow-2xs">
                POG: {gestationalAge}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4 gap-3">
            {/* LMP with Naegele auto-calc */}
            <div>
              <label className="block text-[11px] font-bold text-[#3730a3] uppercase tracking-wider mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#818cf8]" />
                <span>LMP *</span>
              </label>
              <input
                type="text"
                name="lmp"
                value={patient.lmp || ''}
                onChange={(e) => handleLmpChange(e.target.value)}
                placeholder="e.g. 2026-11-15 or 15/11/2026"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-medium bg-white text-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Last Menstrual Period
              </span>
            </div>

            {/* LLMP (Optional) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#818cf8]" />
                <span>LLMP (Optional)</span>
              </label>
              <input
                type="text"
                name="llmp"
                value={patient.llmp || ''}
                onChange={handleInputChange}
                placeholder="Can be left empty"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-medium bg-white text-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Previous Last Period
              </span>
            </div>

            {/* EDD (Auto-calculated via Naegele's rule, editable) */}
            <div>
              <label className="block text-[11px] font-bold text-[#3730a3] uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>EDD (Naegele&apos;s)</span>
                <span className="text-[9px] text-[#818cf8] font-semibold lowercase">Auto-calc</span>
              </label>
              <input
                type="text"
                name="edd"
                value={patient.edd || ''}
                onChange={handleInputChange}
                placeholder="Auto-calculated from LMP"
                className="w-full px-3 py-2 text-xs border border-[#818cf8]/60 bg-white rounded-lg focus:ring-2 focus:ring-[#818cf8] font-bold text-[#3730a3]"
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
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-medium bg-white text-slate-900"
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
