import React, { useEffect, useState } from 'react';
import { X, Building2, Stethoscope, Save } from 'lucide-react';
import { DoctorHeader } from '../types/doctor';

interface DoctorSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  header: DoctorHeader;
  onSave: (header: DoctorHeader) => void;
  /** The verified licence number can only be changed by the admin */
  lockLicence?: boolean;
}

export const DoctorSettingsModal: React.FC<DoctorSettingsModalProps> = ({
  isOpen,
  onClose,
  header,
  onSave,
  lockLicence,
}) => {
  const [formData, setFormData] = useState<DoctorHeader>(header);
  useEffect(() => {
    if (isOpen) setFormData(header);
  }, [isOpen, header]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
        <div className="px-6 py-4 bg-[#3730a3] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#818cf8]" />
            <h2 className="text-base font-semibold">Doctor & Clinic Header Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <p className="text-xs text-slate-500">
            These clinic particulars persist across visits and appear on the Live Preview and all exported A4 documents.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Doctor Full Name *
              </label>
              <input
                type="text"
                name="doctorName"
                value={formData.doctorName}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8]"
                placeholder="e.g. Dr. Raghav Wadhwa"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Qualifications *
              </label>
              <input
                type="text"
                name="qualifications"
                value={formData.qualifications}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8]"
                placeholder="e.g. MBBS, MD (Medicine)"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                <span>Licence / Reg. No *</span>
                {lockLicence && <span className="text-[10px] text-slate-400 font-normal">Verified</span>}
              </label>
              <input
                type="text"
                name="registrationNumber"
                value={formData.registrationNumber || ''}
                onChange={handleChange}
                required
                disabled={lockLicence}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] disabled:bg-slate-50 disabled:text-slate-500"
                placeholder="e.g. DMC/R/12345"
              />
              {lockLicence && (
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  To change a verified licence no., write to niramayacare01@gmail.com
                </span>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700">Show licence no. on PDFs</span>
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-[#3730a3]"
                  checked={formData.showRegistrationOnPdf !== false}
                  onChange={(e) => setFormData((prev) => ({ ...prev, showRegistrationOnPdf: e.target.checked }))}
                />
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Clinic / Hospital Name *
              </label>
              <input
                type="text"
                name="clinicName"
                value={formData.clinicName}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8]"
                placeholder="e.g. Aarogya Clinic & Diagnostics"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Clinic Address *
              </label>
              <textarea
                name="clinicAddress"
                value={formData.clinicAddress}
                onChange={handleChange}
                rows={2}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8]"
                placeholder="e.g. 123 Healthcare Boulevard, Medical Enclave, New Delhi - 110001"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Number *
              </label>
              <input
                type="text"
                name="contactNumber"
                value={formData.contactNumber}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8]"
                placeholder="+91 98765 43210"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                OPD Timings * (Single Line)
              </label>
              <input
                type="text"
                name="opdTimings"
                value={formData.opdTimings}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8]"
                placeholder="Mon - Sat: 09:00 AM - 01:00 PM, 05:00 PM - 08:00 PM"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3730a3] hover:bg-[#312e81] rounded-lg shadow-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              Save Details
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
