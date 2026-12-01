import React, { useState, useEffect } from 'react';
import { X, Search, UserCheck, Calendar, Phone, ArrowRight } from 'lucide-react';
import { PatientRecord } from '../types/patient';
import { getStoredPatients } from '../utils/storage';

interface PatientLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPatient: (patient: PatientRecord) => void;
}

export const PatientLookupModal: React.FC<PatientLookupModalProps> = ({
  isOpen,
  onClose,
  onSelectPatient,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [patients, setPatients] = useState<PatientRecord[]>([]);

  useEffect(() => {
    if (isOpen) {
      setPatients(getStoredPatients());
      setSearchTerm('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredPatients = patients.filter((p) => {
    const cleanSearch = searchTerm.toLowerCase().trim();
    return (
      p.fullName.toLowerCase().includes(cleanSearch) ||
      p.phoneNumber.includes(cleanSearch) ||
      p.address.toLowerCase().includes(cleanSearch)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-100">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-semibold">Patient Phone & Follow-up Lookup</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Type phone number or patient name to lookup..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              autoFocus
            />
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {filteredPatients.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No prior patient records found matching query.
              </div>
            ) : (
              filteredPatients.map((patient) => (
                <div
                  key={patient.id}
                  onClick={() => {
                    onSelectPatient(patient);
                    onClose();
                  }}
                  className="p-3.5 hover:bg-sky-50/60 cursor-pointer flex items-center justify-between transition-colors group"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 group-hover:text-sky-700">
                        {patient.fullName}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {patient.age ? (patient.age.includes('Y') || patient.age.includes('M') || patient.age.includes('D') ? patient.age : `${patient.age} Y`) : '—'} / {patient.sex}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {patient.phoneNumber}
                      </span>
                      {patient.lastVisitDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          Last: {patient.lastVisitDate}
                        </span>
                      )}
                      <span>Allergies: <b className="text-slate-700">{patient.knownAllergies || 'NKDA'}</b></span>
                    </div>
                  </div>

                  <span className="text-xs font-semibold text-sky-600 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    Select <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
