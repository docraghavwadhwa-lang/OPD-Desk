import React, { useState } from 'react';
import { User, Phone, MapPin, AlertCircle, Search, RefreshCw } from 'lucide-react';
import { PatientDetails } from '../types/patient';
import { lookupPatientByPhone } from '../utils/storage';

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
          fullName: match.fullName,
          age: match.age,
          sex: match.sex,
          address: match.address,
          knownAllergies: match.knownAllergies || 'NKDA',
          visitType: 'Follow-up',
        });
        setLookupMessage(`Returning patient record found: ${match.fullName}`);
      }
    } finally {
      setIsSearchingPhone(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            1
          </div>
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            Patient Demographics & Particulars
          </h2>
          <span className="text-[11px] text-slate-500 font-medium">
            (Required per Indian Medico-Legal Prescription Standards)
          </span>
        </div>

        <button
          onClick={onClear}
          type="button"
          className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 transition-colors"
          title="Reset patient form"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>New Patient</span>
        </button>
      </div>

      {lookupMessage && (
        <div className="text-xs px-3 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg flex items-center gap-2 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          {lookupMessage}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
        {/* Phone Number with quick lookup */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3 text-sky-600" /> Phone Number (Follow-up Lookup)
            </span>
            {isSearchingPhone && (
              <span className="text-[10px] text-sky-600 flex items-center gap-1">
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
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 font-mono"
          />
        </div>

        {/* Full Name */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <User className="w-3 h-3 text-sky-600" /> Patient Full Name *
          </label>
          <input
            type="text"
            name="fullName"
            value={patient.fullName}
            onChange={handleInputChange}
            placeholder="e.g. Rajesh Kumar"
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 font-medium"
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
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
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
            onChange={handleInputChange}
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-white"
          >
            <option value="">Select</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Visit Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Visit Date
          </label>
          <input
            type="date"
            name="visitDate"
            value={patient.visitDate}
            onChange={handleInputChange}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-white"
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
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-white font-medium"
          >
            <option value="New">New Visit</option>
            <option value="Follow-up">Follow-up</option>
          </select>
        </div>

        {/* Address (Mandatory for Indian Prescription Compliance) */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-sky-600" /> Patient Address *
          </label>
          <input
            type="text"
            name="address"
            value={patient.address}
            onChange={handleInputChange}
            placeholder="e.g. H.No 42, Sector 15, Rohini, Delhi"
            required
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
          />
        </div>

        {/* Known Drug Allergies */}
        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 text-rose-600" /> Known Drug Allergies
            </label>
            <button
              type="button"
              onClick={() => onChange({ ...patient, knownAllergies: 'NKDA' })}
              className="text-[10px] text-sky-700 hover:underline font-semibold"
            >
              Set NKDA (No Known Allergies)
            </button>
          </div>
          <input
            type="text"
            name="knownAllergies"
            value={patient.knownAllergies}
            onChange={handleInputChange}
            placeholder="NKDA or specify (e.g. Penicillin, Sulfa)"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
          />
        </div>
      </div>
    </div>
  );
};
