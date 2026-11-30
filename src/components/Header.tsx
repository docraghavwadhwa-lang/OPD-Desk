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
  const regPart = doctorHeader.registrationNumber && doctorHeader.registrationNumber.trim() !== ''
    ? ` • Reg: ${doctorHeader.registrationNumber}`
    : '';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand & Clinic Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#013c44] text-white flex items-center justify-center shadow-md shadow-[#013c44]/20">
            <Stethoscope className="w-5 h-5 text-[#4ba09f]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {doctorHeader.clinicName || 'OPD-Desk'}
              </h1>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#f1fbfd] text-[#013c44] border border-[#d1f0f4]">
                Outpatient Desk
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium truncate max-w-md">
              {doctorHeader.doctorName} • {doctorHeader.qualifications}{regPart}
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
                ? 'bg-[#f1fbfd] text-[#013c44] border-[#d1f0f4] font-semibold shadow-xs'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Toggle between English Only and Bilingual (English + Devanagari Hindi)"
          >
            <Languages className="w-4 h-4 text-[#4ba09f]" />
            <span>{isBilingual ? 'Bilingual (Eng + हिंदी)' : 'English Only'}</span>
          </button>

          {/* Patient Lookup */}
          <button
            onClick={onOpenPatientLookup}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-xs"
          >
            <Users className="w-4 h-4 text-[#4ba09f]" />
            <span className="hidden sm:inline">Patient History</span>
          </button>

          {/* Doctor / Clinic Settings */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#013c44] hover:bg-[#024f5a] transition-colors shadow-xs"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Clinic Header</span>
          </button>
        </div>
      </div>
    </header>
  );
};
