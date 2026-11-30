import React from 'react';
import { Stethoscope, Settings, Languages, Users } from 'lucide-react';
import { DoctorHeader } from '../types/doctor';

interface HeaderProps {
  doctorHeader: DoctorHeader;
  onOpenSettings: () => void;
  onOpenPatientLookup: () => void;
  isBilingual: boolean;
  onToggleBilingual: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  doctorHeader,
  onOpenSettings,
  onOpenPatientLookup,
  isBilingual,
  onToggleBilingual,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand & Clinic Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-md shadow-sky-600/20">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                {doctorHeader.clinicName || 'OPD-Desk'}
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                OPD Clinical Desk
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {doctorHeader.doctorName} • {doctorHeader.qualifications} (Reg: {doctorHeader.registrationNumber})
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Bilingual Toggle */}
          <button
            onClick={onToggleBilingual}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isBilingual
                ? 'bg-amber-50 text-amber-800 border-amber-300 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Toggle between English Only and Bilingual (English + Devanagari Hindi)"
          >
            <Languages className="w-4 h-4 text-sky-600" />
            <span>{isBilingual ? 'Bilingual (Eng + हिंदी)' : 'English Only'}</span>
          </button>

          {/* Patient Lookup */}
          <button
            onClick={onOpenPatientLookup}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm"
          >
            <Users className="w-4 h-4 text-sky-600" />
            <span className="hidden sm:inline">Patient History</span>
          </button>

          {/* Doctor / Clinic Settings */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 transition-colors shadow-sm shadow-sky-600/20"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Clinic Header</span>
          </button>
        </div>
      </div>
    </header>
  );
};
